/* =====================================================================
   COURIERS UNITED · CUCity, le peintre de la ville du style Néon
   Tourne dans un fil à part (Worker, lancé par cu-neon.js) : dessiner des milliers de fenêtres ne bloque jamais la page.
   Sans OffscreenCanvas (vieux navigateur), le même fichier est chargé dans la page et peint sur place : CUCity.paint(canvas, demande).
   demande = { part:0|1|2|'card', W, H, q (densité), T (couleurs) }
   ===================================================================== */
(function(g0){
'use strict';
function rng(s){ return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
/* ---------- couleurs ---------- */
function hx(s){ s = s.replace('#', ''); if(s.length === 3) s = s.replace(/./g, '$&$&'); return [0, 2, 4].map(function(i){ return parseInt(s.substr(i, 2), 16) || 0; }); }
function mix(a, b, k){ return [0, 1, 2].map(function(i){ return Math.round(a[i] + (b[i] - a[i]) * k); }); }
function css(c, a){ return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }
/* ---------- la ville : une mégalopole vue d'en haut, du lointain au premier plan ---------- */
var WORDS = ['CARGO', '24/7', 'MERIDIAN', 'ORBIT', 'KESSO', 'HAB 07', 'DOCK 12'];
var INK = [3, 4, 9];
function smog(T){ return mix(mix(T.D, [33, 39, 52], .72), T.G, .13); }   // la brume : grise, à peine teintée par la palette
function off(W, H){ W = Math.max(1, W | 0); H = Math.max(1, H | 0); if(g0.OffscreenCanvas) return new OffscreenCanvas(W, H); var c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
function glow(g, X, Y, r, c, a, sy){ g.save(); g.globalCompositeOperation = 'lighter'; g.translate(X, Y); g.scale(1, sy || 1); var q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, css(c, a)); q.addColorStop(.4, css(c, a * .34)); q.addColorStop(1, css(c, 0)); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }
function sky(g, W, H, T){
  var q = g.createLinearGradient(0, 0, 0, H), s = smog(T); q.addColorStop(0, css(INK)); q.addColorStop(.3, css(mix(INK, s, .4))); q.addColorStop(.62, css(mix(s, T.G, .07))); q.addColorStop(1, css(s)); g.fillStyle = q; g.fillRect(0, 0, W, H);
  glow(g, W * .53, H * .62, W * .46, mix(T.G, [130, 122, 140], .4), .42, .52); glow(g, W * .53, H * .64, W * .22, mix(T.Y, T.A, .3), .36, .6);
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
    stack(g, W * .605, H * .34, 15 * k, H, .24, T, R, 1); stack(g, W * .632, H * .39, 12 * k, H, .24, T, R, 0); stack(g, W * .3, H * .46, 12 * k, H, .2, T, R, 0);
    rank(g, W, H, .24, .62, .16, 20 * k, 76 * k, T, R, .1); haze(g, W, H, H * .54, T, .55); finish(g, W, H, .55, 1);
  } else if(part === 1){ rank(g, W, H, .5, .74, .24, 40 * k, 130 * k, T, R, .14); haze(g, W, H, H * .72, T, .34); glow(g, W * .53, H * .96, W * .2, mix(T.Y, T.A, .4), .28, .7); rank(g, W, H, .74, .92, .22, 70 * k, 190 * k, T, R, .1); haze(g, W, H, H * .9, T, .2); finish(g, W, H, .42); }
  else {
    tower(g, W * .9, H * .3, 260 * k, H, .97, T, R, { u:1.15 * k, den:.1, cx:W * .5 }); tower(g, -W * .03, H * .42, 210 * k, H, .97, T, R, { u:1.15 * k, den:.12, cx:W * .5 }); tower(g, W * .79, H * .8, 190 * k, H, 1, T, R, { u:1.2 * k, den:.09 }); tower(g, W * .11, H * .84, 230 * k, H, 1, T, R, { u:1.2 * k, den:.1 });
    // passerelle et canalisations au premier plan
    var y = H * .63, i; g.fillStyle = css(INK); g.fillRect(W * .8, y, W * .2, 7 * k); g.fillRect(W * .8, y - 24 * k, W * .2, 2 * k); for(i = 0; i < 16; i++) g.fillRect(W * (.802 + i * .0135), y - 24 * k, 2 * k, 26 * k); g.fillStyle = css(mix(INK, T.Y, .5), .7); g.fillRect(W * .8, y, W * .2, 1.2 * k); glow(g, W * .83, y + 12 * k, 90 * k, T.Y, .4); finish(g, W, H, .4);
  }
}

function paint(c, o){
  var g;
  if(o.part === 'card'){ c.width = 900; c.height = 420; g = c.getContext('2d'); city(g, 900, 560, o.T, 0, .8); g.translate(0, 60); city(g, 900, 420, o.T, 1, .62); return; }   // vignette pour les encarts et l'overlay
  c.width = Math.max(1, Math.round(o.W * o.q)); c.height = Math.max(1, Math.round(o.H * o.q)); g = c.getContext('2d'); g.setTransform(o.q, 0, 0, o.q, 0, 0); city(g, o.W, o.H, o.T, o.part);
}
if(typeof document === 'undefined'){
  var font = null;   // la police des enseignes
  try{ font = new FontFace('LK Raj', 'url(/fonts/rajdhani-latin-700-normal.woff2)', { weight:'700' }); g0.fonts.add(font); font = font.load().catch(function(){}); }catch(e){ font = null; }
  g0.onmessage = function(e){
    Promise.resolve(font).then(function(){
      e.data.list.forEach(function(o){
        var c = new OffscreenCanvas(1, 1); paint(c, o);
        if(o.part === 'card') c.convertToBlob({ type:'image/webp', quality:.82 }).then(function(b){ g0.postMessage({ n:e.data.n, part:o.part, blob:b }); });
        else { var m = c.transferToImageBitmap(); g0.postMessage({ n:e.data.n, part:o.part, bmp:m }, [m]); }
      });
    });
  };
} else g0.CUCity = { paint:paint };
})(typeof self !== 'undefined' ? self : window);
