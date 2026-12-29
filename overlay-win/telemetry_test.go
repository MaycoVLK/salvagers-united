package main

import (
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"testing"
	"time"
)

type teleRec struct {
	mu sync.Mutex
	m  []teleMsg
}

func (r *teleRec) add(m teleMsg) { r.mu.Lock(); r.m = append(r.m, m); r.mu.Unlock() }
func (r *teleRec) all() []teleMsg {
	r.mu.Lock()
	defer r.mu.Unlock()
	return append([]teleMsg(nil), r.m...)
}
func (r *teleRec) wait(t *testing.T, what string, ok func(teleMsg) bool) {
	t.Helper()
	for end := time.Now().Add(6 * time.Second); time.Now().Before(end); time.Sleep(10 * time.Millisecond) {
		for _, m := range r.all() {
			if ok(m) {
				return
			}
		}
	}
	t.Fatalf("jamais reçu : %s ; reçu : %+v", what, r.all())
}
func st(s string) func(teleMsg) bool { return func(m teleMsg) bool { return m.State == s } }

// Contre le faux serveur OFFICIEL du SDK de CIG (crate sc-telemetry-mock) : TELE_MOCK=http://127.0.0.1:port
func TestOfficialMock(t *testing.T) {
	url := os.Getenv("TELE_MOCK")
	if url == "" {
		t.Skip("TELE_MOCK absent")
	}
	r := &teleRec{}
	c := newTelemetry(url, r.add)
	c.retry = 200 * time.Millisecond
	go c.run()
	c.setCode("mauvais-code")
	r.wait(t, "code refusé", st("bad"))
	c.setCode(" test-pass ")
	r.wait(t, "connecté", st("on"))
	c.setEvery(200)
	r.wait(t, "personnage", func(m teleMsg) bool {
		return m.Hud != nil && m.Hud.V == nil && m.Hud.P != nil && m.Hud.P.Name == "Nomad" && m.Hud.P.Uec == 123456 && m.Hud.P.Health == 80 && m.Hud.P.Temp == 368 && m.Hud.Game == 3
	})
	r.wait(t, "vaisseau", func(m teleMsg) bool {
		if m.Hud == nil || m.Hud.V == nil {
			return false
		}
		v := m.Hud.V
		return v.Name == "Drake Cutlass Black" && v.Maker == "Drake Interplanetary" && v.Hull == 92 && v.Shield == 75 && len(v.Faces) == 4 && v.Faces[1] == 50 && v.Speed == 212 && v.H2 == 64 && v.Quantum == 40 && v.Alt == -1 && v.Mode == 1 && v.Gear == 1 && v.QState == 4 && v.QDest == "Crusader" && v.QEta == 102
	})
	r.wait(t, "à terre", func(m teleMsg) bool {
		return m.Event == "downed" && strings.Join(m.Loc, ">") == "Stanton>Crusader>Daymar"
	})
	r.wait(t, "mort", func(m teleMsg) bool { return m.Event == "dead" })
	r.wait(t, "réapparu", func(m teleMsg) bool { return m.Event == "respawn" })
	n := 0
	for _, m := range r.all() {
		if m.Event == "downed" {
			n++
		}
	}
	if n != 1 {
		t.Fatalf("« à terre » reçu %d fois", n)
	}
	c.setCode("")
	r.wait(t, "déconnecté", st("off"))
}

func TestGameClosed(t *testing.T) {
	r := &teleRec{}
	c := newTelemetry("http://127.0.0.1:1", r.add)
	c.retry = 50 * time.Millisecond
	go c.run()
	c.setCode("x")
	r.wait(t, "jeu fermé", st("wait"))
}

// un service qui répond puis se tait : on repasse en attente au lieu de rester « connecté »
func TestSilence(t *testing.T) {
	s := httptest.NewUnstartedServer(http.HandlerFunc(func(w http.ResponseWriter, q *http.Request) {
		w.Header().Set("Content-Type", "application/grpc")
		w.Write([]byte{0, 0, 0, 0, 4, 0x0a, 0x02, 0x08, 0x07})
		w.(http.Flusher).Flush()
		<-q.Context().Done()
	}))
	s.Config.Protocols = new(http.Protocols)
	s.Config.Protocols.SetUnencryptedHTTP2(true)
	s.Start()
	defer s.CloseClientConnections()
	r := &teleRec{}
	c := newTelemetry(s.URL, r.add)
	c.quiet, c.retry = 200*time.Millisecond, time.Hour
	go c.run()
	c.setCode("x")
	r.wait(t, "connecté", st("on"))
	r.wait(t, "silence", st("wait"))
	c.setCode("")
	r.wait(t, "arrêt", st("off"))
}

// bloc « environment » : air et température ; un bloc vide veut dire « irrespirable, 0 °C », pas « inconnu »
func TestEnv(t *testing.T) {
	a := parseFrame([]byte{0x32, 9, 0x1a, 7, 0x0d, 0, 0, 0x20, 0xc2, 0x18, 1}).env // -40 °C, respirable
	if a == nil || !a.Air || a.Temp != -40 {
		t.Fatalf("lu : %+v", a)
	}
	if e := parseFrame([]byte{0x32, 2, 0x1a, 0}).env; e == nil || e.Air || e.Temp != 0 {
		t.Fatalf("bloc vide : %+v", e)
	}
	if e := parseFrame([]byte{0x32, 0}).env; e != nil {
		t.Fatalf("absent : %+v", e)
	}
	r := &teleRec{}
	c := newTelemetry("", r.add)
	c.sendEnv(&teleEnv{Temp: 10})
	c.sendEnv(&teleEnv{Temp: 11})
	c.sendEnv(&teleEnv{Temp: 11, Air: true})
	if n := len(r.all()); n != 2 {
		t.Fatalf("%d messages au lieu de 2", n)
	}
	f := parseFrame([]byte{0x32, 14, 0x12, 12, 0x32, 10, 0x0a, 8, 0x0a, 2, 'i', 'd', 0x12, 2, 'A', 'b'})
	if len(f.loc) != 1 || f.loc[0] != "Ab" || f.ids[0] != "id" {
		t.Fatalf("lieu : %+v %+v", f.loc, f.ids)
	}
}

// cap et vitesse verticale (0.5.11) : un cap plein nord n'est pas transmis (proto3), il doit valoir 0 et non « inconnu »
func TestHeading(t *testing.T) {
	ship := func(in ...byte) *teleShip {
		fl := append([]byte{0x1a, byte(len(in))}, in...)
		return parseShip(append([]byte{0x42, byte(len(fl))}, fl...))
	}
	if s := ship(0x45, 0, 0, 0x20, 0xc1, 0x55, 0, 0, 0x87, 0x43); s.Head != 270 || s.Climb != -10 {
		t.Fatalf("lu : %+v", s)
	}
	if s := ship(0x0d, 0, 0, 0x80, 0x3f); s.Head != 0 || s.Speed != 1 {
		t.Fatalf("nord : %+v", s)
	}
	if s := parseShip(nil); s.Head != -1 {
		t.Fatalf("absent : %+v", s)
	}
}

func TestGarbage(t *testing.T) {
	for _, b := range [][]byte{nil, {0xff}, {0x32, 0xff, 0xff, 0xff, 0xff, 0x0f}, {0x2a, 0x05, 0x0a}, {0x32, 0x03, 0x12, 0x01, 0x32}} {
		parseFrame(b)
	}
}
func FuzzFrame(f *testing.F) {
	f.Add([]byte{0x2a, 4, 0x0a, 2, 8, 6})
	f.Fuzz(func(t *testing.T, b []byte) { parseFrame(b) })
}
