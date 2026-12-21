package main

// Télémétrie officielle de Star Citizen (5.0 et +) : le jeu héberge un petit service gRPC sur ce PC (127.0.0.1:2942).
// On y lit deux choses seulement, pour le secourisme :
//   - les événements « à terre », « mort », « réapparu » ;
//   - le nom du lieu où se trouve le joueur, montré au joueur lui-même.
// Règles (conditions développeur de CIG) : lecture seule, aucune action envoyée au jeu, et rien ne quitte ce PC.
// Le code du joueur est chiffré par Windows (DPAPI) et n'est jamais rendu à la page.
//
// Pas de bibliothèque gRPC : une seule requête HTTP/2 en clair vers la boucle locale, et un décodeur protobuf minimal.
// Schéma : github.com/cig-oss/starcitizen-sdk (sc/game/telemetry/v1). Les numéros de champs sont à revérifier à chaque patch.

import (
	"bytes"
	"context"
	"encoding/binary"
	"errors"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"
)

const (
	teleURL     = "http://127.0.0.1:2942"
	teleMethod  = "/sc.game.telemetry.v1.GameTelemetryService/TelemetryStream"
	teleMaxMsg  = 1 << 20
	teleSilence = 12 * time.Second
)

// ce que la page reçoit : un état, un événement ou un lieu
type teleMsg struct {
	State string   `json:"state,omitempty"` // off : pas de code · wait : jeu fermé ou option désactivée · bad : code refusé · on : connecté
	Event string   `json:"event,omitempty"` // downed · dead · respawn · spawn
	Loc   []string `json:"loc,omitempty"`   // du plus large au plus précis : système, planète, lune, lieu
}

var errTeleAuth = errors.New("code refusé")

type telemetry struct {
	url   string
	send  func(teleMsg)
	retry time.Duration
	quiet time.Duration
	http  *http.Client

	mu     sync.Mutex
	code   string
	state  string
	loc    []string
	kick   chan struct{}
	cancel context.CancelFunc
}

func newTelemetry(url string, send func(teleMsg)) *telemetry {
	p := new(http.Protocols)
	p.SetUnencryptedHTTP2(true)
	tr := &http.Transport{Protocols: p, Proxy: nil, DisableCompression: true, ResponseHeaderTimeout: 8 * time.Second}
	return &telemetry{url: url, send: send, retry: 5 * time.Second, quiet: teleSilence,
		http: &http.Client{Transport: tr}, state: "off", kick: make(chan struct{}, 1)}
}

// nouveau code (vide = déconnecter) : la lecture en cours s'arrête et reprend avec lui
func (t *telemetry) setCode(code string) {
	t.mu.Lock()
	t.code = strings.TrimSpace(code)
	if t.cancel != nil {
		t.cancel()
	}
	t.mu.Unlock()
	select {
	case t.kick <- struct{}{}:
	default:
	}
}

// renvoie l'état courant à la page (à son chargement)
func (t *telemetry) repeat() {
	t.mu.Lock()
	m := teleMsg{State: t.state, Loc: t.loc}
	t.mu.Unlock()
	t.send(m)
}

func (t *telemetry) setState(s string) {
	t.mu.Lock()
	same := t.state == s
	t.state = s
	if s != "on" {
		t.loc = nil
	}
	t.mu.Unlock()
	if !same {
		t.send(teleMsg{State: s})
	}
}

func (t *telemetry) run() {
	for {
		t.mu.Lock()
		code := t.code
		ctx, cancel := context.WithCancel(context.Background())
		t.cancel = cancel
		t.mu.Unlock()
		if code == "" {
			t.setState("off")
			cancel()
			<-t.kick
			continue
		}
		err := t.stream(ctx, code)
		stopped := ctx.Err() != nil
		cancel()
		t.mu.Lock()
		changed := t.code != code
		t.mu.Unlock()
		if stopped || changed { // nouveau code : on repart tout de suite
			select {
			case <-t.kick:
			default:
			}
			if changed {
				continue
			}
		}
		if errors.Is(err, errTeleAuth) { // un mauvais code reste mauvais : on attend que le joueur en donne un autre
			t.setState("bad")
			<-t.kick
			continue
		}
		t.setState("wait")
		select {
		case <-t.kick:
		case <-time.After(t.retry):
		}
	}
}

