package main

// Télémétrie officielle de Star Citizen (5.0 et +) : le jeu héberge un petit service gRPC sur ce PC (127.0.0.1:2942).
// On y lit, pour le montrer au joueur lui-même et à personne d'autre :
//   - les événements « à terre », « mort », « réapparu » (secourisme) et le nom du lieu ;
//   - l'état du personnage, ou celui du vaisseau quand le joueur est aux commandes (teleHud), au rythme demandé par la page.
// Règles (conditions développeur de CIG) : lecture seule, aucune action envoyée au jeu, et rien ne quitte ce PC.
// Le code du joueur est chiffré par Windows (DPAPI) et n'est jamais rendu à la page.
//
// Pas de bibliothèque gRPC : une seule requête HTTP/2 en clair vers la boucle locale, et un décodeur protobuf minimal.
// Schéma : github.com/cig-oss/starcitizen-sdk (sc/game/telemetry/v1). Les numéros de champs sont à revérifier à chaque patch.

import (
	"bytes"
	"context"
	"encoding/binary"
	"encoding/json"
	"errors"
	"io"
	"math"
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
	Ids   []string `json:"ids,omitempty"`   // identifiants du jeu pour ces mêmes lieux (les noms affichés peuvent être traduits)
	Env   *teleEnv `json:"env,omitempty"`   // ce qui entoure le personnage (0.5.10)
	Hud   *teleHud `json:"hud,omitempty"`   // état du personnage ou du vaisseau
}

// l'air et la température autour du personnage, tels que le jeu les donne
type teleEnv struct {
	Air  bool `json:"air"`         // respirable sans casque
	Temp int  `json:"t"`           // degrés Celsius, hors de la combinaison
	Ship bool `json:"v,omitempty"` // aux commandes d'un véhicule : c'est peut-être l'air de la cabine
}

