package main

import (
	"fmt"
	"strings"
	"sync/atomic"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

/*
Priorité pendant un guidage (0.5.14). En vue cockpit, au premier plan, le jeu prend tout le processeur et toute la carte graphique :
le ruban ne se dessinait plus, et repartait dès qu'on quittait le jeu par Alt+Tab. Pendant un guidage SEULEMENT, l'overlay et ses
propres processus WebView2 passent un cran au-dessus de la normale (jamais « temps réel ») : ils dessinent une bande de 460 × 100 points.
Rien n'est touché dans le jeu, aucun droit administrateur. Fin du guidage : tout revient à la normale.
*/
var (
	pSetProcessInformation = kernel32.NewProc("SetProcessInformation")
	pGpuPriority           = gdi32.NewProc("D3DKMTSetProcessSchedulingPriorityClass")
	boostOn                int32
	boostGen               int32
)

func setBoost(on bool) {
	v := int32(0)
	if on {
		v = 1
	}
	if atomic.SwapInt32(&boostOn, v) == v {
		return
	}
	gen := atomic.AddInt32(&boostGen, 1)
	go func() {
		last := ""
		for {
			n, gpu := applyBoost(on)
			if s := fmt.Sprintf(`{"on":%t,"n":%d,"gpu":%d}`, on, n, gpu); s != last && atomic.LoadInt32(&boostGen) == gen {
				last = s
				boostMsg.Store(s)
				pPostMessageW.Call(hwnd, msgBoost, 0, 0)
			}
			if !on {
				return
			}
			for i := 0; i < 8; i++ { // WebView2 peut recréer un processus, ou remettre sa propre priorité
				time.Sleep(500 * time.Millisecond)
				if atomic.LoadInt32(&boostGen) != gen {
					return
				}
			}
		}
	}()
}

var boostMsg atomic.Value

func flushBoost() {
	if s, ok := boostMsg.Load().(string); ok && view != nil && !loginMode {
		view.Eval(`window.__cuoEmit && window.__cuoEmit("cu:boost", ` + s + `)`)
	}
}

// combien de processus réglés, et la priorité obtenue sur la carte graphique (4 haute, 3 au-dessus de la normale, 2 normale, 0 refusée)
func applyBoost(on bool) (n, gpu int) {
	class, tries := uint32(windows.NORMAL_PRIORITY_CLASS), []uintptr{2}
	if on {
		class, tries = windows.ABOVE_NORMAL_PRIORITY_CLASS, []uintptr{4, 3}
	}
	throttle := struct{ Version, Control, State uint32 }{1, 1 | 4, 0} // ni bridage d'énergie, ni horloge ralentie
	if !on {
		throttle.Control = 0 // Windows décide de nouveau
	}
	for _, pid := range ours() {
		h, err := windows.OpenProcess(windows.PROCESS_SET_INFORMATION|windows.PROCESS_QUERY_LIMITED_INFORMATION, false, pid)
		if err != nil {
			continue
		}
		if windows.SetPriorityClass(h, class) == nil {
			n++
		}
		if pSetProcessInformation.Find() == nil {
			pSetProcessInformation.Call(uintptr(h), 4, uintptr(unsafe.Pointer(&throttle)), unsafe.Sizeof(throttle))
		}
		if pGpuPriority.Find() == nil {
			for _, p := range tries {
				if r, _, _ := pGpuPriority.Call(uintptr(h), p); int32(r) >= 0 {
					gpu = max(gpu, int(p))
					break
				}
			}
		}
		windows.CloseHandle(h)
	}
	return
}

// cette appli et ses descendants WebView2, personne d'autre
func ours() []uint32 {
	me := windows.GetCurrentProcessId()
	out := []uint32{me}
	snap, err := windows.CreateToolhelp32Snapshot(windows.TH32CS_SNAPPROCESS, 0)
	if err != nil {
		return out
	}
	defer windows.CloseHandle(snap)
	kids := map[uint32][]uint32{}
	e := windows.ProcessEntry32{Size: uint32(unsafe.Sizeof(windows.ProcessEntry32{}))}
	for err = windows.Process32First(snap, &e); err == nil; err = windows.Process32Next(snap, &e) {
		if strings.EqualFold(windows.UTF16ToString(e.ExeFile[:]), "msedgewebview2.exe") && e.ProcessID != e.ParentProcessID {
			kids[e.ParentProcessID] = append(kids[e.ParentProcessID], e.ProcessID)
		}
	}
	for i := 0; i < len(out) && len(out) < 64; i++ {
		out = append(out, kids[out[i]]...)
	}
	return out
}
