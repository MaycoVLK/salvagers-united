package main

import (
	"math"
	"math/rand"
	"testing"
)

// un vaisseau simulé : le nez tourne, la vitesse suit avec l'accélération latérale acc. Trames irrégulières, comme dans le jeu.
func fly(acc float64, r *rand.Rand, frame func(v *teleShip, ms int64)) (e, n, dist float64) {
	const dt = .005
	vx, vy, head, want, thr := 0., 0., 40., 40., 150.
	next, ms := 0., int64(1796484039871)
	for i := 0; i < 5*60*200; i++ { // 5 minutes
		if i%(200*20) == 0 {
			want += r.Float64()*200 - 100
			thr = 80 + r.Float64()*160
		}
		head += math.Max(-35*dt, math.Min(35*dt, angle(want, head)))
		head = math.Mod(head+360, 360)
		tx, ty := math.Sin(head*math.Pi/180)*thr, math.Cos(head*math.Pi/180)*thr
		dx, dy := tx-vx, ty-vy
		if l := math.Hypot(dx, dy); l > acc*dt {
			dx, dy = dx/l*acc*dt, dy/l*acc*dt
		}
		vx, vy = vx+dx, vy+dy
		e, n, dist = e+vx*dt, n+vy*dt, dist+math.Hypot(vx, vy)*dt
		if t := float64(i) * dt; t >= next {
			next = t + .04 + r.Float64()*.05
			s := math.Hypot(vx, vy)
			frame(&teleShip{Type: 1, spd: s, Speed: round(s), head: head, Head: math.Round(head*10) / 10}, ms+int64(t*1000))
		}
	}
	return
}

func TestOdometer(t *testing.T) {
	r := rand.New(rand.NewSource(7))
	for _, acc := range []float64{25, 40, 60, 90, 120} {
		var now, old float64
		for k := 0; k < 20; k++ {
			var o odometer
			var oe, on float64
			var last int64
			e, n, d := fly(acc, r, func(v *teleShip, ms int64) {
				o.add(v, ms)
				if last > 0 { // ancien calcul : vitesse arrondie, droit dans le nez
					s := float64(v.Speed) * float64(ms-last) / 1000
					oe += math.Sin(v.Head*math.Pi/180) * s
					on += math.Cos(v.Head*math.Pi/180) * s
				}
				last = ms
			})
			now += math.Hypot(o.E-e, o.N-n) / d * 100 / 20
			old += math.Hypot(oe-e, on-n) / d * 100 / 20
		}
		t.Logf("accélération %3.0f m/s² : écart moyen %.2f %% du trajet, contre %.2f %% avant", acc, now, old)
		if now > math.Max(old, .5) {
			t.Fatalf("trop imprécis : %.2f %%", now)
		}
	}
}

func TestOdometerRules(t *testing.T) {
	run := func(n int, f func(i int) *teleShip) odometer {
		var o odometer
		for i := 0; i < n; i++ {
			o.add(f(i), 1000+int64(i)*50)
		}
		return o
	}
	near := func(a, b float64) bool { return math.Abs(a-b) < .5 }
	if o := run(21, func(int) *teleShip { return &teleShip{Type: 1, spd: 100, head: 90, climb: 60} }); !near(o.E, 80) || !near(o.N, 0) {
		t.Fatalf("montée : %+v", o)
	}
	if o := run(41, func(i int) *teleShip {
		h := 0.
		if i > 1 {
			h = 90
		}
		return &teleShip{Type: 1, spd: 100, head: h, decoupled: true}
	}); !near(o.N, 200) || !near(o.E, 0) {
		t.Fatalf("découplé, il file tout droit : %+v", o)
	}
	if o := run(41, func(int) *teleShip { return &teleShip{Type: 1, spd: 100, QState: 4} }); o.Path != 0 {
		t.Fatalf("saut : %+v", o)
	}
	if o := run(41, func(int) *teleShip { return &teleShip{Type: 2, Name: "Cyclone", spd: 20} }); o.Path != 0 {
		t.Fatalf("véhicule sans cap : %+v", o)
	}
	if o := run(41, func(int) *teleShip { return &teleShip{Type: 1, spd: 40, Landed: true} }); o.Path != 0 {
		t.Fatalf("posé : %+v", o)
	}
	var o odometer
	o.add(&teleShip{Type: 1, spd: 100}, 1000)
	o.add(&teleShip{Type: 1, spd: 100}, 9000)
	if o.Path != 0 {
		t.Fatalf("trou de 8 s : %+v", o)
	}
	o.add(nil, 9050)
	o.add(&teleShip{Head: -1}, 9100)
}