// état affiché dans l'overlay ; les niveaux sont en pourcentage, -1 = le jeu ne donne pas cette valeur
type teleHud struct {
	Game int       `json:"g"` // 1 menu principal, 2 chargement, 3 en jeu
	P    *telePers `json:"p,omitempty"`
	V    *teleShip `json:"v,omitempty"` // seulement aux commandes d'un véhicule
}
type telePers struct {
	Name   string `json:"n,omitempty"`
	Health int    `json:"hp"`
	Oxygen int    `json:"o2"`
	Hunger int    `json:"hg"`
	Thirst int    `json:"th"`
	Temp   int    `json:"tc"` // température du corps, dixièmes de degré
	Heart  int    `json:"hr"`
	Uec    int64  `json:"uec"`
	Crime  int    `json:"cs"`
	Move   int    `json:"mv"` // 1 à pied, 2 dans le vide, 3 assis
	Armis  bool   `json:"arm,omitempty"`
}
type teleShip struct {
	Name    string  `json:"n"`
	Maker   string  `json:"m,omitempty"`
	Type    int     `json:"t"` // 1 vaisseau, 2 sol, 3 gravlev, 4 bateau
	Hull    int     `json:"hull"`
	Shield  int     `json:"sh"`
	Faces   []int   `json:"shf,omitempty"`
	Speed   int     `json:"spd"`
	H2      int     `json:"h2"`
	Quantum int     `json:"qf"`
	Alt     int     `json:"alt"`
	Head    float64 `json:"hd"`   // cap au compas, 0 à 360 (0.5.11) ; -1 = inconnu
	Climb   int     `json:"vs"`   // vitesse verticale, m/s
	Mode    int     `json:"mode"` // 1 NAV, 2 SCM, 3 furtif
	Gear    int     `json:"gear"` // 1 rentré, 2 sort, 3 sorti, 4 rentre
	Landed  bool    `json:"land,omitempty"`
	QState  int     `json:"qs"` // 3 calibrage, 4 en saut, 5 refroidissement
	QDest   string  `json:"qd,omitempty"`
	QEta    int     `json:"qe"`
	QCal    int     `json:"qc"`

	// pendant un guidage seulement (0.5.13, odometer.go)
	Odo   []float64 `json:"o,omitempty"`  // chemin parcouru : est, nord, distance, de travers (m)
	OdoAt int64     `json:"ot,omitempty"` // heure du PC à cette trame (ms)
	AltF  *float64  `json:"af,omitempty"` // altitude exacte (m)

	// valeurs brutes, pour le calcul du chemin
	spd, climb, head, alt, g float64
	decoupled                bool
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
	ids    []string
	env    *teleEnv
	envAt  time.Time
	odo    odometer
	every  time.Duration // rythme de l'état demandé par la page ; 0 = pas affiché, donc pas envoyé
	hudKey string
	hudAt  time.Time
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

// la page dit à quel rythme elle affiche l'état (ms ; 0 = plus du tout)
func (t *telemetry) setEvery(ms int) {
	if ms != 0 {
		ms = min(max(ms, 50), 5000) // 50 pendant un guidage (0.5.12) : le jeu n'en donne pas plus
	}
	t.mu.Lock()
	t.every = time.Duration(ms) * time.Millisecond
	t.hudKey, t.hudAt = "", time.Time{}
	t.mu.Unlock()
}

// envoie l'état s'il est temps et s'il a changé
func (t *telemetry) sendHud(h *teleHud) {
	t.mu.Lock()
	if t.every == 0 || time.Since(t.hudAt) < t.every {
		t.mu.Unlock()
		return
	}
	if h.V != nil && h.V.Head >= 0 && t.every <= 50*time.Millisecond {
		t.odo.stamp(h.V)
	}
	b, _ := json.Marshal(h)
	same := string(b) == t.hudKey
	t.hudKey, t.hudAt = string(b), time.Now()
	t.mu.Unlock()
	if !same {
		t.send(teleMsg{Hud: h})
	}
}

// l'air change : tout de suite ; la température seule : au plus toutes les 2 secondes
func (t *telemetry) sendEnv(e *teleEnv) {
	if e == nil {
		return
	}
	t.mu.Lock()
	if o := t.env; o != nil && (*o == *e || o.Air == e.Air && o.Ship == e.Ship && time.Since(t.envAt) < 2*time.Second) {
		t.mu.Unlock()
		return
	}
	t.env, t.envAt = e, time.Now()
	t.mu.Unlock()
	t.send(teleMsg{Env: e})
}

// renvoie l'état courant à la page (à son chargement)
func (t *telemetry) repeat() {
	t.mu.Lock()
	m := teleMsg{State: t.state, Loc: t.loc, Ids: t.ids, Env: t.env}
	t.mu.Unlock()
	t.send(m)
}

func (t *telemetry) setState(s string) {
	t.mu.Lock()
	same := t.state == s
	t.state = s
	if s != "on" {
		t.loc, t.ids, t.env, t.hudKey = nil, nil, nil, ""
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
		if f.at == 0 {
			f.at = time.Now().UnixMilli()
		}
		t.mu.Lock()
		t.odo.add(f.hud.V, f.at)
		t.mu.Unlock()
		if f.actor && !sameStrings(f.loc, t.loc) {
			t.mu.Lock()
			t.loc, t.ids = f.loc, f.ids
			t.mu.Unlock()
			if len(f.loc) > 0 {
				t.send(teleMsg{Loc: f.loc, Ids: f.ids})
			}
		}
		for _, e := range f.events {
			t.send(teleMsg{Event: e, Loc: t.loc})
		}
		if f.env != nil {
			f.env.Ship = f.hud.V != nil
		}
		t.sendEnv(f.env)
		t.sendHud(&f.hud)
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
	at     int64 // horloge du jeu, ms
	actor  bool
	loc    []string
	ids    []string
	env    *teleEnv
	events []string
	hud    teleHud
}

// une valeur lue : nombre entier (v), nombre à virgule (f) ou sous-message / texte (sub)
type pbVal struct {
	v   uint64
	f   float64
	sub []byte
}

// parcourt les champs d'un message ; s'arrête sans paniquer sur des données abîmées
func pbEach(b []byte, fn func(field int, x pbVal)) {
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
			fn(field, pbVal{v: v})
			b = b[n:]
		case 1:
			if len(b) < 8 {
				return
			}
			fn(field, pbVal{f: math.Float64frombits(binary.LittleEndian.Uint64(b))})
			b = b[8:]
		case 2:
			l, n := binary.Uvarint(b)
			if n <= 0 || l > uint64(len(b)-n) {
				return
			}
			fn(field, pbVal{sub: b[n : n+int(l)]})
			b = b[n+int(l):]
		case 5:
			if len(b) < 4 {
				return
			}
			fn(field, pbVal{f: float64(math.Float32frombits(binary.LittleEndian.Uint32(b)))})
			b = b[4:]
		default:
			return
		}
	}
}

