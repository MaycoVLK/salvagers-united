/* Pont minimal entre la page overlay du site et l'app Windows (aucun accès au disque ni au système). */
const { contextBridge, ipcRenderer } = require('electron');
const CHANNELS = ['cu:toggle', 'cu:msg', 'cu:take'];
contextBridge.exposeInMainWorld('cuOverlay', {
  app: true,
  hit: (on) => ipcRenderer.send('cu:hit', !!on),
  focus: () => ipcRenderer.send('cu:focus'),
  release: () => ipcRenderer.send('cu:release'),
  open: (url) => ipcRenderer.send('cu:open', String(url)),
  info: () => ipcRenderer.invoke('cu:info'),
  on: (ch, fn) => { if(CHANNELS.indexOf(ch) !== -1 && typeof fn === 'function') ipcRenderer.on(ch, () => fn()); }
});
