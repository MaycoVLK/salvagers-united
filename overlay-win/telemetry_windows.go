package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"sync"
	"unsafe"

	"golang.org/x/sys/windows"
)

/* Pont entre la lecture de la télémétrie (goroutine) et la page (fil de la fenêtre) + code du joueur chiffré par Windows. */
var (
	tele      *telemetry
	teleMu    sync.Mutex
	teleQueue []teleMsg
)

func teleFile() string { return filepath.Join(dataPath, "telemetry.bin") }

func dpapi(in []byte, protect bool) []byte {
	if len(in) == 0 {
		return nil
	}
	src := windows.DataBlob{Size: uint32(len(in)), Data: &in[0]}
	var dst windows.DataBlob
	var err error
	if protect {
		err = windows.CryptProtectData(&src, nil, nil, 0, nil, windows.CRYPTPROTECT_UI_FORBIDDEN, &dst)
	} else {
		err = windows.CryptUnprotectData(&src, nil, nil, 0, nil, windows.CRYPTPROTECT_UI_FORBIDDEN, &dst)
	}
	if err != nil {
		return nil
	}
	out := append([]byte(nil), unsafe.Slice(dst.Data, dst.Size)...)
	windows.LocalFree(windows.Handle(unsafe.Pointer(dst.Data)))
	return out
}

func startTelemetry() {
	tele = newTelemetry(teleURL, func(m teleMsg) {
		teleMu.Lock()
		if n := len(teleQueue); m.Hud != nil && n > 0 && teleQueue[n-1].Hud != nil {
			teleQueue[n-1] = m // fenêtre occupée : seul le dernier état compte
		} else if n < 64 {
			teleQueue = append(teleQueue, m)
		}
		teleMu.Unlock()
		pPostMessageW.Call(hwnd, msgTele, 0, 0)
	})
	if b, err := os.ReadFile(teleFile()); err == nil {
		tele.code = string(dpapi(b, false))
	}
	go tele.run()
}

func setTeleCode(code string) {
	if tele == nil {
		return
	}
	if code == "" {
		os.Remove(teleFile())
	} else if b := dpapi([]byte(code), true); b != nil {
		os.MkdirAll(dataPath, 0o700)
		os.WriteFile(teleFile(), b, 0o600)
	}
	tele.setCode(code)
}

// sur le fil de la fenêtre : transmet à la page de l'overlay ce qui attend (jamais à la page de connexion Discord)
func flushTele() {
	teleMu.Lock()
	q := teleQueue
	teleQueue = nil
	teleMu.Unlock()
	if view == nil || loginMode {
		return
	}
	for _, m := range q {
		if b, err := json.Marshal(m); err == nil {
			view.Eval(`window.__cuoEmit && window.__cuoEmit("cu:tele", ` + string(b) + `)`)
		}
	}
}
