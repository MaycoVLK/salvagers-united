//go:build windows

// Couriers United Overlay — application Windows légère (Go + WebView2 déjà présent dans Windows).
//
// Une fenêtre au premier plan, posée sur l'écran principal, qui affiche /overlay.html du site.
// Économie de performances :
//   - la fenêtre est « découpée » (SetWindowRgn) à la forme exacte des éléments visibles
//     (pastille, alertes, panneaux) : le reste de l'écran n'appartient pas à la fenêtre, la souris
//     va directement au jeu et Windows n'a presque rien à composer par-dessus le jeu ;
//   - sans rien à afficher, la forme est vide : la fenêtre ne coûte plus rien ;
//   - aucune lecture de la mémoire du jeu, aucune injection (compatible Easy Anti-Cheat) ;
//   - si le joueur le demande, lecture de la télémétrie officielle de Star Citizen, sur ce PC (telemetry.go).
package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"sync/atomic"
	"syscall"
	"time"
	"unsafe"

	"github.com/jchv/go-webview2/pkg/edge"
	"golang.org/x/sys/windows"
)

const (
	version = "0.5.14"
	site    = "https://www.couriers-united.space"
	page    = site + "/overlay.html"
)

var (
	user32   = windows.NewLazySystemDLL("user32.dll")
	gdi32    = windows.NewLazySystemDLL("gdi32.dll")
	shell32  = windows.NewLazySystemDLL("shell32.dll")
	kernel32 = windows.NewLazySystemDLL("kernel32.dll")
	dwmapi   = windows.NewLazySystemDLL("dwmapi.dll")

	pDwmEnableBlurBehindWindow = dwmapi.NewProc("DwmEnableBlurBehindWindow")
	pDwmSetWindowAttribute     = dwmapi.NewProc("DwmSetWindowAttribute")

	pRegisterClassExW         = user32.NewProc("RegisterClassExW")
	pCreateWindowExW          = user32.NewProc("CreateWindowExW")
	pDefWindowProcW           = user32.NewProc("DefWindowProcW")
	pShowWindow               = user32.NewProc("ShowWindow")
	pSetWindowPos             = user32.NewProc("SetWindowPos")
	pGetMessageW              = user32.NewProc("GetMessageW")
	pTranslateMessage         = user32.NewProc("TranslateMessage")
	pDispatchMessageW         = user32.NewProc("DispatchMessageW")
	pPostMessageW             = user32.NewProc("PostMessageW")
	pPostQuitMessage          = user32.NewProc("PostQuitMessage")
	pDestroyWindow            = user32.NewProc("DestroyWindow")
	pSetWindowRgn             = user32.NewProc("SetWindowRgn")
	pGetAsyncKeyState         = user32.NewProc("GetAsyncKeyState")
	pGetForegroundWindow      = user32.NewProc("GetForegroundWindow")
	pSetForegroundWindow      = user32.NewProc("SetForegroundWindow")
	pBringWindowToTop         = user32.NewProc("BringWindowToTop")
	pGetWindowThreadProcessId = user32.NewProc("GetWindowThreadProcessId")
	pAttachThreadInput        = user32.NewProc("AttachThreadInput")
	pKeybdEvent               = user32.NewProc("keybd_event")
	pGetSystemMetrics         = user32.NewProc("GetSystemMetrics")
	pLoadImageW               = user32.NewProc("LoadImageW")
	pIsWindow                 = user32.NewProc("IsWindow")
	pSetFocus                 = user32.NewProc("SetFocus")
	pRegisterHotKey           = user32.NewProc("RegisterHotKey")
	pAddClipboardListener     = user32.NewProc("AddClipboardFormatListener")
	pRemoveClipboardListener  = user32.NewProc("RemoveClipboardFormatListener")
	pOpenClipboard            = user32.NewProc("OpenClipboard")
	pCloseClipboard           = user32.NewProc("CloseClipboard")
	pGetClipboardData         = user32.NewProc("GetClipboardData")
	pCreateRectRgn            = gdi32.NewProc("CreateRectRgn")
	pCombineRgn               = gdi32.NewProc("CombineRgn")
	pDeleteObject             = gdi32.NewProc("DeleteObject")
	pShellExecuteW            = shell32.NewProc("ShellExecuteW")
	pCreateMutexW             = kernel32.NewProc("CreateMutexW")
	pGetCurrentThreadId       = kernel32.NewProc("GetCurrentThreadId")
	pGlobalLock               = kernel32.NewProc("GlobalLock")
	pGlobalUnlock             = kernel32.NewProc("GlobalUnlock")
	pGlobalSize               = kernel32.NewProc("GlobalSize")
)