// arrondi sûr : une valeur folle (NaN, infini) devient -1
func round(f float64) int {
	if math.IsNaN(f) || math.Abs(f) > 1e12 {
		return -1
	}
	return int(math.Round(f))
}
func pct(f float64) int { return max(-1, min(100, round(f*100))) }

// Gauge { current, max }
func gauge(b []byte) (cur, top float64) {
	pbEach(b, func(k int, x pbVal) {
		if k == 1 {
			cur = x.f
		} else if k == 2 {
			top = x.f
		}
	})
	return
}
func level(b []byte) int {
	c, m := gauge(b)
	if m <= 0 {
		return -1
	}
	return max(0, pct(c/m))
}

var teleEvents = map[uint64]string{1: "spawn", 2: "dead", 5: "respawn", 6: "downed"}

func parseFrame(b []byte) (f teleFrame) {
	pbEach(b, func(field int, x pbVal) {
		switch field {
		case 1: // header.sequence
			pbEach(x.sub, func(k int, x pbVal) {
				if k == 1 {
					f.seq = x.v
				} else if k == 2 {
					f.at = int64(x.v)
				}
			})
		case 3: // vehicle.state
			pbEach(x.sub, func(k int, x pbVal) {
				if k == 2 {
					f.hud.V = parseShip(x.sub)
				}
			})
		case 5: // events.events[].type
			pbEach(x.sub, func(k int, x pbVal) {
				if k != 1 {
					return
				}
				pbEach(x.sub, func(k int, x pbVal) {
					if name := teleEvents[x.v]; k == 1 && name != "" {
						f.events = append(f.events, name)
					}
				})
			})
		case 6: // actor
			f.actor = true
			f.hud.P, f.loc, f.ids, f.env = parseActor(x.sub)
		case 9: // game.state
			pbEach(x.sub, func(k int, x pbVal) {
				if k == 1 {
					f.hud.Game = int(x.v)
				}
			})
		}
	})
	return
}

func parseActor(b []byte) (*telePers, []string, []string, *teleEnv) {
	p := &telePers{Health: -1, Oxygen: -1, Hunger: -1, Thirst: -1, Temp: -1}
	var loc, ids []string
	var env *teleEnv
	pbEach(b, func(k int, x pbVal) {
		switch k {
		case 1: // vitals
			pbEach(x.sub, func(k int, x pbVal) {
				switch k {
				case 1:
					p.Health = level(x.sub)
				case 2:
					p.Oxygen = level(x.sub)
				case 3:
					p.Hunger = level(x.sub)
				case 4:
					p.Thirst = level(x.sub)
				case 5:
					c, _ := gauge(x.sub)
					p.Temp = round(c * 10)
				case 7:
					p.Heart = max(0, round(x.f))
				}
			})
		case 2: // state
			pbEach(x.sub, func(k int, x pbVal) {
				switch k {
				case 1:
					p.Move = int(x.v)
				case 4:
					p.Uec = int64(x.v)
				case 6: // location
					pbEach(x.sub, func(k int, x pbVal) {
						if k == 3 {
							p.Armis = x.v != 0
						}
						if k != 1 {
							return
						}
						id, name := "", ""
						pbEach(x.sub, func(k int, x pbVal) {
							if k == 1 {
								id = string(x.sub)
							} else if k == 2 {
								name = string(x.sub)
							}
						})
						if name != "" && len(loc) < 8 {
							loc, ids = append(loc, name), append(ids, id)
						}
					})
				case 8:
					p.Crime = int(x.v)
				case 9:
					p.Name = string(x.sub)
				}
			})
		case 3: // environment : un air irrespirable ou 0 °C ne sont pas transmis (proto3), le bloc l'est
			env = &teleEnv{}
			pbEach(x.sub, func(k int, x pbVal) {
				if k == 1 {
					env.Temp = round(x.f)
				} else if k == 3 {
					env.Air = x.v != 0
				}
			})
		}
	})
	return p, loc, ids, env
}

