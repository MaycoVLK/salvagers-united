/* =====================================================================
   COURIERS UNITED · CUNeon, la scène vivante du style Néon (chargée par cu-look.js, seulement avec ce style)
   Derrière le site : une mégalopole industrielle vue d'en haut. Arcologies dans la brume, tours et enseignes, trafic aérien, hologramme géant, projecteurs, pluie.
   Tout ce qui bouge en continu n'utilise que transform et opacity (travail de la carte graphique) ; la ville est dessinée une seule fois par palette, en trois plans.
   warp() : changement de page, le signal saute par tranches et le trafic accélère · le pointeur éclaire et incline les cartes, chaque clic pose un viseur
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

/* ---------- couleurs ---------- */
function hx(s){ s = s.replace('#', ''); if(s.length === 3) s = s.replace(/./g, '$&$&'); return [0, 2, 4].map(function(i){ return parseInt(s.substr(i, 2), 16) || 0; }); }
function mix(a, b, k){ return [0, 1, 2].map(function(i){ return Math.round(a[i] + (b[i] - a[i]) * k); }); }
function css(c, a){ return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }
function tones(){ return { A:hx(v('--l-a')), B:hx(v('--l-a2')), Y:hx(v('--l-a3')), V:hx(v('--l-a4')), D:hx(v('--l-bg0')), M:hx(v('--l-bg1')), G:hx(v('--l-glow')) }; }