func (t *telemetry) stream(parent context.Context, code string) error {
	for i := 0; i < len(code); i++ { // ASCII imprimable, 128 caractères au plus (règle du jeu)
		if code[i] < 0x20 || code[i] > 0x7e || i >= 128 {
			return errTeleAuth
		}
	}
	ctx, cancel := context.WithCancel(parent)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, "POST", t.url+teleMethod, bytes.NewReader(make([]byte, 5))) // message vide : 1 octet de drapeau + longueur 0
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/grpc")
	req.Header.Set("Te", "trailers")
	req.Header.Set("Authorization", "Bearer "+code)
	res, err := t.http.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if s := res.Header.Get("Grpc-Status"); s != "" {
		return grpcErr(s)
	}
	if res.StatusCode != 200 {
		return errors.New(res.Status)
	}
	dog := time.AfterFunc(t.quiet, cancel) // jeu figé ou fermé brutalement
	defer dog.Stop()
	var head [5]byte
	var buf []byte
	last := uint64(0)
	for {
		if _, err := io.ReadFull(res.Body, head[:]); err != nil {
			if s := res.Trailer.Get("Grpc-Status"); s != "" {
				return grpcErr(s)
			}
			return err
		}
		n := binary.BigEndian.Uint32(head[1:])
		if n > teleMaxMsg || head[0] != 0 {
			return errors.New("trame illisible")
		}
		if cap(buf) < int(n) {
			buf = make([]byte, n)
		}
		buf = buf[:n]
		if _, err := io.ReadFull(res.Body, buf); err != nil {
			return err
		}
		dog.Reset(t.quiet)
		t.setState("on")
		f := parseFrame(buf)
		if f.seq != 0 && f.seq == last { // même trame renvoyée : ne pas rejouer ses événements
			continue
		}
		last = f.seq
		if f.actor && !sameStrings(f.loc, t.loc) {
			t.mu.Lock()
			t.loc = f.loc
			t.mu.Unlock()
			if len(f.loc) > 0 {
				t.send(teleMsg{Loc: f.loc})
			}
		}
		for _, e := range f.events {
			t.send(teleMsg{Event: e, Loc: t.loc})
		}
	}
}

func grpcErr(s string) error {
	if s == "16" { // UNAUTHENTICATED
		return errTeleAuth
	}
	return errors.New("grpc " + s)
}

func sameStrings(a, b []string) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

/* ------------------------------------------------------------------ protobuf : seulement les champs utiles */
type teleFrame struct {
	seq    uint64
	actor  bool
	loc    []string
	events []string
}

// parcourt les champs d'un message ; s'arrête sans paniquer sur des données abîmées
func pbEach(b []byte, fn func(field int, v uint64, sub []byte)) {
	for len(b) > 0 {
		k, n := binary.Uvarint(b)
		if n <= 0 {
			return
		}
		b = b[n:]
		field := int(k >> 3)
		switch k & 7 {
		case 0:
			v, n := binary.Uvarint(b)
			if n <= 0 {
				return
			}
			fn(field, v, nil)
			b = b[n:]
		case 1:
			if len(b) < 8 {
				return
			}
			b = b[8:]
		case 2:
			l, n := binary.Uvarint(b)
			if n <= 0 || l > uint64(len(b)-n) {
				return
			}
			fn(field, 0, b[n:n+int(l)])
			b = b[n+int(l):]
		case 5:
			if len(b) < 4 {
				return
			}
			b = b[4:]
		default:
			return
		}
	}
}

var teleEvents = map[uint64]string{1: "spawn", 2: "dead", 5: "respawn", 6: "downed"}

func parseFrame(b []byte) (f teleFrame) {
	pbEach(b, func(field int, _ uint64, sub []byte) {
		switch field {
		case 1: // header.sequence
			pbEach(sub, func(k int, v uint64, _ []byte) {
				if k == 1 {
					f.seq = v
				}
			})
		case 5: // events.events[].type
			pbEach(sub, func(k int, _ uint64, ev []byte) {
				if k != 1 {
					return
				}
				pbEach(ev, func(k int, v uint64, _ []byte) {
					if name := teleEvents[v]; k == 1 && name != "" {
						f.events = append(f.events, name)
					}
				})
			})
		case 6: // actor.state.location.hierarchy[].display_name
			f.actor = true
			pbEach(sub, func(k int, _ uint64, state []byte) {
				if k != 2 {
					return
				}
				pbEach(state, func(k int, _ uint64, loc []byte) {
					if k != 6 {
						return
					}
					pbEach(loc, func(k int, _ uint64, name []byte) {
						if k != 1 {
							return
						}
						pbEach(name, func(k int, _ uint64, s []byte) {
							if k == 2 && len(s) > 0 && len(f.loc) < 8 {
								f.loc = append(f.loc, string(s))
							}
						})
					})
				})
			})
		}
	})
	return
}