const (
	wsPopup         = 0x80000000
	wsSysMenu       = 0x00080000
	wsOverlapped    = 0x00CF0000
	wsVisible       = 0x10000000
	wsExTopmost     = 0x00000008
	wsExAppWindow   = 0x00040000
	swHide          = 0
	swShow          = 5
	swShowNoActive  = 4
	wmDestroy       = 0x0002
	wmSize          = 0x0005
	wmActivate      = 0x0006
	wmClose         = 0x0010
	wmEraseBkgnd    = 0x0014
	wmDisplayChange = 0x007E
	wmApp           = 0x8000
	rgnOr           = 2
	smCxScreen      = 0
	smCyScreen      = 1
	swpNoSize       = 0x0001
	swpNoMove       = 0x0002
	swpNoActivate   = 0x0010
	hwndTopmost     = ^uintptr(0) // -1

	msgPanel    = wmApp + 1
	msgMsg      = wmApp + 2
	msgTake     = wmApp + 3
	msgBlur     = wmApp + 4
	msgOffline  = wmApp + 5
	msgTopmost  = wmApp + 6
	msgLogin    = wmApp + 7
	msgElev     = wmApp + 8
	msgTele     = wmApp + 9
	msgBoost    = wmApp + 10
	wmClipboard = 0x031D
	wmHotkey    = 0x0312
	modAlt      = 0x0001
	modNoRepeat = 0x4000
)

type wndClassExW struct {
	CbSize        uint32
	Style         uint32
	LpfnWndProc   uintptr
	CbClsExtra    int32
	CbWndExtra    int32
	HInstance     windows.Handle
	HIcon         windows.Handle
	HCursor       windows.Handle
	HbrBackground windows.Handle
	LpszMenuName  *uint16
	LpszClassName *uint16
	HIconSm       windows.Handle
}
type point struct{ X, Y int32 }
type dwmBlurBehind struct {
	Flags      uint32
	Enable     int32
	Rgn        uintptr
	Transition int32
}
type msgT struct {
	Hwnd    uintptr
	Message uint32
	WParam  uintptr
	LParam  uintptr
	Time    uint32
	Pt      point
}

var (
	hwnd      uintptr
	view      *edge.Chromium
	live      bool
	prevFg    uintptr
	ready     int32
	lastRects = ""
	dataPath  string
	hinst     windows.Handle
	appIcon   uintptr
	loginMode bool
	loginURL  string
)

func u16(s string) *uint16 { p, _ := windows.UTF16PtrFromString(s); return p }

/* ------------------------------------------------------------------ pont avec la page */
const bridge = `(function(){
  if(window.top !== window) return;   // seulement la page de l'overlay, jamais le site chargé à l'intérieur
  if(window.cuOverlay) return;
  // retour de Discord sur une autre page du site : la session est enregistrée par cette page, puis on revient à l'overlay
  if(/(^|\.)couriers-united\.space$/.test(location.hostname) && location.pathname !== '/overlay.html'){
    setTimeout(function(){ location.replace('/overlay.html'); }, 2500);
  }
  var L = {};
  function send(o){ try{ window.chrome.webview.postMessage(JSON.stringify(o)); }catch(e){} }
  window.__cuoEmit = function(ch, data){ (L[ch] || []).forEach(function(f){ try{ f(data); }catch(e){} }); };
  window.cuOverlay = {
    app:true, native:true, version:"` + version + `",
    hit:function(){}, mode:function(v){ send({ t:'mode', v:!!v }); },
    rects:function(r){ send({ t:'rects', r:r, d:window.devicePixelRatio || 1 }); },
    open:function(u){ send({ t:'open', u:String(u) }); }, login:function(u){ send({ t:'login', u:String(u) }); },
    ready:function(){ send({ t:'ready' }); }, retry:function(){ send({ t:'retry' }); }, quit:function(){ send({ t:'quit' }); },
    info:function(){ return Promise.resolve({ version:"` + version + `" }); },
    loc:function(v){ send({ t:'loc', v:!!v }); },   // position : ne lit que la ligne copiée par /showlocation, et seulement quand la page le demande (0.5.11)
    tele:{ env:true, nav:true, odo:true, set:function(code){ send({ t:'tele', u:String(code || '') }); }, ask:function(){ send({ t:'teleAsk' }); }, hud:function(ms){ send({ t:'teleHud', d:+ms || 0 }); } },   // télémétrie du jeu : la page donne le code, elle ne peut pas le relire
    on:function(c, f){ (L[c] = L[c] || []).push(f); }
  };
})();`