/* ---------- la ville : une mégalopole vue d'en haut, du lointain au premier plan ---------- */
var WORDS = ['CARGO', 'NOVA-9', '24/7', 'MERIDIAN', 'FRET', 'ORBIT', 'KESSO', 'HAB 07', 'VOLT', 'DOCK 12', 'SYN', 'RELAY'];
function sky(g, W, H, T){
  var q = g.createLinearGradient(0, 0, 0, H), K = [4, 3, 14]; q.addColorStop(0, css(mix(T.D, K, .55))); q.addColorStop(.2, css(mix(T.D, T.M, .3))); q.addColorStop(.38, css(mix(mix(T.D, T.M, .7), T.G, .22))); q.addColorStop(.58, css(mix(mix(T.M, T.G, .62), T.Y, .12))); q.addColorStop(1, css(mix(T.M, T.G, .5))); g.fillStyle = q; g.fillRect(0, 0, W, H);
  [[.78, .5, .5, T.Y, .4], [.3, .46, .5, T.A, .34], [1, .12, .5, T.B, .2]].forEach(function(b){ var r = b[2] * W, q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, css(b[3], b[4])); q.addColorStop(1, css(b[3], 0)); g.save(); g.translate(b[0] * W, b[1] * H); g.scale(1, .5); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); });
}
// une tour : deux faces, des étages, des fenêtres, un toit chargé ; f = 0 au loin, 1 tout près
function tower(g, x, y, w, H, f, T, R, o){
  o = o || {}; var K = [5, 4, 16], haze = mix(mix(T.M, T.D, .3), T.G, .3), fr = mix(mix(T.D, T.M, .2 + R() * .16), haze, (1 - f) * .86), sd = mix(mix(T.D, K, .62), haze, (1 - f) * .62), kind = o.k == null ? R() : o.k, s = .52 + R() * .26, left = R() < .5, u = .5 + f * .95, h = H - y, i, j;
  var tp = kind > .82 ? w * .17 : 0;   // tour évasée, à la façon des arcologies
  function face(x0, x1, c, lit){
    var q = g.createLinearGradient(0, y, 0, y + Math.min(h, 620)); q.addColorStop(0, css(c)); q.addColorStop(1, css(mix(c, mix(haze, T.G, .3), .62 - f * .34))); g.fillStyle = q;
    function X(px, yy){ var k = Math.min(1, (yy - y) / Math.min(h, 520)); return px + (x + w / 2 - px) * 2 * tp / w * (1 - k); }
    g.beginPath(); g.moveTo(X(x0, y), y); g.lineTo(X(x1, y), y); g.lineTo(X(x1, y + 520), Math.min(H, y + 520)); g.lineTo(x1, H); g.lineTo(x0, H); g.lineTo(X(x0, y + 520), Math.min(H, y + 520)); g.closePath(); g.fill(); g.save(); g.clip();
    // joints d'étage et nervures
    g.fillStyle = css(K, .3 * (.3 + f)); var st = (9 + (R() * 5 | 0)) * u; for(i = y + st * 2; i < H; i += st * 4) g.fillRect(x0, i, x1 - x0, 1.2 * u); if(R() < .5) for(j = x0 + 7 * u; j < x1; j += (14 + R() * 8) * u) g.fillRect(j, y, 1.2 * u, h);
    // fenêtres : par bandes, en grille ou en fente verticale
    var C = R() < .62 ? mix(T.Y, [255, 236, 205], .35) : R() < .55 ? mix(T.B, [255, 255, 255], .25) : mix(T.A, [255, 255, 255], .2), al = (lit ? .95 : .5) * (.5 + f * .5), m = R(), yy, xx, den = .2 + R() * .42;
    if(m < .42){ for(yy = y + st; yy < H; yy += st) if(R() < .62) for(xx = x0 + 3 * u; xx < x1 - 4 * u;){ var L = (3 + R() * 20) * u; if(R() < den + .12){ g.fillStyle = css(C, al * (.35 + R() * .65)); g.fillRect(xx, yy, Math.min(L, x1 - 3 * u - xx), 1.8 * u); } xx += L + 3 * u; } }
    else if(m < .9){ var cw = (4.2 + R() * 2.4) * u, blk = R() * 6; for(yy = y + st; yy < H; yy += st * .8) for(xx = x0 + 4 * u; xx < x1 - 4 * u; xx += cw) if(R() < den * (Math.sin(yy * .021 + blk) * .7 + .9)){ g.fillStyle = css(C, al * (.3 + R() * .7)); g.fillRect(xx, yy, 2 * u, 2.5 * u); } }
    else { g.fillStyle = css(C, al); g.fillRect((x0 + x1) / 2 - u, y + 12 * u, 2 * u, h); g.fillStyle = css(C, al * .22); g.fillRect((x0 + x1) / 2 - 5 * u, y + 12 * u, 10 * u, h); }
    g.restore();
  }
  // toit : édicules, réservoirs, antennes
  g.fillStyle = css(fr); if(kind < .3){ g.fillRect(x + w * .18, y - 16 * u, w * .5, 17 * u); g.fillRect(x + w * .3, y - 27 * u, w * .24, 12 * u); } else if(kind < .55){ g.beginPath(); g.moveTo(x, y + 1); g.lineTo(x, y - 7 * u); g.lineTo(x + w * .62, y - 20 * u); g.lineTo(x + w * .62, y + 1); g.fill(); } else if(tp) g.fillRect(x + w * .3, y - 11 * u, w * .4, 12 * u);
  for(i = 0; i < 4; i++) if(R() < .45){ var ax = x + w * (.2 + R() * .6), ah = (22 + R() * 56) * u; g.fillStyle = css(sd); g.fillRect(ax, y - ah, 1.3 * u, ah); g.fillRect(ax - 3 * u, y - ah * .6, 7 * u, u); if(R() < .4){ g.fillStyle = css([255, 60, 60], .95); g.shadowColor = '#ff3c3c'; g.shadowBlur = 8 * u; g.fillRect(ax - .5 * u, y - ah - u, 2.4 * u, 2.4 * u); g.shadowBlur = 0; } }
  if(!tp) for(i = 0; i < 5; i++) if(R() < .6){ var bw = (5 + R() * 13) * u, bx = x + R() * (w - bw), bh = (4 + R() * 9) * u; g.fillStyle = css(R() < .5 ? sd : fr); g.fillRect(bx, y - bh, bw, bh + 1); }
  var cut = x + w * (left ? s : 1 - s); face(x, cut, left ? fr : sd, left); face(cut, x + w, left ? sd : fr, !left);
  // arête éclairée et acrotère
  g.fillStyle = css(mix(fr, T.Y, .5), .25 + f * .35); if(!tp) g.fillRect(x, y, w, 1.4 * u); if(!tp && R() < .34){ var N = R() < .5 ? T.A : T.B; g.fillStyle = css(N, .95); g.shadowColor = css(N); g.shadowBlur = 12 * u; g.fillRect(R() < .5 ? x : x + w - 2 * u, y, 2 * u, Math.min(h, (120 + R() * 260) * u)); g.shadowBlur = 0; }
  if(f > .25 && w > 34 * u && R() < .42) sign(g, x + w * (.12 + R() * .3), y + (24 + R() * 60) * u, Math.min(w * .5, 74 * u), u, T, R);
}
// une enseigne : bandeau vertical ou écran, avec sa lumière
function sign(g, x, y, w, u, T, R){
  var N = [T.A, T.B, T.Y][R() * 3 | 0], tx = WORDS[R() * WORDS.length | 0]; g.save(); g.shadowColor = css(N, .9); g.shadowBlur = 20 * u;
  if(R() < .55){ var fs = 11 * u, hh = tx.length * fs * 1.02 + 10 * u, ww = fs * 1.5, full = R() < .45; g.fillStyle = full ? css(N, .92) : css(mix(T.D, N, .16), .95); g.fillRect(x, y, ww, hh); g.shadowBlur = full ? 0 : 6 * u; g.strokeStyle = css(N); g.lineWidth = u; g.strokeRect(x, y, ww, hh); g.fillStyle = full ? css(T.D) : css(mix(N, [255, 255, 255], .35)); g.font = '700 ' + fs + 'px "LK Raj", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for(var i = 0; i < tx.length; i++) g.fillText(tx[i], x + ww / 2, y + 5 * u + fs * (i * 1.02 + .55)); }
  else { var h = w * (.42 + R() * .5); g.fillStyle = css(mix(T.D, N, .3), .96); g.fillRect(x, y, w, h); g.shadowBlur = 0; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); var q = g.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, css(N, .85)); q.addColorStop(1, css(mix(N, T.V, .7), .5)); g.fillStyle = q; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * (.3 + R() * .5), y); g.lineTo(x + w * (R() * .4), y + h); g.lineTo(x, y + h); g.fill(); g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '700 ' + Math.min(h * .42, w / tx.length * 1.7) + 'px "LK Raj", sans-serif'; g.textBaseline = 'middle'; g.fillText(tx, x + w * .1, y + h * .46); g.fillRect(x + w * .1, y + h * .76, w * .34, 1.6 * u); g.fillStyle = 'rgba(0,0,0,.2)'; for(var k = y; k < y + h; k += 3 * u) g.fillRect(x, k, w, u); g.restore(); g.strokeStyle = css(N); g.lineWidth = u; g.strokeRect(x, y, w, h); }
  g.restore();
}
function haze(g, W, H, y0, T, a){ var q = g.createLinearGradient(0, y0, 0, H), c = mix(mix(T.M, T.D, .25), T.G, .42); q.addColorStop(0, css(c, 0)); q.addColorStop(.5, css(mix(c, T.Y, .12), a)); q.addColorStop(1, css(c, a * .8)); g.fillStyle = q; g.fillRect(0, y0, W, H - y0); }
// la lumière des rues, qui monte entre les tours
function street(g, W, H, y, T, R, n, a){ g.save(); g.globalCompositeOperation = 'lighter'; for(var i = 0; i < n; i++){ var r = W * (.05 + R() * .12), X = R() * W, Y = H * (y + R() * .14), c = [T.A, T.B, T.Y, T.Y, T.V][R() * 5 | 0], q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, css(c, a)); q.addColorStop(1, css(c, 0)); g.save(); g.translate(X, Y); g.scale(1, 1.3); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); } g.restore(); }
// rang de tours : top = hauteur moyenne des toits (part de l'écran), dip = creux au milieu, pour laisser voir le ciel
function rank(g, W, H, f, top, amp, wmin, wmax, T, R, dip){ for(var x = -wmax * .5; x < W;){ var w = wmin + R() * (wmax - wmin), m = Math.abs((x + w / 2) / W - .56) * 2, y = H * (top + (dip || 0) * Math.max(0, 1 - m * 1.35) - (R() * R()) * amp + R() * amp * .3); tower(g, x, y, w, H, f, T, R); x += w * (.82 + R() * .3); } }
function city(g, W, H, T, part, z){
  var R = rng(part * 37 + 5), k = z || Math.max(.62, Math.min(1.15, W / 1500));
  if(part === 0){ sky(g, W, H, T); rank(g, W, H, 0, .46, .2, 22 * k, 60 * k, T, R, .02); haze(g, W, H, H * .3, T, .5);
    // les arcologies : trois masses qui dépassent tout le reste
    [[.17, .1, 250, .9], [.69, .04, 330, .95], [.95, .16, 220, .4]].forEach(function(m){ tower(g, W * m[0] - m[2] * k / 2, H * m[1], m[2] * k, H, .2, T, R, { k:m[3] }); }); haze(g, W, H, H * .3, T, .42); street(g, W, H, .5, T, R, 6, .22); rank(g, W, H, .3, .55, .22, 30 * k, 84 * k, T, R, .04); haze(g, W, H, H * .5, T, .4); street(g, W, H, .62, T, R, 7, .24); }
  else if(part === 1){ rank(g, W, H, .52, .68, .2, 50 * k, 124 * k, T, R, .06); haze(g, W, H, H * .66, T, .3); street(g, W, H, .78, T, R, 7, .26); rank(g, W, H, .74, .85, .2, 80 * k, 180 * k, T, R, .06); haze(g, W, H, H * .86, T, .24); street(g, W, H, .96, T, R, 6, .26); }
  else { [[-.03, .5, 190, .1], [.93, .4, 210, .4], [.84, .74, 170, .7], [.1, .78, 200, .2]].forEach(function(m){ tower(g, W * m[0], H * m[1], m[2] * k, H, 1, T, R, { k:m[3] }); });
    // câbles tendus entre les toits, avec leurs lampes
    g.lineWidth = 1.6; [[.02, .5, .97, .42, .13], [.05, .52, .95, .47, .2]].forEach(function(c, n){ g.strokeStyle = css(mix(T.D, [5, 4, 16], .5), .9); g.beginPath(); g.moveTo(W * c[0], H * c[1]); g.quadraticCurveTo(W * .5, H * (c[1] + c[4] * 2), W * c[2], H * c[3]); g.stroke(); for(var i = 1; i < 16; i++) if(!n){ var t = i / 16, u = 1 - t, X = u * u * W * c[0] + 2 * u * t * W * .5 + t * t * W * c[2], Y = u * u * H * c[1] + 2 * u * t * H * (c[1] + c[4] * 2) + t * t * H * c[3]; g.fillStyle = css(T.Y); g.shadowColor = css(T.Y); g.shadowBlur = 10; g.fillRect(X - 1.5, Y, 3, 4); g.shadowBlur = 0; } }); }
}

