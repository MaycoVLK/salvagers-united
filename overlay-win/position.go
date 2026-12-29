package main

import (
	"regexp"
	"strconv"
)

// la ligne exacte que Star Citizen met dans le presse-papiers après /showlocation ; tout autre texte est ignoré
var reLocation = regexp.MustCompile(`(?i)^\s*coordinates:\s*x:\s*(-?\d{1,16}(?:\.\d+)?)\s+y:\s*(-?\d{1,16}(?:\.\d+)?)\s+z:\s*(-?\d{1,16}(?:\.\d+)?)\s*$`)

func parseLocation(s string) (v [3]float64, ok bool) {
	m := reLocation.FindStringSubmatch(s)
	if m == nil {
		return v, false
	}
	for i := range v {
		v[i], _ = strconv.ParseFloat(m[i+1], 64)
	}
	return v, true
}
