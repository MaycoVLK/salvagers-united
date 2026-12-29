package main

import (
	"math"
	"time"
)

// Le chemin parcouru par le vaisseau depuis le lancement de l'appli, en mètres vers l'est et vers le nord (0.5.13).
// Le jeu ne donne pas la position en continu : seulement le cap, la vitesse, la vitesse verticale et l'altitude. On additionne ici,
// à CHAQUE trame et en nombres à virgule, avec l'horloge du jeu : la page n'a plus qu'à ajouter ce chemin à la dernière position
// connue, sans perte même si elle est occupée ou masquée. Rien n'est envoyé ni enregistré : tout sert à l'affichage, sur ce PC.
//
// Un vaisseau ne va pas toujours là où pointe son nez : dans un virage, il glisse. Sa trajectoire (track) rejoint le nez à la vitesse
// que permet son accélération ; en mode découplé, elle garde sa direction tant que la vitesse ne change pas.
type odometer struct {
	E, N  float64 // mètres vers l'est, vers le nord
	Path  float64 // distance parcourue
	Slip  float64 // distance parcourue de travers, là où l'estimation est la moins sûre
	Track float64 // direction réelle, degrés
	h     float64 // vitesse au sol de la trame précédente
	at    int64   // horloge du jeu de la trame précédente (ms) ; 0 = pas de suite
	seen  string  // véhicule au sol dont on a vu le cap changer
}

func (o *odometer) lost() { o.at = 0 }

// v : l'état du vaisseau ; ms : horloge du jeu
func (o *odometer) add(v *teleShip, ms int64) {
	if v == nil || v.Head < 0 || v.QState == 4 || ms <= 0 { // en saut quantique, le cap et la vitesse ne disent plus rien du trajet au sol
		o.lost()
		return
	}
	if v.Type > 1 { // un véhicule au sol qui ne donne pas son cap annonce 0 en permanence
		if v.head != 0 {
			o.seen = v.Name
		}
		if o.seen != v.Name {
			o.lost()
			return
		}
	}
	h := math.Sqrt(math.Max(0, v.spd*v.spd-v.climb*v.climb))
	if v.Landed && v.Type <= 1 || math.IsNaN(h) || h > 3000 {
		h = 0
	}
	dt := float64(ms-o.at) / 1000
	if o.at == 0 || dt < 0 || dt > 3 { // première trame, ou trou trop long
		o.at, o.h, o.Track = ms, h, v.head
		return
	}
	if dt == 0 {
		return
	}
	prev := o.Track
	if h < 3 || v.Type > 1 {
		o.Track = v.head
	} else if a := angle(v.head, o.Track); v.decoupled && math.Abs(h-o.h) < 1.5*dt {
		// moteurs coupés : il file tout droit, quel que soit le nez
	} else {
		acc := 75.0 // m/s² ; l'accéléromètre du vaisseau dit mieux quand il est dans une plage plausible
		if g := v.g * 9.81; g > 45 {
			acc = math.Min(g, 120)
		}
		turn := acc / h * 180 / math.Pi * dt
		o.Track = math.Mod(o.Track+math.Max(-turn, math.Min(turn, a))+360, 360)
	}
	d := (h + o.h) / 2 * dt // moyenne des deux trames : accélérations et freinages comptent juste
	dir := (prev + angle(o.Track, prev)/2) * math.Pi / 180
	o.E += math.Sin(dir) * d
	o.N += math.Cos(dir) * d
	o.Path += d
	if math.Abs(angle(v.head, o.Track)) > 4 {
		o.Slip += d
	}
	o.h, o.at = h, ms
}

// ce que la page reçoit pendant un guidage : [est, nord, distance, de travers] et l'heure du PC
func (o *odometer) stamp(s *teleShip) {
	r := func(f float64) float64 { return math.Round(f*100) / 100 }
	s.Odo = []float64{r(o.E), r(o.N), r(o.Path), r(o.Slip)}
	s.OdoAt = time.Now().UnixMilli()
	if s.alt >= 0 {
		a := r(s.alt)
		s.AltF = &a
	}
}

func angle(a, b float64) float64 { return math.Mod(math.Mod(a-b+180, 360)+360, 360) - 180 }