/* ---------- la scène ---------- */
var VAN = '<svg viewBox="0 0 150 40"><path class="b" d="M6 22L16 12h52l8-6h34l22 12 10 3v6l-12 5H20L6 28z"/><path class="g" d="M112 9l16 8h-20l-4-8z"/><path class="w" d="M22 17h40M22 21h30"/><path class="u" d="M14 33h30M96 33h30"/><rect class="r" x="4" y="22" width="5" height="4"/><path class="h" d="M142 24l70-7v18z"/></svg>';
var CAR = '<svg viewBox="0 0 150 40"><path class="b" d="M10 26l8-10 30-3 16-8h30l24 11 22 5v7l-10 4H18z"/><path class="g" d="M68 8h25l17 8H54z"/><path class="u" d="M20 34h26M100 34h22"/><rect class="r" x="9" y="22" width="7" height="3"/><path class="h" d="M140 25l80-8v18z"/></svg>';
var LANES = [[24, -3.5, 1, 26], [30, 2.6, 0, 34], [49, -2.4, 1, 15], [55, 3, 0, 19], [76, -4, 1, 8]];
function lane(l, k){ return '<div class="ln' + (l[2] ? ' is-r' : '') + ' l' + k + '" style="top:' + l[0] + 'vh;--r:' + l[1] + 'deg;--s:' + l[3] + 's"><i></i></div>'; }
function build(){
  S = mk('cu-syn', '<div class="p1"><canvas></canvas></div><i class="bm"></i>' + LANES.slice(0, 2).map(lane).join('') + '<div class="hg"><u></u></div>' +
    '<div class="cr">' + [0, 1].map(function(k){ return '<i class="k' + k + '">' + (k ? CAR : VAN) + '</i>'; }).join('') + '</div><div class="p2"><canvas></canvas></div>' + LANES.slice(2, 4).map(function(l, k){ return lane(l, k + 2); }).join('') +
    '<div class="cr">' + [2, 3].map(function(k){ return '<i class="k' + k + '">' + (k % 2 ? VAN : CAR) + '</i>'; }).join('') + '</div><div class="p3"><canvas></canvas></div>' + LANES.slice(4).map(function(l, k){ return lane(l, k + 4); }).join('') + '<i class="rn"></i><i class="vg"></i>');
  d.body.insertBefore(S, d.body.firstChild); draw();
}
function sized(c){ var q = Math.min(1.5, w.devicePixelRatio || 1); c.width = Math.max(1, Math.round(c.offsetWidth * q)); c.height = Math.max(1, Math.round(c.offsetHeight * q)); var g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); return [g, c.offsetWidth, c.offsetHeight]; }
// vignette de la ville pour les encarts (mission, cartes sans photo, overlay) : une image par palette, dans --n-city
function card(T){ var c = d.createElement('canvas'); c.width = 900; c.height = 420; var g = c.getContext('2d'); city(g, 900, 560, T, 0, .8); g.translate(0, 60); city(g, 900, 420, T, 1, .62); try{ root.style.setProperty('--n-city', 'url(' + c.toDataURL('image/webp', .8) + ')'); }catch(e){} }
function draw(){
  if(!live) return; var T = tones(); card(T); if(!S) return;
  [].forEach.call(S.querySelectorAll('canvas:not(.cu-holo)'), function(c, i){ var q = sized(c); city(q[0], q[1], q[2], T, i); });
}
function inked(f){ var F = d.fonts; if(!F || !F.load) return f(); var ok = 0, go = function(){ if(!ok){ ok = 1; f(); } }; F.load('700 20px "LK Raj"').then(go, go); setTimeout(go, 900); }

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
// un clic : un viseur et des éclats
function tap(e){
  if(!live || calm || e.button || !e.target.closest || e.target.closest('canvas.cu-holo, .cu-rt-map, .cu-game, .cu-arc')) return;
  var hit = e.target.closest('button, a, [role="button"], label, .navi'), b = mk('cu-npop' + (hit ? '' : ' is-low')), i; b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px';
  b.innerHTML = '<i></i><i></i>' + (hit ? '<b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b>' : ''); [].forEach.call(b.querySelectorAll('b'), function(s, k){ s.style.setProperty('--a', (k * 90 + (k > 3 ? 45 : 0)) + 'deg'); s.style.setProperty('--l', (34 + Math.random() * 40) + 'px'); });
  d.body.appendChild(b); setTimeout(function(){ b.remove(); }, 720);
}

