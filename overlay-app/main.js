/* =====================================================================
   COURIERS UNITED OVERLAY · application Windows
   Une fenêtre transparente, toujours au premier plan, posée sur tout l'écran principal.
   Elle affiche la page /overlay.html du site : tout le contenu (jobs, events, messagerie,
   alertes) vient du site, donc une mise à jour du site met l'overlay à jour sans réinstaller.
   La souris traverse la fenêtre partout, sauf sur le panneau et les alertes.
   Aucune lecture de la mémoire du jeu, aucune injection : compatible Easy Anti-Cheat.
   ===================================================================== */
const { app, BrowserWindow, globalShortcut, ipcMain, screen, Tray, Menu, shell, nativeImage, net } = require('electron');
const path = require('path');
const fs = require('fs');

const SITE = 'https://www.couriers-united.space';   // l'adresse sans « www » redirige ici
const PAGE = '/overlay.html';
const ALLOWED_LOGIN = /(^|\.)(discord\.com|discordapp\.com|supabase\.co|hcaptcha\.com|cloudflare\.com)$/i;

let win = null, loginWin = null, tray = null, base = SITE, shown = true, retry = 0, live = false, rects = [], through = true;

/* ------------------------------------------------------------------ réglages */
const cfgFile = () => path.join(app.getPath('userData'), 'config.json');
let cfg = { autostart: false };
function loadCfg(){ try{ cfg = Object.assign(cfg, JSON.parse(fs.readFileSync(cfgFile(), 'utf8'))); }catch(e){} }
function saveCfg(){ try{ fs.mkdirSync(path.dirname(cfgFile()), { recursive: true }); fs.writeFileSync(cfgFile(), JSON.stringify(cfg, null, 2)); }catch(e){} }

function origin(u){ try{ return new URL(u).origin; }catch(e){ return ''; } }
function host(u){ try{ return new URL(u).hostname; }catch(e){ return ''; } }
function isSite(u){ const h = host(u); return u.indexOf('https://') === 0 && (h === 'www.couriers-united.space' || h === 'couriers-united.space'); }

/* ------------------------------------------------------------------ prendre vraiment la main sur le jeu (Windows)
   Un jeu au premier plan garde la souris et le clavier : un simple focus() ne suffit pas. On passe par les
   fonctions de Windows (comme les overlays Discord / Steam) pour mettre l'overlay au premier plan, puis
   rendre la main à la fenêtre du jeu en sortant. */
let W = null, prevFg = 0;
function winApi(){
  if(W !== null) return W;
  W = false;
  if(process.platform !== 'win32') return W;
  try{
    const koffi = require('koffi');
    const u = koffi.load('user32.dll'), k = koffi.load('kernel32.dll');
    W = {
      GetForegroundWindow: u.func('GetForegroundWindow', 'intptr_t', []),
      SetForegroundWindow: u.func('SetForegroundWindow', 'int', ['intptr_t']),
      BringWindowToTop: u.func('BringWindowToTop', 'int', ['intptr_t']),
      ShowWindow: u.func('ShowWindow', 'int', ['intptr_t', 'int']),
      IsWindow: u.func('IsWindow', 'int', ['intptr_t']),
      GetWindowThreadProcessId: u.func('GetWindowThreadProcessId', 'uint32_t', ['intptr_t', 'void *']),
      AttachThreadInput: u.func('AttachThreadInput', 'int', ['uint32_t', 'uint32_t', 'int']),
      keybd_event: u.func('keybd_event', 'void', ['uint8_t', 'uint8_t', 'uint32_t', 'uintptr_t']),
      GetAsyncKeyState: u.func('GetAsyncKeyState', 'int16_t', ['int']),
      GetCurrentThreadId: k.func('GetCurrentThreadId', 'uint32_t', [])
    };
  }catch(e){ console.warn('koffi', e); W = false; }
  return W;
}
function myHwnd(){ try{ const b = win.getNativeWindowHandle(); return b.length >= 8 ? Number(b.readBigUInt64LE(0)) : b.readUInt32LE(0); }catch(e){ return 0; } }
function forceForeground(hwnd){
  const w = winApi(); if(!w || !hwnd) return false;
  try{
    const fg = w.GetForegroundWindow();
    if(fg === hwnd) return true;
    const me = w.GetCurrentThreadId(), other = fg ? w.GetWindowThreadProcessId(fg, null) : 0;
    if(other && other !== me) w.AttachThreadInput(me, other, 1);
    // une pression « Alt » synthétique lève le verrou de Windows qui empêche de changer de fenêtre active
    w.keybd_event(0x12, 0, 0, 0); w.keybd_event(0x12, 0, 2, 0);
    w.BringWindowToTop(hwnd);
    const ok = w.SetForegroundWindow(hwnd);
    if(other && other !== me) w.AttachThreadInput(me, other, 0);
    return ok;
  }catch(e){ return false; }
}