func parseShip(b []byte) *teleShip {
	s := &teleShip{Hull: -1, Shield: -1, H2: -1, Quantum: -1, Alt: -1, Head: -1, QEta: -1, QCal: -1, alt: -1}
	pbEach(b, func(k int, x pbVal) {
		switch k {
		case 1:
			s.Name = string(x.sub)
		case 3:
			s.Maker = string(x.sub)
		case 4:
			s.Type = int(x.v)
		case 8: // flight
			pbEach(x.sub, func(k int, x pbVal) {
				switch k {
				case 1: // state
					pbEach(x.sub, func(k int, x pbVal) {
						if k == 1 {
							s.Landed = x.v != 0
						} else if k == 2 {
							s.Gear = int(x.v)
						}
					})
				case 2: // réglages : ifcs_coupled { possible, actif }
					pbEach(x.sub, func(k int, x pbVal) {
						if k == 1 {
							can, on := false, false
							pbEach(x.sub, func(k int, x pbVal) {
								if k == 1 {
									can = x.v != 0
								} else if k == 2 {
									on = x.v != 0
								}
							})
							s.decoupled = can && !on
						}
					})
				case 3: // instruments
					s.H2 = 0 // proto3 : un réservoir vide n'est pas transmis, ni un cap plein nord
					s.Head = 0
					pbEach(x.sub, func(k int, x pbVal) {
						switch k {
						case 1:
							s.spd = x.f
							s.Speed = max(0, round(x.f))
						case 2:
							s.H2 = pct(x.f)
						case 3:
							s.Quantum = pct(x.f)
						case 4:
							s.g, _ = gauge(x.sub)
						case 6:
							s.alt = math.Max(0, x.f)
							s.Alt = max(0, round(x.f))
						case 8:
							s.climb = x.f
							s.Climb = round(x.f)
						case 10:
							s.head = x.f
							s.Head = math.Round(x.f*10) / 10
						}
					})
				}
			})
		case 10: // shields
			s.Shield = 0
			pbEach(x.sub, func(k int, x pbVal) {
				if k == 1 {
					s.Shield = pct(x.f)
				} else if k == 2 && x.sub != nil { // liste compacte de float
					for b := x.sub; len(b) >= 4 && len(s.Faces) < 6; b = b[4:] {
						s.Faces = append(s.Faces, pct(float64(math.Float32frombits(binary.LittleEndian.Uint32(b)))))
					}
				} else if k == 2 && len(s.Faces) < 6 {
					s.Faces = append(s.Faces, pct(x.f))
				}
			})
		case 11:
			s.Hull = pct(x.f)
		case 12:
			pbEach(x.sub, func(k int, x pbVal) {
				if k == 1 {
					s.Mode = int(x.v)
				}
			})
		case 13: // quantum_travel
			pbEach(x.sub, func(k int, x pbVal) {
				switch k {
				case 1:
					s.QState = int(x.v)
				case 3:
					s.QCal = pct(x.f)
				case 4:
					pbEach(x.sub, func(k int, x pbVal) {
						if k == 2 {
							s.QDest = string(x.sub)
						}
					})
				case 5:
					s.QEta = max(0, round(x.f))
				}
			})
		}
	})
	return s
}