/* ---------- changement de page : le signal saute ---------- */
var boost = 0;
function rush(rate){ if(S) [].forEach.call(S.querySelectorAll('.ln i'), function(i){ var a = i.getAnimations ? i.getAnimations()[0] : null; if(a) try{ a.updatePlaybackRate(rate); }catch(e){} }); }
function warp(){
  if(!live || calm || d.hidden) return; clearTimeout(boost); rush(6); boost = setTimeout(function(){ rush(1); }, 520);
  var h = '<u></u>', y = 0, i, z; for(i = 0; y < 100 && i < 14; i++){ z = 3 + Math.random() * 12; h += '<i style="top:' + y.toFixed(1) + '%;height:' + (Math.min(z, 100 - y) + .3).toFixed(1) + '%;--x:' + ((Math.random() - .5) * 60 | 0) + 'vw;--d:' + (Math.random() * 110 | 0) + 'ms"' + (i % 3 ? '' : ' class="b"') + '></i>'; y += z; }
  if(S){ var g = S.querySelector('.hg'); g.classList.remove('is-gl'); void g.offsetWidth; g.classList.add('is-gl'); }
  var e = mk('cu-warp', h); d.body.appendChild(e); setTimeout(function(){ e.remove(); }, 760);
}

/* ---------- marche / arrêt ---------- */
var rz = 0;
function start(){ if(live) return; live = true; root.style.removeProperty('--n-city'); if(over) inked(draw); else { build(); inked(draw); if(!calm){ S.classList.add('is-in'); setTimeout(function(){ if(S) S.classList.remove('is-in'); }, 2600); } } }
function stop(){ live = false; clearTimeout(boost); if(hov) hov.classList.remove('n-lit'); hov = null; if(S){ S.remove(); S = null; } root.style.removeProperty('--n-city'); }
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
