package main

import "testing"

func TestLocation(t *testing.T) {
	v, ok := parseLocation("Coordinates: x:6468883512.445232 y:-3793830384.288086 z:662040.844492")
	if !ok || v[0] != 6468883512.445232 || v[1] != -3793830384.288086 || v[2] != 662040.844492 {
		t.Fatalf("lu : %v %v", v, ok)
	}
	for _, s := range []string{"", "bonjour", "x:1 y:2 z:3", "mot de passe Coordinates: x:1 y:2 z:3", "Coordinates: x:1 y:2", "Coordinates: x:1 y:2 z:3 et la suite"} {
		if _, ok := parseLocation(s); ok {
			t.Fatalf("accepté : %q", s)
		}
	}
}