/* ------------------------------------------------------------------ quel site charger */
async function pageExists(siteUrl){
  try{
    const r = await net.fetch(siteUrl + PAGE + '?probe=' + Date.now(), { method: 'GET', cache: 'no-store' });
    if(!r.ok) return false;
    const tx = await r.text();
    return tx.indexOf('Couriers United Overlay') !== -1;
  }catch(e){ return false; }
}

/* ------------------------------------------------------------------ fenêtre overlay */
function fitToScreen(){
  if(!win) return;
  const b = screen.getPrimaryDisplay().bounds;
  win.setBounds({ x: b.x, y: b.y, width: b.width, height: b.height });
}
function createWindow(){
  const b = screen.getPrimaryDisplay().bounds;
  win = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height,
    transparent: true, frame: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false,
    skipTaskbar: false, hasShadow: false, alwaysOnTop: true, show: false, backgroundColor: '#00000000',
    title: 'Couriers United Overlay', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, spellcheck: false }
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.webContents.setWindowOpenHandler(({ url }) => { if(/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => {
    if(isSite(url)) return;
    e.preventDefault();
    if(ALLOWED_LOGIN.test(host(url))) openLogin(url);
    else if(/^https:\/\//.test(url)) shell.openExternal(url);
  });
  // si on atterrit ailleurs que sur la page overlay du site (ex. retour de connexion sur l'accueil), on y revient
  win.webContents.on('did-navigate', (e, url) => {
    if(isSite(url) && new URL(url).pathname !== PAGE) setTimeout(() => load(), 1500);
  });
  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => { if(isMain && code !== -3){ clearTimeout(retry); retry = setTimeout(() => load(), 10000); } });
  win.webContents.on('render-process-gone', () => setTimeout(() => load(), 2000));
  win.once('ready-to-show', () => { win.showInactive(); });
  win.webContents.on('did-finish-load', () => { rects = []; if(live) send('cu:open'); });
  load();
}
// la page du site est en ligne : on l'affiche ; sinon (site injoignable, page pas encore publiée) un petit
// message local, et on réessaie toutes les minutes
async function load(){
  if(!win) return;
  clearTimeout(retry);
  if(await pageExists(base)) win.loadURL(base + PAGE).catch(() => {});
  else{ win.loadFile(path.join(__dirname, 'offline.html')).catch(() => {}); retry = setTimeout(load, 60000); }
}

/* connexion Discord : une vraie fenêtre (opaque, déplaçable), qui se ferme toute seule une fois connecté */
function openLogin(url){
  if(loginWin){ loginWin.focus(); loginWin.loadURL(url).catch(() => {}); return; }
  loginWin = new BrowserWindow({
    width: 520, height: 820, title: 'Couriers United · Connexion', autoHideMenuBar: true, alwaysOnTop: true, backgroundColor: '#07090c',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  loginWin.webContents.setWindowOpenHandler(({ url: u }) => { if(/^https:\/\//.test(u)) shell.openExternal(u); return { action: 'deny' }; });
  let done = false;
  const check = (u) => {
    if(done || !isSite(u)) return;
    done = true;
    // la page du site enregistre la session (même stockage que l'overlay), puis on ferme
    setTimeout(() => { try{ loginWin && loginWin.close(); }catch(e){} load(); }, 2500);
  };
  loginWin.webContents.on('did-navigate', (e, u) => check(u));
  loginWin.webContents.on('did-redirect-navigation', (e, u) => check(u));
  loginWin.on('closed', () => { loginWin = null; });
  loginWin.loadURL(url).catch(() => {});
}

/* ------------------------------------------------------------------ pont avec la page */
function fromSite(e){ try{ return isSite(e.senderFrame.url); }catch(err){ return false; } }
// zones cliquables (panneau, pastille, alertes) envoyées par la page, en pixels de la fenêtre
ipcMain.on('cu:rects', (e, list) => {
  if(!fromSite(e) || !Array.isArray(list)) return;
  rects = list.filter((r) => Array.isArray(r) && r.length === 4 && r.every((n) => typeof n === 'number')).slice(0, 20);
});
ipcMain.on('cu:hit', (e, on) => { if(!fromSite(e) || !win || live || rects.length) return; setThrough(!on); });   // ancienne page
ipcMain.on('cu:mode', (e, on) => { if(!fromSite(e)) return; setLive(!!on); });
ipcMain.on('cu:url', (e, url) => { if(!fromSite(e)) return; if(typeof url === 'string' && /^https:\/\//.test(url)) shell.openExternal(url); });

function setThrough(v){ if(!win || v === through) return; through = v; win.setIgnoreMouseEvents(v, { forward: true }); }
/* mode interactif (Alt+F6) : l'overlay prend la souris et le clavier ; Échap, Alt+F6 ou un clic hors du panneau rend la main au jeu */
function setLive(v){
  if(!win || win.isDestroyed()) return;
  if(v && !shown) setShown(true);
  if(v && live){ win.focus(); return; }   // déjà en mode interactif
  live = v;
  if(v){
    const w = winApi();
    if(w){ const fg = w.GetForegroundWindow(); if(fg && fg !== myHwnd()) prevFg = fg; }
    through = false; win.setIgnoreMouseEvents(false); win.setAlwaysOnTop(true, 'screen-saver');
    forceForeground(myHwnd()); win.focus(); win.webContents.focus();
    setTimeout(() => { if(live && win && !win.isFocused()){ forceForeground(myHwnd()); win.focus(); win.webContents.focus(); } }, 120);
    send('cu:open');
  }else{
    through = true; win.setIgnoreMouseEvents(true, { forward: true }); send('cu:close');
    const w = winApi();
    if(w && prevFg && w.IsWindow(prevFg)) forceForeground(prevFg);   // retour au jeu
    else if(win.isFocused()) win.blur();
    prevFg = 0;
  }
}
/* hors mode interactif : la souris traverse l'overlay, sauf au-dessus du panneau / des alertes (curseur libre, ex. mobiGlas ou bureau) */
function hoverLoop(){
  setInterval(() => {
    if(!win || win.isDestroyed() || live || !shown) return;
    const p = screen.getCursorScreenPoint(), b = win.getBounds(), x = p.x - b.x, y = p.y - b.y;
    const over = rects.some((r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]);
    setThrough(!over);
  }, 40);
}
ipcMain.handle('cu:info', (e) => fromSite(e) ? { version: app.getVersion(), base } : null);

function send(ch){ if(win && !win.isDestroyed()) win.webContents.send(ch); }
function setShown(v){
  shown = v;
  if(!win) return;
  if(v) win.showInactive(); else{ if(live) setLive(false); win.hide(); }
  buildTray();
}

/* ------------------------------------------------------------------ raccourcis (marchent même quand le jeu a le focus) */
const ACTIONS = {
  panel: () => setLive(!live),
  msg: () => { setLive(true); send('cu:msg'); },
  take: () => send('cu:take')
};
let lastFire = {};
function fire(name){ const now = Date.now(); if(now - (lastFire[name] || 0) < 400) return; lastFire[name] = now; ACTIONS[name](); }
function shortcuts(){
  globalShortcut.unregisterAll();
  const reg = (acc, name) => { try{ if(!globalShortcut.register(acc, () => fire(name))) console.warn('raccourci pris :', acc); }catch(e){} };
  reg('Alt+F6', 'panel');
  reg('Alt+M', 'msg');
  reg('Alt+J', 'take');
  // Certains jeux (dont Star Citizen) captent le clavier et Windows ne transmet plus les raccourcis :
  // on lit aussi directement l'état des touches, plusieurs fois par seconde.
  const w = winApi();
  if(!w) return;
  const KEYS = { panel: 0x75, msg: 0x4D, take: 0x4A };   // F6, M, J (+ Alt)
  const was = {};
  setInterval(() => {
    let alt = false;
    try{ alt = (w.GetAsyncKeyState(0x12) & 0x8000) !== 0; }catch(e){ return; }
    Object.keys(KEYS).forEach((name) => {
      let down = false;
      try{ down = alt && (w.GetAsyncKeyState(KEYS[name]) & 0x8000) !== 0; }catch(e){}
      if(down && !was[name]) fire(name);
      was[name] = down;
    });
  }, 25);
}

/* ------------------------------------------------------------------ icône près de l'horloge */
function autostartPath(){ return process.env.PORTABLE_EXECUTABLE_FILE || process.execPath; }
function buildTray(){
  const img = nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16 });
  if(!tray){ tray = new Tray(img); tray.setToolTip('Couriers United Overlay'); tray.on('click', () => setShown(!shown)); }
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Couriers United Overlay ' + app.getVersion(), enabled: false },
    { type: 'separator' },
    { label: shown ? 'Masquer l\'overlay' : 'Afficher l\'overlay', click: () => setShown(!shown) },
    { label: 'Ouvrir Couriers United (Alt+F6)', click: () => setLive(true) },
    { label: 'Recharger', click: () => load() },
    { type: 'separator' },
    { label: 'Lancer avec Windows', type: 'checkbox', checked: !!cfg.autostart, click: (it) => {
      cfg.autostart = it.checked; saveCfg();
      try{ app.setLoginItemSettings({ openAtLogin: cfg.autostart, path: autostartPath() }); }catch(e){}
    } },
    { label: 'Ouvrir le site', click: () => shell.openExternal(base) },
    { type: 'separator' },
    { label: 'Quitter', click: () => app.quit() }
  ]));
}

/* ------------------------------------------------------------------ démarrage */
if(!app.requestSingleInstanceLock()){ app.quit(); }
else{
  app.on('second-instance', () => setLive(true));
  app.whenReady().then(async () => {
    loadCfg();
    createWindow();
    buildTray();
    shortcuts();
    hoverLoop();
    // l'utilisateur repasse sur le jeu (Alt+Tab, clic sur le jeu) : on sort du mode interactif
    win.on('blur', () => { if(live) setTimeout(() => { if(live && win && !win.isFocused()) setLive(false); }, 150); });
    // fermer depuis la barre des tâches = quitter l'app
    win.on('close', () => { app.quit(); });
    screen.on('display-metrics-changed', fitToScreen);
    screen.on('display-added', fitToScreen);
    screen.on('display-removed', fitToScreen);
    // garde la fenêtre au-dessus du jeu (certains jeux repassent devant en plein écran)
    setInterval(() => { if(win && shown && !win.isDestroyed()) win.setAlwaysOnTop(true, 'screen-saver'); }, 5000);
  });
  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.on('window-all-closed', () => app.quit());
}
