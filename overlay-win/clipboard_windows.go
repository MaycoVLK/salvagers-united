package main

import (
	"fmt"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

/*
Position du joueur (0.5.11). Le jeu ne la donne qu'avec la commande /showlocation, qui la copie dans le presse-papiers.
Les astres tournent : l'heure compte autant que la position (700 m par seconde à l'équateur de Nyx I). Windows nous prévient
au moment de la copie, on note l'heure tout de suite.
Écoute seulement quand la page le demande (guidage en cours, ou écran « Où es-tu ? »). Un texte trop long n'est pas lu ;
tout ce qui n'est pas exactement la ligne du jeu est oublié aussitôt. Rien n'est tapé dans le jeu à la place du joueur.
*/
const cfUnicodeText = 13

var clipOn bool

func watchClipboard(on bool) {
	if on == clipOn || hwnd == 0 {
		return
	}
	clipOn = on
	if on {
		pAddClipboardListener.Call(hwnd)
	} else {
		pRemoveClipboardListener.Call(hwnd)
	}
}

func readPosition() {
	at := time.Now()
	if !clipOn || view == nil || loginMode {
		return
	}
	v, ok := parseLocation(clipText())
	if !ok {
		return
	}
	view.Eval(fmt.Sprintf(`window.__cuoEmit && window.__cuoEmit("cu:pos", {v:[%f,%f,%f],t:%d})`, v[0], v[1], v[2], at.UnixMilli()))
}

func clipText() string {
	for i := 0; ; i++ { // le jeu peut encore tenir le presse-papiers
		if r, _, _ := pOpenClipboard.Call(hwnd); r != 0 {
			break
		}
		if i == 8 {
			return ""
		}
		time.Sleep(8 * time.Millisecond)
	}
	defer pCloseClipboard.Call()
	h, _, _ := pGetClipboardData.Call(cfUnicodeText)
	if h == 0 {
		return ""
	}
	if n, _, _ := pGlobalSize.Call(h); n == 0 || n > 400 { // la ligne du jeu fait moins de 100 caractères
		return ""
	}
	p, _, _ := pGlobalLock.Call(h)
	if p == 0 {
		return ""
	}
	defer pGlobalUnlock.Call(h)
	return windows.UTF16PtrToString((*uint16)(*(*unsafe.Pointer)(unsafe.Pointer(&p))))
}