const offlineHTML = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#07090c;overflow:hidden;font-family:'Segoe UI',system-ui,sans-serif}
.c{position:fixed;top:16px;right:16px;width:360px;padding:14px 16px;background:#0d0f12;border:1px solid rgba(255,164,58,.4);border-left:3px solid #ffa43a;color:#eef0ea;box-sizing:border-box}
.k{font:600 10px/1 Consolas,monospace;letter-spacing:.18em;text-transform:uppercase;color:#ffa43a;margin-bottom:6px}
.t{font-weight:700;font-size:14px;margin-bottom:4px}.x{font-size:12.5px;color:#b9bcb3;line-height:1.45}
</style></head><body><div class="c" id="c"><div class="k">Couriers United Overlay</div><div class="t">Connexion au site…</div>
<div class="x">couriers-united.space ne répond pas pour l'instant. Nouvel essai automatique chaque minute.</div></div>
<script>setTimeout(function(){ var r = document.getElementById('c').getBoundingClientRect(); cuOverlay.rects([[r.left, r.top, r.width, r.height]]); }, 50);
setTimeout(function(){ cuOverlay.retry(); }, 60000);</script></body></html>`

type pageMsg struct {
	T string      `json:"t"`
	V bool        `json:"v"`
	U string      `json:"u"`
	R [][]float64 `json:"r"`
	D float64     `json:"d"`
}

func onMessage(raw string) {
	var m pageMsg
	if json.Unmarshal([]byte(raw), &m) != nil {
		return
	}
	switch m.T {
	case "rects":
		if !loginMode {
			setShape(m.R, m.D)
		}
	case "mode":
		setLive(m.V)
	case "open":
		if strings.HasPrefix(m.U, "https://") {
			shellOpen(m.U)
		}
	case "login":
		// jamais directement dans un événement WebView2 : on passe par la file de messages de la fenêtre
		if strings.HasPrefix(m.U, "https://") {
			loginURL = m.U
			pPostMessageW.Call(hwnd, msgLogin, 0, 0)
		}
	case "ready":
		atomic.StoreInt32(&ready, 1)
		if loginMode {
			endLogin()
		}
	case "tele":
		if !loginMode && len(m.U) <= 200 {
			setTeleCode(strings.TrimSpace(m.U))
		}
	case "loc":
		watchClipboard(m.V && !loginMode)
	case "teleHud":
		if tele != nil {
			tele.setEvery(int(m.D))
			setBoost(m.D > 0 && m.D <= 50 && !loginMode) // guidage en cours
		}
	case "teleAsk":
		if tele != nil {
			tele.repeat()
		}
	case "retry":
		load()
	case "quit":
		pPostMessageW.Call(hwnd, wmClose, 0, 0)
	}
}

func emit(ch string) {
	if view != nil {
		view.Eval(`window.__cuoEmit && window.__cuoEmit("` + ch + `")`)
	}
}

/*
chargement de la page de l'overlay, avec une page « le site ne répond pas » si elle n'a rien dit au bout de 25 s.
Le chien de garde ne vaut que pour CE chargement (loadGen) : une connexion Discord lancée entre-temps
(ready repasse à 0 le temps que le joueur tape son identifiant) ne doit jamais être remplacée par la page hors ligne.
Avant 0.5.7 : un nouveau joueur qui se connectait dans les 25 s suivant le lancement voyait la page Discord
remplacée par « ne répond pas » en pleine saisie, puis la même chose après chaque nouvel essai.
*/
var loadGen int32

func load() {
	atomic.StoreInt32(&ready, 0)
	gen := atomic.AddInt32(&loadGen, 1)
	view.Navigate(page)
	go func() {
		time.Sleep(25 * time.Second)
		if atomic.LoadInt32(&ready) == 0 && atomic.LoadInt32(&loadGen) == gen {
			pPostMessageW.Call(hwnd, msgOffline, 0, 0)
		}
	}()
}

/* ------------------------------------------------------------------ forme de la fenêtre */
func setShape(rects [][]float64, dpr float64) {
	if dpr <= 0 {
		dpr = 1
	}
	b, _ := json.Marshal(rects)
	key := string(b)
	if key == lastRects {
		return
	}
	lastRects = key
	rgn, _, _ := pCreateRectRgn.Call(0, 0, 0, 0)
	for _, r := range rects {
		if len(r) != 4 {
			continue
		}
		x1, y1 := int32(r[0]*dpr), int32(r[1]*dpr)
		x2, y2 := int32((r[0]+r[2])*dpr+0.5), int32((r[1]+r[3])*dpr+0.5)
		one, _, _ := pCreateRectRgn.Call(uintptr(x1), uintptr(y1), uintptr(x2), uintptr(y2))
		pCombineRgn.Call(rgn, rgn, one, rgnOr)
		pDeleteObject.Call(one)
	}
	pSetWindowRgn.Call(hwnd, rgn, 1) // Windows garde la région, pas de DeleteObject
}

/* ------------------------------------------------------------------ mode interactif (Alt+F6) */
func foreground() uintptr { r, _, _ := pGetForegroundWindow.Call(); return r }
func forceForeground(target uintptr) {
	if target == 0 {
		return
	}
	fg := foreground()
	if fg == target {
		return
	}
	me, _, _ := pGetCurrentThreadId.Call()
	var other uintptr
	if fg != 0 {
		other, _, _ = pGetWindowThreadProcessId.Call(fg, 0)
	}
	if other != 0 && other != me {
		pAttachThreadInput.Call(me, other, 1)
	}
	// une pression « Alt » synthétique lève le verrou de Windows qui empêche de changer de fenêtre active
	pKeybdEvent.Call(0x12, 0, 0, 0)
	pKeybdEvent.Call(0x12, 0, 2, 0)
	pBringWindowToTop.Call(target)
	pSetForegroundWindow.Call(target)
	if other != 0 && other != me {
		pAttachThreadInput.Call(me, other, 0)
	}
}
func setLive(v bool) {
	if v == live {
		if v {
			forceForeground(hwnd)
		}
		return
	}
	live = v
	if v {
		if fg := foreground(); fg != 0 && fg != hwnd {
			prevFg = fg
		}
		pSetWindowPos.Call(hwnd, hwndTopmost, 0, 0, 0, 0, swpNoMove|swpNoSize)
		forceForeground(hwnd)
		pSetFocus.Call(hwnd)
		view.Focus()
		emit("cu:open")
	} else {
		emit("cu:close")
		if prevFg != 0 {
			if ok, _, _ := pIsWindow.Call(prevFg); ok != 0 {
				forceForeground(prevFg) // retour au jeu
			}
		}
		prevFg = 0
	}
}

/* ------------------------------------------------------------------ raccourcis : lecture directe du clavier (marche même quand le jeu capte les touches) */
func keyLoop() {
	keys := map[uintptr]uint32{0x75: msgPanel, 0x4D: msgMsg, 0x4A: msgTake} // F6, M, J (+ Alt)
	was := map[uintptr]bool{}
	last := map[uintptr]time.Time{}
	tick := 0
	for {
		time.Sleep(30 * time.Millisecond)
		tick++
		if tick%170 == 0 { // ~5 s : on reste au-dessus du jeu
			pPostMessageW.Call(hwnd, msgTopmost, 0, 0)
		}
		if tick%67 == 0 && !elevWarned && !selfElevated { // ~2 s : le jeu au premier plan tourne-t-il en administrateur ?
			if fg := foreground(); fg != 0 && fg != hwnd && elevatedWindow(fg) {
				elevWarned = true
				pPostMessageW.Call(hwnd, msgElev, 0, 0)
			}
		}
		alt, _, _ := pGetAsyncKeyState.Call(0x12)
		altDown := alt&0x8000 != 0
		for vk, msg := range keys {
			s, _, _ := pGetAsyncKeyState.Call(vk)
			down := altDown && s&0x8000 != 0
			if down && !was[vk] && time.Since(last[vk]) > 350*time.Millisecond {
				last[vk] = time.Now()
				pPostMessageW.Call(hwnd, uintptr(msg), 0, 0)
			}
			was[vk] = down
		}
	}
}

/*
------------------------------------------------------------------ jeu lancé en administrateur

	L'overlay tourne avec les droits normaux (le Store refuse les droits administrateur). Si le joueur lance Star Citizen
	en administrateur, Windows empêche une appli normale de lire le clavier quand le jeu est au premier plan : Alt+M et Alt+J
	ne passent plus. Alt+F6 reste disponible (raccourci système enregistré auprès de Windows, voir hotkeys).
*/
var elevWarned, selfElevated bool

func elevatedWindow(h uintptr) bool {
	var pid uint32
	pGetWindowThreadProcessId.Call(h, uintptr(unsafe.Pointer(&pid)))
	if pid == 0 {
		return false
	}
	p, err := windows.OpenProcess(windows.PROCESS_QUERY_LIMITED_INFORMATION, false, pid)
	if err != nil {
		return false
	}
	defer windows.CloseHandle(p)
	var tok windows.Token
	if err := windows.OpenProcessToken(p, windows.TOKEN_QUERY, &tok); err != nil {
		return err == windows.ERROR_ACCESS_DENIED // un processus en administrateur refuse qu'on lise son jeton
	}
	defer tok.Close()
	return tok.IsElevated()
}

// Alt+F6 : raccourci système (WM_HOTKEY), reçu même quand le jeu au premier plan tourne en administrateur.
// Alt+M et Alt+J restent lus par keyLoop : un raccourci système « mangerait » la touche, et le jeu ne la recevrait plus.
func hotkeys() {
	pRegisterHotKey.Call(hwnd, 1, modAlt|modNoRepeat, 0x75)
}

// les deux chemins (raccourci système + lecture du clavier) peuvent signaler la même pression : on n'en garde qu'une
var lastKey = map[uint32]time.Time{}

func fresh(msg uint32) bool {
	if time.Since(lastKey[msg]) < 300*time.Millisecond {
		return false
	}
	lastKey[msg] = time.Now()
	return true
}

/* ------------------------------------------------------------------ fenêtre */
func wndProc(h uintptr, msg uint32, wp, lp uintptr) uintptr {
	switch msg {
	case wmSize:
		if h == hwnd && view != nil {
			view.Resize()
		}
		return 0
	case wmEraseBkgnd:
		return 1
	case wmActivate:
		if h == hwnd && wp&0xFFFF == 0 && live && !loginMode { // fenêtre désactivée (retour au jeu par Alt+Tab ou clic)
			go func() { time.Sleep(150 * time.Millisecond); pPostMessageW.Call(hwnd, msgBlur, 0, 0) }()
		}
	case msgBlur:
		if live && !loginMode && foreground() != hwnd {
			prevFg = 0
			setLive(false)
		}
		return 0
	case wmHotkey:
		if wp == 1 {
			pPostMessageW.Call(hwnd, msgPanel, 0, 0)
		}
		return 0
	case wmClipboard:
		readPosition()
		return 0
	case msgTele:
		flushTele()
		return 0
	case msgBoost:
		flushBoost()
		return 0
	case msgElev:
		emit("cu:elev")
		return 0
	case msgPanel:
		if !fresh(msgPanel) {
			return 0
		}
		if loginMode { // Alt+F6 pendant la connexion : on annule
			load()
			endLogin()
			return 0
		}
		setLive(!live)
		return 0
	case msgLogin:
		startLogin()
		return 0
	case msgMsg:
		if !fresh(msgMsg) {
			return 0
		}
		setLive(true)
		emit("cu:msg")
		return 0
	case msgTake:
		if !fresh(msgTake) {
			return 0
		}
		emit("cu:take")
		return 0
	case msgOffline:
		if atomic.LoadInt32(&ready) == 0 && !loginMode { // jamais pendant la connexion Discord
			view.NavigateToString(offlineHTML)
		}
		return 0
	case msgTopmost:
		pSetWindowPos.Call(hwnd, hwndTopmost, 0, 0, 0, 0, swpNoMove|swpNoSize|swpNoActivate)
		return 0
	case wmDisplayChange:
		if h == hwnd && !loginMode {
			w, _, _ := pGetSystemMetrics.Call(smCxScreen)
			hh, _, _ := pGetSystemMetrics.Call(smCyScreen)
			pSetWindowPos.Call(hwnd, hwndTopmost, 0, 0, w, hh, swpNoActivate)
		}
	case wmClose:
		pPostQuitMessage.Call(0)
		return 0
	}
	r, _, _ := pDefWindowProcW.Call(h, uintptr(msg), wp, lp)
	return r
}

func registerClass(name string) {
	wc := wndClassExW{
		CbSize:        uint32(unsafe.Sizeof(wndClassExW{})),
		HInstance:     hinst,
		LpszClassName: u16(name),
		HIcon:         windows.Handle(appIcon),
		HIconSm:       windows.Handle(appIcon),
		LpfnWndProc:   windows.NewCallback(wndProc),
	}
	pRegisterClassExW.Call(uintptr(unsafe.Pointer(&wc)))
}

/*
connexion Discord : la fenêtre de l'overlay se réduit au centre de l'écran le temps de la connexion,

	puis Discord renvoie sur la page de l'overlay, qui enregistre la session et reprend sa place
*/
func startLogin() {
	if loginURL == "" {
		return
	}
	loginMode = true
	if live {
		live = false
	}
	sw, _, _ := pGetSystemMetrics.Call(smCxScreen)
	sh, _, _ := pGetSystemMetrics.Call(smCyScreen)
	w, h := sw*36/100, sh*82/100
	if w < 520 {
		w = 520
	}
	pSetWindowRgn.Call(hwnd, 0, 1) // toute la fenêtre visible
	pSetWindowPos.Call(hwnd, hwndTopmost, (sw-w)/2, (sh-h)/2, w, h, 0)
	view.Resize()
	forceForeground(hwnd)
	pSetFocus.Call(hwnd)
	view.Focus()
	atomic.StoreInt32(&ready, 0)
	atomic.AddInt32(&loadGen, 1) // le chien de garde du chargement précédent ne s'applique plus
	view.Navigate(loginURL)
	loginURL = ""
}
func endLogin() {
	loginMode = false
	lastRects = "-"
	empty, _, _ := pCreateRectRgn.Call(0, 0, 0, 0)
	pSetWindowRgn.Call(hwnd, empty, 1)
	sw, _, _ := pGetSystemMetrics.Call(smCxScreen)
	sh, _, _ := pGetSystemMetrics.Call(smCyScreen)
	pSetWindowPos.Call(hwnd, hwndTopmost, 0, 0, sw, sh, swpNoActivate)
	view.Resize()
	if prevFg != 0 {
		if ok, _, _ := pIsWindow.Call(prevFg); ok != 0 {
			forceForeground(prevFg)
		}
	}
	prevFg = 0
}

func shellOpen(url string) {
	pShellExecuteW.Call(0, uintptr(unsafe.Pointer(u16("open"))), uintptr(unsafe.Pointer(u16(url))), 0, 0, swShow)
}

func main() {
	runtime.LockOSThread()

	// une seule instance
	pCreateMutexW.Call(0, 0, uintptr(unsafe.Pointer(u16("CouriersUnitedOverlay.single"))))
	if windows.GetLastError() == syscall.Errno(183) { // ERROR_ALREADY_EXISTS
		return
	}

	_ = windows.GetModuleHandleEx(0, nil, &hinst)
	appIcon, _, _ = pLoadImageW.Call(uintptr(hinst), 1, 1, 0, 0, 0x40) // icône intégrée (ressource 1)
	dataPath = filepath.Join(os.Getenv("AppData"), "CouriersUnitedOverlay")

	registerClass("CUOverlay")

	w, _, _ := pGetSystemMetrics.Call(smCxScreen)
	h, _, _ := pGetSystemMetrics.Call(smCyScreen)
	hwnd, _, _ = pCreateWindowExW.Call(wsExTopmost|wsExAppWindow, uintptr(unsafe.Pointer(u16("CUOverlay"))), uintptr(unsafe.Pointer(u16("Couriers United Overlay"))),
		wsPopup|wsSysMenu, 0, 0, w, h, 0, 0, uintptr(hinst), 0)

	// transparence : Windows laisse voir le jeu derrière les zones semi-transparentes de la page
	// (même technique que les fenêtres transparentes de Tauri : flou d'arrière-plan sur une zone vide)
	if pDwmEnableBlurBehindWindow.Find() == nil {
		none, _, _ := pCreateRectRgn.Call(0, 0, ^uintptr(0), ^uintptr(0)) // (0,0,-1,-1)
		bb := dwmBlurBehind{Flags: 1 | 2, Enable: 1, Rgn: none}
		pDwmEnableBlurBehindWindow.Call(hwnd, uintptr(unsafe.Pointer(&bb)))
		pDeleteObject.Call(none)
	}
	os.Setenv("WEBVIEW2_DEFAULT_BACKGROUND_COLOR", "00000000") // fond de WebView2 transparent
	// Windows 11 dessine un liseré clair et des coins arrondis autour des fenêtres : on les désactive
	if pDwmSetWindowAttribute.Find() == nil {
		none := uint32(0xFFFFFFFE)                                                  // DWMWA_COLOR_NONE
		pDwmSetWindowAttribute.Call(hwnd, 34, uintptr(unsafe.Pointer(&none)), 4)    // DWMWA_BORDER_COLOR
		square := uint32(1)                                                         // DWMWCP_DONOTROUND
		pDwmSetWindowAttribute.Call(hwnd, 33, uintptr(unsafe.Pointer(&square)), 4)  // DWMWA_WINDOW_CORNER_PREFERENCE
		disabled := uint32(1)                                                       // DWMNCRP_DISABLED : pas d'ombre ni de cadre
		pDwmSetWindowAttribute.Call(hwnd, 2, uintptr(unsafe.Pointer(&disabled)), 4) // DWMWA_NCRENDERING_POLICY
	}

	// forme vide au départ : rien n'est affiché tant que la page n'a pas dit quoi montrer
	empty, _, _ := pCreateRectRgn.Call(0, 0, 0, 0)
	pSetWindowRgn.Call(hwnd, empty, 0)
	pShowWindow.Call(hwnd, swShowNoActive)

	// WebView2 croit parfois la fenêtre cachée par le jeu en plein écran, et cesse alors de la dessiner (0.5.14)
	os.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", "--disable-features=CalculateNativeWinOcclusion --disable-backgrounding-occluded-windows --disable-renderer-backgrounding")
	view = edge.NewChromium()
	view.DataPath = dataPath
	view.MessageCallback = onMessage
	if !view.Embed(hwnd) {
		windows.MessageBox(0, u16("WebView2 est introuvable sur ce PC. Installe « Microsoft Edge WebView2 Runtime » puis relance l'overlay."), u16("Couriers United Overlay"), 0x10)
		return
	}
	view.Resize()
	view.Init(bridge)
	load()

	selfElevated = windows.GetCurrentProcessToken().IsElevated()
	hotkeys()
	go keyLoop()
	startTelemetry()

	var m msgT
	for {
		r, _, _ := pGetMessageW.Call(uintptr(unsafe.Pointer(&m)), 0, 0, 0)
		if int32(r) <= 0 {
			break
		}
		pTranslateMessage.Call(uintptr(unsafe.Pointer(&m)))
		pDispatchMessageW.Call(uintptr(unsafe.Pointer(&m)))
	}
}
