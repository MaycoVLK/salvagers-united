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

const SITES = {
  prod: 'https://couriers-united.space',
  test: 'https://couriers-united-git-preview-salvagers-united.vercel.app'
};
const PAGE = '/overlay.html';
const ALLOWED_LOGIN = /(^|\.)(discord\.com|discordapp\.com|supabase\.co|hcaptcha\.com|cloudflare\.com)$/i;

let win = null, loginWin = null, tray = null, base = SITES.prod, shown = true;

/* ------------------------------------------------------------------ réglages */
const cfgFile = () => path.join(app.getPath('userData'), 'config.json');
let cfg = { site: 'prod', autostart: false };
function loadCfg(){ try{ cfg = Object.assign(cfg, JSON.parse(fs.readFileSync(cfgFile(), 'utf8'))); }catch(e){} }
function saveCfg(){ try{ fs.mkdirSync(path.dirname(cfgFile()), { recursive: true }); fs.writeFileSync(cfgFile(), JSON.stringify(cfg, null, 2)); }catch(e){} }

function origin(u){ try{ return new URL(u).origin; }catch(e){ return ''; } }
function host(u){ try{ return new URL(u).hostname; }catch(e){ return ''; } }
function isSite(u){ return origin(u) === origin(base); }

/* ------------------------------------------------------------------ quel site charger */
async function pageExists(siteUrl){
  try{
    const r = await net.fetch(siteUrl + PAGE + '?probe=' + Date.now(), { method: 'GET', cache: 'no-store' });
    if(!r.ok) return false;
    const tx = await r.text();
    return tx.indexOf('Couriers United Overlay') !== -1;
  }catch(e){ return false; }
}
async function pickBase(){
  const want = SITES[cfg.site] || SITES.prod;
  if(await pageExists(want)) return want;
  // la page n'est pas encore en production (pas encore fusionnée) : on prend le site de test
  const other = want === SITES.prod ? SITES.test : SITES.prod;
  if(await pageExists(other)) return other;
  return want;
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
    skipTaskbar: true, hasShadow: false, alwaysOnTop: true, show: false, backgroundColor: '#00000000',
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
  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => { if(isMain) setTimeout(() => load(), 10000); });
  win.webContents.on('render-process-gone', () => setTimeout(() => load(), 2000));
  win.once('ready-to-show', () => { win.showInactive(); });
  load();
}
function load(){ if(win) win.loadURL(base + PAGE).catch(() => {}); }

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
ipcMain.on('cu:hit', (e, on) => { if(!fromSite(e) || !win) return; win.setIgnoreMouseEvents(!on, { forward: true }); });
ipcMain.on('cu:focus', (e) => { if(!fromSite(e) || !win) return; win.setIgnoreMouseEvents(false, { forward: true }); win.focus(); });
ipcMain.on('cu:release', (e) => { if(!fromSite(e) || !win) return; win.blur(); });
ipcMain.on('cu:open', (e, url) => { if(!fromSite(e)) return; if(typeof url === 'string' && /^https:\/\//.test(url)) shell.openExternal(url); });
ipcMain.handle('cu:info', (e) => fromSite(e) ? { version: app.getVersion(), site: cfg.site, base } : null);

function send(ch){ if(win && !win.isDestroyed()) win.webContents.send(ch); }
function setShown(v){
  shown = v;
  if(!win) return;
  if(v) win.showInactive(); else win.hide();
  buildTray();
}

/* ------------------------------------------------------------------ raccourcis (marchent même quand le jeu a le focus) */
function shortcuts(){
  globalShortcut.unregisterAll();
  const reg = (acc, fn) => { try{ if(!globalShortcut.register(acc, fn)) console.warn('raccourci pris :', acc); }catch(e){} };
  reg('Alt+F2', () => { if(!shown) setShown(true); send('cu:toggle'); });
  reg('Alt+M', () => { if(!shown) setShown(true); win.setIgnoreMouseEvents(false, { forward: true }); win.focus(); send('cu:msg'); });
  reg('Alt+J', () => send('cu:take'));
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
    { label: 'Ouvrir / réduire le panneau (Alt+F2)', click: () => { if(!shown) setShown(true); send('cu:toggle'); } },
    { label: 'Recharger', click: () => load() },
    { type: 'separator' },
    { label: 'Site', submenu: [
      { label: 'Production (couriers-united.space)', type: 'radio', checked: base === SITES.prod, click: () => { cfg.site = 'prod'; saveCfg(); base = SITES.prod; load(); buildTray(); } },
      { label: 'Test (preview)', type: 'radio', checked: base === SITES.test, click: () => { cfg.site = 'test'; saveCfg(); base = SITES.test; load(); buildTray(); } }
    ] },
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
  app.on('second-instance', () => { setShown(true); send('cu:toggle'); });
  app.whenReady().then(async () => {
    loadCfg();
    base = await pickBase();
    createWindow();
    buildTray();
    shortcuts();
    screen.on('display-metrics-changed', fitToScreen);
    screen.on('display-added', fitToScreen);
    screen.on('display-removed', fitToScreen);
    // garde la fenêtre au-dessus du jeu (certains jeux repassent devant en plein écran)
    setInterval(() => { if(win && shown && !win.isDestroyed()) win.setAlwaysOnTop(true, 'screen-saver'); }, 5000);
  });
  app.on('will-quit', () => globalShortcut.unregisterAll());
  app.on('window-all-closed', () => app.quit());
}
