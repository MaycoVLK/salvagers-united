/* =====================================================================
   COURIERS UNITED · CUNeon, la scène vivante du style Néon (chargée par cu-look.js, seulement avec ce style)
   Derrière le site : un coucher de soleil synthwave. Ciel, étoiles, soleil rayé, ville, montagnes en fil de fer, voitures volantes, sol en grille qui défile.
   Tout ce qui bouge en continu n'utilise que transform et opacity (travail de la carte graphique) ; la ville et les montagnes sont dessinées une seule fois.
   warp() : changement de page, la grille accélère et la lumière file · le pointeur éclaire et incline les cartes, chaque clic lance une onde
   Dans l'overlay en jeu : pas de scène (le jeu est derrière), seulement les ondes de clic et la lumière des cartes.
   ===================================================================== */
(function(){
'use strict';
var w = window, d = document, root = d.documentElement, S = null, live = false, raf = 0, calm = false;
try{ calm = w.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
var over = root.classList.contains('q-noski') || root.classList.contains('cu-ovengine');
function v(n){ return getComputedStyle(root).getPropertyValue(n).trim() || '#000'; }
function rng(s){ return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function mk(c, h){ var e = d.createElement('div'); e.className = c; e.setAttribute('aria-hidden', 'true'); if(h) e.innerHTML = h; return e; }

/* ---------- la scène ---------- */
var CAR = '<svg viewBox="0 0 120 34"><path class="t" d="M0 20h42" /><path class="b" d="M38 24l8-9 17-3 9-8h20l12 9 12 3 3 6-6 4H44z"/><path class="g" d="M66 11l7-5h16l7 5z"/><path class="u" d="M50 27h58"/><circle class="h" cx="117" cy="20" r="2.6"/></svg>';
var SIGNS = [['Noodles', 'b', 7.5, 30], ['PYRO BAR', 'a', 20, 22], ['24/7', 'b', 32.5, 18], ['Arcade', 'a', 66, 20], ['HOTEL', 'b', 78, 28], ['Quantum', 'a', 90, 34]];
function build(){
  var bars = '', i; for(i = 0; i < 8; i++) bars += '<b style="--k:' + i + '"></b>';
  S = mk('cu-syn', '<i class="sk"></i><i class="st"></i><i class="sh"></i><i class="sh b"></i><div class="p1"><div class="su"><i class="hl"></i><div class="di">' + bars + '</div></div></div>' +
    '<div class="p2"><canvas class="ct"></canvas>' + SIGNS.map(function(s, k){ return '<span class="sg ' + s[1] + '" style="left:' + s[2] + '%;bottom:' + s[3] + '%;--d:' + (k * 1.7) + 's">' + s[0] + '</span>'; }).join('') + '</div>' +
    '<div class="cr">' + [0, 1, 2, 3].map(function(k){ return '<i class="k' + k + '">' + CAR + '</i>'; }).join('') + '</div><div class="p3"><canvas class="mt"></canvas></div><i class="hz"></i><div class="fl"><i></i></div>');
  d.body.insertBefore(S, d.body.firstChild); draw();
}
function sized(c){ var r = c.getBoundingClientRect(), q = Math.min(1.5, w.devicePixelRatio || 1); c.width = Math.max(1, Math.round(c.offsetWidth * q)); c.height = Math.max(1, Math.round(c.offsetHeight * q)); var g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); return [g, c.offsetWidth, c.offsetHeight]; }
function draw(){
  if(!S) return; var A = v('--l-a'), B = v('--l-a2'), Y = v('--l-a3'), N1 = v('--l-b1'), N2 = v('--l-b2'), BG = v('--l-bg0');
  // la ville : trois rangs de tours, fenêtres allumées, antennes ; ouverte au milieu, pour le soleil
  var q = sized(S.querySelector('.ct')), g = q[0], W = q[1], H = q[2], R = rng(11);
  [[N1, .42, .5, 26, 60, 0], [N1, .62, .3, 34, 84, 1], [N2, .74, .12, 46, 120, 1]].forEach(function(L, n){
    for(var x = -20; x < W + 20;){
      var bw = L[3] + R() * (L[4] - L[3]), mid = Math.abs((x + bw / 2) / W - .5) * 2, k = Math.max(L[2] * .5, Math.pow(mid, 1.5)), bh = H * L[1] * (.35 + R() * .65) * (.28 + k * .95), y = H - bh, tp = R();
      g.fillStyle = L[0]; g.fillRect(x, y, bw, bh + 2);
      if(tp < .25){ g.beginPath(); g.moveTo(x, y); g.lineTo(x + bw * .5, y - bw * .35); g.lineTo(x + bw, y); g.fill(); } else if(tp < .5) g.fillRect(x + bw * .2, y - 12, bw * .6, 14);
      if(R() < .45) g.fillRect(x + bw * (.3 + R() * .4), y - 16 - R() * 34, 1.5, 52);
      if(n){ g.globalAlpha = .9; g.fillStyle = [A, B, Y][(R() * 3) | 0]; if(R() < .5) g.fillRect(x, y, bw, 1.5); if(R() < .4) g.fillRect(R() < .5 ? x : x + bw - 1.5, y, 1.5, bh);
        for(var yy = y + 9; yy < H; yy += 9) for(var xx = x + 6; xx < x + bw - 6; xx += 7) if(R() < (n > 1 ? .2 : .3)){ g.globalAlpha = .25 + R() * .6; g.fillStyle = R() < .5 ? Y : R() < .6 ? A : B; g.fillRect(xx, yy, 3, 4); } g.globalAlpha = 1; }
      x += bw + 1 + R() * 5;
    }
  });
  // les montagnes : un relief en triangles, plat au milieu
  q = sized(S.querySelector('.mt')); g = q[0]; W = q[1]; H = q[2]; R = rng(4); var rows = 7, cols = Math.round(W / 62) + 4, P = [], r, c;
  for(r = 0; r < rows; r++){ P[r] = []; for(c = 0; c <= cols; c++){ var f = r / (rows - 1), sp = 62 * (1 + f * .9), px = W / 2 + (c - cols / 2 + (r % 2 ? .5 : 0)) * sp, m = Math.min(1, Math.max(0, Math.abs(px / W - .5) * 2 - .3) / .55), hh = (Math.sin(c * 1.7 + r) * .3 + R() * .9 + .15) * Math.pow(m, 1.25) * Math.sin(Math.PI * (.22 + f * .72)); P[r][c] = [px, H * (.72 + f * .28) - Math.max(0, hh) * H * .72]; } }
  g.lineJoin = 'round';
  for(r = 0; r < rows - 1; r++) for(c = 0; c < cols; c++) (r % 2 ? [[P[r][c], P[r][c + 1], P[r + 1][c + 1]], [P[r][c], P[r + 1][c], P[r + 1][c + 1]]] : [[P[r][c], P[r][c + 1], P[r + 1][c]], [P[r][c + 1], P[r + 1][c], P[r + 1][c + 1]]]).forEach(function(t){
    if(t.some(function(p){ return !p; })) return; g.beginPath(); g.moveTo(t[0][0], t[0][1]); g.lineTo(t[1][0], t[1][1]); g.lineTo(t[2][0], t[2][1]); g.closePath(); g.fillStyle = BG; g.fill();
    var flat = Math.max(t[0][1], t[1][1], t[2][1]) - Math.min(t[0][1], t[1][1], t[2][1]) < H * .055; if(flat) return;
    var lg = g.createLinearGradient(0, H * .15, 0, H); lg.addColorStop(0, B); lg.addColorStop(1, A); g.strokeStyle = lg; g.globalAlpha = .2; g.lineWidth = 4; g.stroke(); g.globalAlpha = .85; g.lineWidth = 1.1; g.stroke(); g.globalAlpha = 1;
  });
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
// un clic : une onde et des éclats
function tap(e){
  if(!live || calm || e.button || !e.target.closest || e.target.closest('canvas.cu-holo, .cu-rt-map, .cu-game, .cu-arc')) return;
  var hit = e.target.closest('button, a, [role="button"], label, .navi'), b = mk('cu-npop' + (hit ? '' : ' is-low')), i; b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px';
  b.innerHTML = '<i></i><i></i>' + (hit ? '<b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b>' : ''); [].forEach.call(b.querySelectorAll('b'), function(s, k){ s.style.setProperty('--a', (k * 45 + Math.random() * 30) + 'deg'); s.style.setProperty('--l', (34 + Math.random() * 40) + 'px'); });
  d.body.appendChild(b); setTimeout(function(){ b.remove(); }, 720);
}

/* ---------- changement de page : saut quantique ---------- */
var boost = 0;
function floor(rate){ if(!S) return; var i = S.querySelector('.fl i'), a = i && i.getAnimations ? i.getAnimations()[0] : null; if(a) try{ a.updatePlaybackRate(rate); }catch(e){} }
function warp(){
  if(!live || calm || d.hidden) return; clearInterval(boost);
  var k = 0, h = '<u></u>'; floor(9); boost = setInterval(function(){ k++; floor(Math.max(1, 9 - k * .8)); if(k > 10) clearInterval(boost); }, 70);
  for(var i = 0; i < 30; i++) h += '<i style="--a:' + (i * 12 + Math.random() * 9).toFixed(1) + 'deg;--d:' + (Math.random() * 130 | 0) + 'ms;--s:' + (.5 + Math.random()).toFixed(2) + '"' + (i % 3 ? '' : ' class="b"') + '></i>';
  var e = mk('cu-warp', h); d.body.appendChild(e); setTimeout(function(){ e.remove(); }, 900);
}

/* ---------- marche / arrêt ---------- */
var rz = 0;
function start(){ if(live) return; live = true; if(!over){ build(); if(!calm){ S.classList.add('is-in'); setTimeout(function(){ if(S) S.classList.remove('is-in'); }, 2600); } } }
function stop(){ live = false; clearInterval(boost); if(hov) hov.classList.remove('n-lit'); hov = null; if(S){ S.remove(); S = null; } }
var pal = '';
function sync(){ var g = w.CULook ? w.CULook.get() : {}; if(g.look !== 'neon'){ stop(); return; } start(); if(pal !== g.pal){ pal = g.pal; draw(); } }
if(fine) d.addEventListener('pointermove', move, { passive:true });
d.addEventListener('pointerdown', tap, { passive:true });
w.addEventListener('resize', function(){ clearTimeout(rz); rz = setTimeout(draw, 180); });
d.addEventListener('visibilitychange', function(){ if(S) S.classList.toggle('is-off', d.hidden); });
w.addEventListener('cu-look', sync);
w.CUNeon = { warp:warp };
if(d.body) sync(); else d.addEventListener('DOMContentLoaded', sync);
})();
