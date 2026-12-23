/* =====================================================================
   COURIERS UNITED · CUNeon, la scène vivante du style Néon (chargée par cu-look.js, seulement avec ce style)
   Derrière le site : une mégalopole industrielle vue d'en haut. Arcologies dans la brume, tours et enseignes, trafic aérien, projecteurs, pluie.
   Tout ce qui bouge en continu n'utilise que transform et opacity (travail de la carte graphique) ; la ville est dessinée une seule fois par palette, en trois plans.
   warp() : changement de page, la caméra glisse vers un autre quartier · le pointeur éclaire et incline les cartes, chaque clic pose un viseur
   Dans l'overlay en jeu : pas de scène (le jeu est derrière), seulement les ondes de clic et la lumière des cartes.
   ===================================================================== */
(function(){
'use strict';
var w = window, d = document, root = d.documentElement, S = null, live = false, raf = 0, calm = false;
try{ calm = w.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
var over = root.classList.contains('q-noski') || root.classList.contains('cu-ovengine');
function v(n){ return getComputedStyle(root).getPropertyValue(n).trim() || '#000'; }
function mk(c, h){ var e = d.createElement('div'); e.className = c; e.setAttribute('aria-hidden', 'true'); if(h) e.innerHTML = h; return e; }

/* ---------- couleurs de la palette ---------- */
function hx(s){ s = s.replace('#', ''); if(s.length === 3) s = s.replace(/./g, '$&$&'); return [0, 2, 4].map(function(i){ return parseInt(s.substr(i, 2), 16) || 0; }); }
function tones(){ return { A:hx(v('--l-a')), B:hx(v('--l-a2')), Y:hx(v('--l-a3')), V:hx(v('--l-a4')), D:hx(v('--l-bg0')), M:hx(v('--l-a4')), G:hx(v('--l-glow')) }; }

/* ---------- la scène ---------- */
var VAN = '<svg viewBox="0 0 150 34"><path class="b" d="M6 18l10-8h58l8-4h30l22 10 10 3v4l-12 4H20L6 24z"/><path class="w" d="M26 15h40"/><rect class="r" x="4" y="19" width="4" height="3"/></svg>';
var CAR = '<svg viewBox="0 0 150 34"><path class="b" d="M10 21l8-7 30-3 16-5h30l24 8 22 4v5l-10 3H18z"/><path class="w" d="M70 13h14"/><rect class="r" x="9" y="18" width="5" height="3"/></svg>';
var LANES = [[43, -2.2, 1, 48], [48, 1.6, 0, 62], [54, -1.4, 1, 40]];   // de simples points de lumière, loin derrière : jamais de traits devant les textes
function lane(l, k){ return '<div class="ln' + (l[2] ? ' is-r' : '') + ' l' + k + '" style="top:' + l[0] + 'vh;--r:' + l[1] + 'deg;--s:' + l[3] + 's"><i></i></div>'; }
function build(){
  S = mk('cu-syn', '<div class="p1"><canvas></canvas><i class="fm"></i></div><i class="bm"></i>' + LANES.slice(0, 2).map(lane).join('') + '' +
    '<div class="cr">' + [0, 1].map(function(k){ return '<i class="k' + k + '">' + (k ? CAR : VAN) + '</i>'; }).join('') + '</div><div class="p2"><canvas></canvas></div>' + LANES.slice(2, 4).map(function(l, k){ return lane(l, k + 2); }).join('') +
    '<div class="p3"><canvas></canvas></div>' + '<i class="rn"></i><i class="vg"></i>');
  d.body.insertBefore(S, d.body.firstChild);
}
// la ville est peinte par cu-city.js, dans un fil à part ; à l'arrivée, chaque plan se pose d'un coup
var CITY = '/cu-city.js?v=2', wk = null, no = 0, url = '', idle = 0;
function card(b){ if(url) URL.revokeObjectURL(url); url = b ? URL.createObjectURL(b) : ''; if(url) root.style.setProperty('--n-city', 'url(' + url + ')'); else root.style.removeProperty('--n-city'); }
function layer(k, W, H, f){ var c = S && S.querySelectorAll('canvas')[k]; if(!c) return; c.width = W; c.height = H; f(c); S.classList.add('is-up'); }
function wants(){
  var T = tones(), L = [{ part:'card', T:T }], q = Math.min(1.5, w.devicePixelRatio || 1, Math.max(1, 2600 / w.innerWidth));
  if(S) [].forEach.call(S.querySelectorAll('canvas'), function(c, i){ if(c.offsetWidth) L.push({ part:i, W:c.offsetWidth, H:c.offsetHeight, q:q, T:T }); });
  return L.length > 1 ? L.slice(1).concat(L[0]) : L;
}
function here(L, n){   // secours : dans la page, un plan à la fois
  function go(){ var o = L.shift(); if(!o || n !== no || !live) return; var c = d.createElement('canvas'); w.CUCity.paint(c, o); if(o.part === 'card') c.toBlob(function(b){ if(n === no && live && b) card(b); }, 'image/webp', .82); else layer(o.part, c.width, c.height, function(t){ t.getContext('2d').drawImage(c, 0, 0); }); setTimeout(go, 60); }
  if(w.CUCity) return go(); var s = d.createElement('script'); s.src = CITY; s.onload = go; d.head.appendChild(s);
}
function draw(){
  if(!live) return; var L = wants(), n = ++no;
  if(!w.Worker || !w.OffscreenCanvas) return here(L, n);
  if(!wk){ try{ wk = new Worker(CITY); }catch(e){ return here(L, n); }
    wk.onmessage = function(e){ var m = e.data; if(m.n !== no || !live){ if(m.bmp) m.bmp.close(); return; } if(m.blob) card(m.blob); else layer(m.part, m.bmp.width, m.bmp.height, function(c){ c.getContext('bitmaprenderer').transferFromImageBitmap(m.bmp); }); };
    wk.onerror = function(){ wk = null; here(wants(), ++no); }; }
  wk.postMessage({ n:n, list:L }); clearTimeout(idle); idle = setTimeout(function(){ if(wk){ wk.terminate(); wk = null; } }, 12000);   // peinture finie : le fil est rendu
}

/* ---------- le pointeur : profondeur du décor, lumière et inclinaison des cartes ---------- */
var CARD = '.spx .crate, .spx .sp-jcard, .spx .sp-next, .ds-fn-choice, .ds-fn-mc, .ds-fn-rc, .cu-rt-rc, .cu-mp-sc, .cu-rs-pl, .cu-dk-t, .ax-card, .lb-slot', hov = null, ev = null, fine = false;
try{ fine = w.matchMedia('(hover: hover) and (pointer: fine)').matches; }catch(e){}
function tick(){
  raf = 0; if(!ev || !live) return;
  if(S && w.innerWidth > 899){ S.style.setProperty('--px', (ev.clientX / w.innerWidth - .5).toFixed(3)); S.style.setProperty('--py', (ev.clientY / w.innerHeight - .5).toFixed(3)); }
  var c = ev.target && ev.target.closest && ev.target.closest(CARD);
  if(c !== hov){ if(hov) hov.classList.remove('n-lit'); hov = c; if(c) c.classList.add('n-lit'); }
  if(c){ var r = c.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height, k = Math.min(1, 300 / r.width); c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%'); c.style.setProperty('--ry', ((x - .5) * 13 * k).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 11 * k).toFixed(2) + 'deg'); }
}
function move(e){ if(!live || calm) return; ev = e; if(!raf) raf = requestAnimationFrame(tick); }
// un clic : un viseur
function tap(e){
  if(!live || calm || e.button || !e.target.closest || e.target.closest('canvas.cu-holo, .cu-rt-map, .cu-game, .cu-arc')) return;
  var b = mk('cu-npop', '<i></i>'); b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px';
  d.body.appendChild(b); setTimeout(function(){ b.remove(); }, 460);
}

/* ---------- changement de page : un projecteur balaie l'écran, chaque bloc s'allume à son passage, et la caméra glisse vers un autre quartier ----------
   La page peut être reconstruite pendant l'animation (des données arrivent) : les nouveaux blocs reprennent là où en étaient les anciens. */
var VIEW = [0, .62, -.7, .3, -.34, .9, -.95, .48], at = 0, t0 = 0, watch = null, wt = 0, beam = null;
var KID = '.crate, .sp-jcard, .dep, .ds-fn-choice, .ds-fn-row, .cu-arc-card, .ax-card, .lb-slot, .cu-faq details, .cu-rk-card, .order-card';
function blocks(){
  var out = [], X = w.innerWidth, Y = w.innerHeight;
  function put(e, k){ if(out.length > 70) return; var r = e.getBoundingClientRect(); if(r.width > 8 && r.height > 4 && r.bottom > 0 && r.top < Y) out.push([e, k, Math.max(0, r.left) / X, Math.max(0, r.top) / Y]); }
  [].forEach.call(d.querySelectorAll('.spx .scr, #app .ds-fn, #app .cu-view, #app .view, .sp-trade'), function(s){
    if(s.parentElement.closest('.scr, .ds-fn') || !s.offsetParent) return;
    [].forEach.call(s.children, function(c){ var k = c.querySelectorAll(KID); if(k.length > 1){ put(c, 0); [].forEach.call(k, function(e){ put(e, 1); }); } else put(c, 1); });
  });
  if(!out.length) [].forEach.call(d.querySelectorAll('#app > *'), function(c){ if(c.offsetParent) put(c, 1); });
  return out;
}
function reveal(){
  var go = performance.now() - t0; if(go > 900) return;
  blocks().forEach(function(b){ var e = b[0]; if(e.__nw === t0 || !e.animate) return; e.__nw = t0; var a = e.animate(b[1] ? [{ opacity:0, transform:'translateY(26px)' }, { opacity:1, transform:'none' }] : [{ opacity:0 }, { opacity:1 }], { duration:b[1] ? 560 : 260, delay:b[1] ? 60 + b[2] * 330 + b[3] * 150 : 0, easing:'cubic-bezier(.16, .84, .3, 1)', fill:'backwards' }); a.currentTime = go; });
}
function warp(){
  if(!live || calm || d.hidden) return; t0 = performance.now(); at = (at + 1) % VIEW.length; if(S) S.style.setProperty('--vx', VIEW[at]);
  if(beam) beam.remove(); var b = beam = mk('cu-warp', '<i></i>'); d.body.appendChild(b); setTimeout(function(){ b.remove(); }, 1000);
  reveal(); requestAnimationFrame(reveal);
  if(w.MutationObserver){ if(!watch) watch = new MutationObserver(reveal); watch.disconnect(); watch.observe(d.getElementById('app') || d.body, { childList:true, subtree:true }); var m = d.querySelector('.sp-main, .spx main, #spMain'); if(m) watch.observe(m, { childList:true, subtree:true }); clearTimeout(wt); wt = setTimeout(function(){ watch.disconnect(); }, 900); }
}

/* ---------- marche / arrêt ---------- */
var rz = 0, vw = w.innerWidth, vh = w.innerHeight;
function start(){ if(live) return; live = true; if(!over) build(); }
function stop(){ live = false; pal = ''; if(hov) hov.classList.remove('n-lit'); hov = null; if(S){ S.remove(); S = null; } card(null); no++; if(wk){ wk.terminate(); wk = null; } }
var pal = '', pt = 0;   // pt : pendant l'essai d'un thème d'organisation, la ville attend que la couleur se pose
function sync(){ var g = w.CULook ? w.CULook.get() : {}; if(g.look !== 'neon'){ stop(); return; } start(); var k = g.sig || g.pal; if(pal !== k){ var first = !pal; pal = k; clearTimeout(pt); if(first) draw(); else pt = setTimeout(draw, g.org ? 260 : 0); } }
if(fine) d.addEventListener('pointermove', move, { passive:true });
d.addEventListener('pointerdown', tap, { passive:true });
w.addEventListener('resize', function(){ clearTimeout(rz); rz = setTimeout(function(){ if(w.innerWidth !== vw || Math.abs(w.innerHeight - vh) > 140){ vw = w.innerWidth; vh = w.innerHeight; draw(); } }, 220); });   // la barre d'adresse d'un téléphone qui rentre ne fait pas tout repeindre
d.addEventListener('visibilitychange', function(){ if(S) S.classList.toggle('is-off', d.hidden); });
w.addEventListener('cu-look', sync);
w.CUNeon = { warp:warp };
if(d.body) sync(); else d.addEventListener('DOMContentLoaded', sync);
})();
