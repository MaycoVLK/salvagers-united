/* =====================================================================
   COURIERS UNITED · CUNeon, la scène vivante du style Néon (chargée par cu-look.js, seulement avec ce style)
   Derrière le site : une mégalopole industrielle vue d'en haut. Arcologies dans la brume, tours et enseignes, trafic aérien, hologramme géant, projecteurs, pluie.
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
function rng(s){ return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function mk(c, h){ var e = d.createElement('div'); e.className = c; e.setAttribute('aria-hidden', 'true'); if(h) e.innerHTML = h; return e; }

/* ---------- couleurs ---------- */
function hx(s){ s = s.replace('#', ''); if(s.length === 3) s = s.replace(/./g, '$&$&'); return [0, 2, 4].map(function(i){ return parseInt(s.substr(i, 2), 16) || 0; }); }
function mix(a, b, k){ return [0, 1, 2].map(function(i){ return Math.round(a[i] + (b[i] - a[i]) * k); }); }
function css(c, a){ return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }
function tones(){ return { A:hx(v('--l-a')), B:hx(v('--l-a2')), Y:hx(v('--l-a3')), V:hx(v('--l-a4')), D:hx(v('--l-bg0')), M:hx(v('--l-a4')), G:hx(v('--l-glow')) }; }

/* ---------- la ville : une mégalopole vue d'en haut, du lointain au premier plan ---------- */
var WORDS = ['CARGO', '24/7', 'MERIDIAN', 'ORBIT', 'KESSO', 'HAB 07', 'DOCK 12'];
var INK = [3, 4, 9];
function smog(T){ return mix(mix(T.D, [33, 39, 52], .72), T.G, .13); }   // la brume : grise, à peine teintée par la palette
function off(W, H){ var c = d.createElement('canvas'); c.width = Math.max(1, W | 0); c.height = Math.max(1, H | 0); return c; }
function glow(g, X, Y, r, c, a, sy){ g.save(); g.globalCompositeOperation = 'lighter'; g.translate(X, Y); g.scale(1, sy || 1); var q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, css(c, a)); q.addColorStop(.4, css(c, a * .34)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }
function sky(g, W, H, T){
  var q = g.createLinearGradient(0, 0, 0, H), s = smog(T); q.addColorStop(0, css(INK)); q.addColorStop(.3, css(mix(INK, s, .4))); q.addColorStop(.62, css(mix(s, T.G, .07))); q.addColorStop(1, css(s)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  glow(g, W * .53, H * .62, W * .46, mix(T.G, [130, 122, 140], .4), .58, .52); glow(g, W * .53, H * .64, W * .22, mix(T.Y, T.A, .3), .52, .6);
}
// une tour : deux faces presque noires, des fenêtres minuscules (c'est ce qui donne l'échelle), un toit chargé ; f = 0 au loin, 1 tout près
function tower(g, x, y, w, H, f, T, R, o){
  o = o || {}; var s0 = smog(T), fr = mix(mix(INK, T.D, .4), s0, (1 - f) * .72), sd = mix(INK, s0, (1 - f) * .56), u = o.u || (.55 + f * .55), h = H - y, i, j, kind = R(), s = .5 + R() * .3, left = x + w / 2 > (o.cx || 0), tp = o.tp || 0, warm = mix(T.Y, [255, 214, 170], .6), cold = [190, 214, 235];
  function edge(px, yy){ return px + (x + w / 2 - px) * 2 * tp / w * (1 - Math.min(1, (yy - y) / Math.min(h, 640))); }
  function face(x0, x1, c, lit){
    var q = g.createLinearGradient(0, y, 0, H); q.addColorStop(0, css(c)); q.addColorStop(1, css(mix(c, s0, .5 * (1.1 - f)))); g.fillStyle = q; g.beginPath(); g.moveTo(edge(x0, y), y); g.lineTo(edge(x1, y), y); if(tp){ g.lineTo(x1, Math.min(H, y + 640)); g.lineTo(x1, H); g.lineTo(x0, H); g.lineTo(x0, Math.min(H, y + 640)); } else { g.lineTo(x1, H); g.lineTo(x0, H); } g.closePath(); g.fill(); g.save(); g.clip();
    var st = (4.6 + R() * 2.4) * u, m = R(), den = o.den || (.08 + R() * R() * .62), C = R() < .74 ? warm : cold, al = (lit ? .85 : .42) * (.56 + f * .42), yy, xx, dead = R() * 9;
    g.fillStyle = 'rgba(0,0,0,' + (.16 + f * .2) + ')'; for(i = y + st * 7; i < H; i += st * (7 + (R() * 5 | 0))) g.fillRect(x0, i, x1 - x0, 1.6 * u); for(j = x0 + 9 * u; j < x1; j += (16 + R() * 22) * u) g.fillRect(j, y, 1.3 * u, h);
    for(yy = y + st * 2; yy < H; yy += st){ var on = Math.sin(yy * .017 + dead) * .6 + .62; if(on < .12) continue; if(m < .3){ if(R() < den * .9) for(xx = x0 + 3 * u; xx < x1 - 3 * u;){ var L = (3 + R() * 22) * u; if(R() < .6){ g.fillStyle = css(C, al * (.25 + R() * .6)); g.fillRect(xx, yy, Math.min(L, x1 - 3 * u - xx), 1.2 * u); } xx += L + 2 * u; } } else for(xx = x0 + 3 * u; xx < x1 - 3 * u; xx += 3.4 * u) if(R() < den * on){ g.fillStyle = css(R() < .93 ? C : cold, al * (.25 + R() * .75)); g.fillRect(xx, yy, 1.5 * u, 1.7 * u); } }
    g.restore();
  }
  // toit : édicules, antennes, gyrophares rouges
  if(!tp) for(i = 0; i < 7; i++) if(R() < .7){ var bw = (4 + R() * w / u * .22) * u, bx = x + R() * Math.max(0, w - bw), bh = (3 + R() * 13) * u; g.fillStyle = css(R() < .5 ? sd : fr); g.fillRect(bx, y - bh, bw, bh + 1); }
  for(i = 0; i < 5; i++) if(R() < .42){ var ax = x + w * (.15 + R() * .7), ah = (14 + R() * 60) * u; g.fillStyle = css(mix(sd, fr, .5)); g.fillRect(ax, y - ah, 1.1 * u, ah); g.fillRect(ax - 3 * u, y - ah * .62, 7 * u, .9 * u); if(R() < .3){ g.fillStyle = '#ff4436'; g.fillRect(ax - .6 * u, y - ah - u, 2.2 * u, 2.2 * u); glow(g, ax, y - ah, 16 * u, [255, 50, 40], .3); } }
  var cut = x + w * (left ? 1 - s : s); face(x, cut, left ? fr : sd, left); face(cut, x + w, left ? sd : fr, !left);
  g.fillStyle = css(mix(fr, T.Y, .4), .1 + f * .22); if(!tp) g.fillRect(x, y, w, 1.1 * u);
  if(o.sign !== 0 && f > .35 && w > 40 * u && R() < .26) sign(g, x + w * (.1 + R() * .4), y + (20 + R() * 70) * u, u, T, R);
}
function sign(g, x, y, u, T, R){
  var N = R() < .56 ? T.A : T.B, tx = WORDS[R() * WORDS.length | 0], fs = 9 * u, hh = tx.length * fs * 1.06 + 8 * u, ww = fs * 1.6, i; glow(g, x + ww / 2, y + hh / 2, hh * 1.35, N, .22); g.save(); g.fillStyle = css(mix(INK, N, .1), .96); g.fillRect(x, y, ww, hh); g.shadowColor = css(N); g.shadowBlur = 9 * u; g.fillStyle = css(mix(N, [255, 255, 255], .5)); g.font = '700 ' + fs + 'px "LK Raj", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for(i = 0; i < tx.length; i++) if(R() < .94) g.fillText(tx[i], x + ww / 2, y + 4 * u + fs * (i * 1.06 + .55)); g.restore();
}
function haze(g, W, H, y0, T, a, c){ var q = g.createLinearGradient(0, y0, 0, H); c = c || smog(T); q.addColorStop(0, css(c, 0)); q.addColorStop(.55, css(c, a)); q.addColorStop(1, css(c, a * .7)); g.fillStyle = q; g.fillRect(0, y0, W, H - y0); }
// fumée : des volutes molles poussées par le vent
function smoke(g, x, y, r, n, c, R, a){ for(var i = 0; i < n; i++){ var k = i / n, rr = r * (.4 + k * 2.6), X = x + r * k * k * 9 + (R() - .5) * rr * .7, Y = y - r * k * 5.4 + (R() - .5) * rr * .5, q = g.createRadialGradient(X, Y, 0, X, Y, rr); q.addColorStop(0, css(c, a * (1 - k))); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(X - rr, Y - rr, 2 * rr, 2 * rr); } }
// cheminée d'usine, sa torchère et sa fumée
function stack(g, x, y, w, H, f, T, R, fire){ var c = mix(INK, smog(T), (1 - f) * .6), q = g.createLinearGradient(x, 0, x + w, 0), i; smoke(g, x + w / 2, y, w * 1.3, 16, fire ? mix(smog(T), T.Y, .22) : mix(smog(T), [150, 150, 165], .12), R, .3); q.addColorStop(0, css(INK)); q.addColorStop(.62, css(c)); q.addColorStop(.8, css(mix(c, T.Y, fire ? .24 : .08))); q.addColorStop(1, css(INK)); g.fillStyle = q; g.beginPath(); g.moveTo(x + w * .12, y); g.lineTo(x + w * .88, y); g.lineTo(x + w * 1.1, H); g.lineTo(x - w * .1, H); g.fill(); for(i = 0; i < 3; i++){ g.fillStyle = css(mix(INK, [160, 40, 34], .55)); g.fillRect(x + w * .1, y + w * (.5 + i * 1.3), w * .8, w * .34); } if(fire){ glow(g, x + w / 2, y - w * .5, w * 6, mix(T.Y, [255, 130, 40], .6), .26); glow(g, x + w / 2, y - w * .5, w * .62, [255, 214, 150], .9, 2); } }
function rank(g, W, H, f, top, amp, wmin, wmax, T, R, dip, o){ for(var x = -wmax * .5; x < W;){ var w = wmin + R() * R() * (wmax - wmin), m = Math.min(1, Math.abs((x + w / 2) / W - .53) * 2), y = H * (top + dip * (1 - m) * (1 - m) - R() * R() * amp + R() * amp * .3); tower(g, x, y, w, H, f, T, R, Object.assign({ cx:W * .53 }, o)); x += w * (.8 + R() * .26); } }
// lumière qui bave et grain de pellicule : ce qui sépare une photo d'un dessin
function finish(g, W, H, a, noise){
  var s = off(W / 4, H / 4), q = s.getContext('2d'); q.drawImage(g.canvas, 0, 0, s.width, s.height); var b = off(s.width, s.height), z = b.getContext('2d'); z.filter = 'brightness(.8) contrast(2.4) blur(4px)'; z.drawImage(s, 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(b, 0, 0, g.canvas.width, g.canvas.height); g.restore();
  if(!noise) return; var n = off(160, 160), t = n.getContext('2d'), D = t.createImageData(160, 160), i, v0; for(i = 0; i < D.data.length; i += 4){ v0 = Math.random() * 255; D.data[i] = D.data[i + 1] = D.data[i + 2] = v0; D.data[i + 3] = 8; } t.putImageData(D, 0, 0); g.save(); g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, W, H); g.restore();
}
function city(g, W, H, T, part, z){
  var R = rng(part * 53 + 11), k = z || Math.max(.62, Math.min(1.25, W / 1440));
  if(part === 0){
    sky(g, W, H, T); rank(g, W, H, .02, .52, .12, 12 * k, 40 * k, T, R, .1); haze(g, W, H, H * .42, T, .5, mix(smog(T), T.G, .08));
    // les monolithes : si hauts que leur sommet se perd dans le noir
    tower(g, W * .7, -H * .1, 420 * k, H, .3, T, R, { u:.62 * k, den:.2, tp:30 * k, sign:0 }); tower(g, W * .055, H * .02, 300 * k, H, .26, T, R, { u:.6 * k, den:.13, tp:44 * k, cx:W, sign:0 }); haze(g, W, H, H * .3, T, .62);
    stack(g, W * .335, H * .33, 20 * k, H, .3, T, R, 1); stack(g, W * .37, H * .39, 15 * k, H, .3, T, R, 0); stack(g, W * .655, H * .4, 17 * k, H, .3, T, R, 0);
    rank(g, W, H, .24, .62, .16, 20 * k, 76 * k, T, R, .1); haze(g, W, H, H * .54, T, .55); finish(g, W, H, .55, 1);
  } else if(part === 1){ rank(g, W, H, .5, .74, .24, 40 * k, 130 * k, T, R, .14); haze(g, W, H, H * .72, T, .34); glow(g, W * .53, H * .96, W * .2, mix(T.Y, T.A, .4), .46, .7); rank(g, W, H, .74, .92, .22, 70 * k, 190 * k, T, R, .1); haze(g, W, H, H * .9, T, .2); finish(g, W, H, .42); }
  else {
    tower(g, W * .9, H * .3, 260 * k, H, .97, T, R, { u:1.15 * k, den:.1, cx:W * .5 }); tower(g, -W * .03, H * .42, 210 * k, H, .97, T, R, { u:1.15 * k, den:.12, cx:W * .5 }); tower(g, W * .79, H * .8, 190 * k, H, 1, T, R, { u:1.2 * k, den:.09 }); tower(g, W * .11, H * .84, 230 * k, H, 1, T, R, { u:1.2 * k, den:.1 });
    // passerelle et canalisations au premier plan
    var y = H * .63, i; g.fillStyle = css(INK); g.fillRect(W * .8, y, W * .2, 7 * k); g.fillRect(W * .8, y - 24 * k, W * .2, 2 * k); for(i = 0; i < 16; i++) g.fillRect(W * (.802 + i * .0135), y - 24 * k, 2 * k, 26 * k); g.fillStyle = css(mix(INK, T.Y, .5), .7); g.fillRect(W * .8, y, W * .2, 1.2 * k); glow(g, W * .83, y + 12 * k, 90 * k, T.Y, .4); finish(g, W, H, .4);
  }
}

/* ---------- la scène ---------- */
var VAN = '<svg viewBox="0 0 150 40"><path class="b" d="M6 22L16 12h52l8-6h34l22 12 10 3v6l-12 5H20L6 28z"/><path class="g" d="M112 9l16 8h-20l-4-8z"/><path class="w" d="M22 17h40M22 21h30"/><path class="u" d="M14 33h30M96 33h30"/><rect class="r" x="4" y="22" width="5" height="4"/><path class="h" d="M142 24l70-7v18z"/></svg>';
var CAR = '<svg viewBox="0 0 150 40"><path class="b" d="M10 26l8-10 30-3 16-8h30l24 11 22 5v7l-10 4H18z"/><path class="g" d="M68 8h25l17 8H54z"/><path class="u" d="M20 34h26M100 34h22"/><rect class="r" x="9" y="22" width="7" height="3"/><path class="h" d="M140 25l80-8v18z"/></svg>';
var LANES = [[24, -3.5, 1, 26], [30, 2.6, 0, 34], [49, -2.4, 1, 15], [55, 3, 0, 19], [76, -4, 1, 8]];
function lane(l, k){ return '<div class="ln' + (l[2] ? ' is-r' : '') + ' l' + k + '" style="top:' + l[0] + 'vh;--r:' + l[1] + 'deg;--s:' + l[3] + 's"><i></i></div>'; }
function build(){
  S = mk('cu-syn', '<div class="p1"><canvas></canvas><i class="fm"></i></div><i class="bm"></i>' + LANES.slice(0, 2).map(lane).join('') + '<div class="hg"><u></u></div>' +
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
// un clic : un viseur
function tap(e){
  if(!live || calm || e.button || !e.target.closest || e.target.closest('canvas.cu-holo, .cu-rt-map, .cu-game, .cu-arc')) return;
  var b = mk('cu-npop', '<i></i>'); b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px';
  d.body.appendChild(b); setTimeout(function(){ b.remove(); }, 460);
}

/* ---------- changement de page : la caméra glisse lentement vers un autre quartier (la page, elle, se fond : cu-looks.css) ---------- */
var VIEW = [0, .62, -.7, .3, -.34, .9, -.95, .48], at = 0;
function warp(){ if(!live || calm || d.hidden || !S) return; at = (at + 1) % VIEW.length; S.style.setProperty('--vx', VIEW[at]); }

/* ---------- marche / arrêt ---------- */
var rz = 0;
function start(){ if(live) return; live = true; root.style.removeProperty('--n-city'); if(over) inked(draw); else { build(); inked(draw); if(!calm){ S.classList.add('is-in'); setTimeout(function(){ if(S) S.classList.remove('is-in'); }, 2600); } } }
function stop(){ live = false; if(hov) hov.classList.remove('n-lit'); hov = null; if(S){ S.remove(); S = null; } root.style.removeProperty('--n-city'); }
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
