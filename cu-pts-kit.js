/* =====================================================================
   COURIERS UNITED · Briques « nuage de points » à poser dans une page (30/12/2026)
   cu-points.js anime les grandes scènes ; ici, les petites : icônes, pages vides, attente, compagnon de parcours.
     <cu-pt k="crate"></cu-pt>            un objet : crate rock ingot route job tag plan find coins medal bubble wing ship station city outpost, scan (radar), ou astre:Hurston
     <cu-pt><svg …></svg></cu-pt>         n'importe quelle icône du site : le SVG devient des points (il reste affiché si le canvas échoue)
       live   : tourne sans arrêt (un ou deux par écran, pas plus). Sinon : assemblée à l'arrivée, puis immobile, vivante au survol.
       big    : trame plus fine, pour les grandes tailles
     CUDots.icon(svg|clé, attributs) · CUDots.empty({ k|svg, t, s, btn }) · CUDots.scan() : le HTML prêt à poser (t, s : texte échappé ici ; btn : HTML)
     CUDots.side(hôte, clé) : le compagnon d'un parcours, une seule scène qui change de forme à chaque étape
     CUDots.pen(élément) : couleurs et façon de dessiner du style en cours, pour une autre scène (cu-star-map.js)
   Une seule horloge pour toute la page ; un élément immobile ou hors écran ne coûte rien. Styles : cu-pts-kit.css.
   ===================================================================== */
(function(){
  'use strict';
  var w = window, d = document, RM = matchMedia('(prefers-reduced-motion:reduce)').matches, OVL = /[?&]overlay=1/.test(location.search), ALL = new Set(), raf = 0, last = 0, seed = 11;
  function rnd(){ return (seed = (seed * 16807) % 2147483647) / 2147483647; }
  function ez(e){ e = e < 0 ? 0 : e > 1 ? 1 : e; return 1 - Math.pow(1 - e, 3); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  var RND = Array.from({ length:2600 }, function(){ return [rnd() * 2 - 1, rnd() * 2 - 1, rnd()]; });

  /* ---------- le style en cours ---------- */
  function pen(el){
    var c = getComputedStyle(el), root = getComputedStyle(d.documentElement), v = function(n, f){ return (c.getPropertyValue(n) || root.getPropertyValue(n)).trim() || f; };
    return { look:d.documentElement.getAttribute('data-look') || 'terminal', a:c.color, a2:v('--l-a2', c.color), ink:v('--ink', '') || v('--text', '#fff1da'), bg:v('--bg', '#0b0a08') };
  }
  /* rétro : une ligne d'écran sur trois s'éteint */
  function lines(g, W, H, D){ var c = lines.c; if(!c || lines.d !== D){ c = lines.c = d.createElement('canvas'); lines.d = D; c.width = 1; c.height = Math.max(2, Math.round(3 * D)); c.getContext('2d').fillRect(0, 0, 1, Math.max(1, D)); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .5; g.fillStyle = g.createPattern(c, 'repeat'); g.fillRect(0, 0, W * D, H * D); g.restore(); }

  /* ---------- formes ---------- */
  var SVG = {};
  /* une icône : trame de points en quinconce sur son dessin. n = points sur la largeur */
  function fromSvg(html, col, n){
    var key = n + html; if(SVG[key]) return SVG[key];
    return (SVG[key] = new Promise(function(ok, no){
      var box = (/viewBox="([^"]+)"/.exec(html) || [])[1] || '0 0 24 24', inner = html.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, ''), i = new Image, S = n * 6, fill = /fill="(?!none)/.test((/<svg[^>]*>/.exec(html) || [''])[0]);
      i.onload = function(){ try{
        var c = d.createElement('canvas'); c.width = c.height = S; var g = c.getContext('2d', { willReadFrequently:true }); g.drawImage(i, 0, 0, S, S); var D = g.getImageData(0, 0, S, S).data, P = [], st = 6, r = 0;
        for(var y = st / 2; y < S; y += st * .866, r ^= 1) for(var x = r ? st : st / 2; x < S; x += st){ var a = 0; for(var u = -1; u < 2; u++) for(var v = -1; v < 2; v++) a += D[(((y + v * 1.6) | 0) * S + ((x + u * 1.6) | 0)) * 4 + 3] || 0; a /= 2295; if(a > .3) P.push([x / S * 2 - 1, y / S * 2 - 1, 0, Math.min(1, .35 + a * .75)]); }
        P.length > 6 ? ok({ P:P, st:2 / n }) : no('vide');
      }catch(e){ no(e); } };
      i.onerror = no;
      i.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + S + '" height="' + S + '" viewBox="' + box + '" fill="' + (fill ? '#fff' : 'none') + '" stroke="' + (fill ? 'none' : '#fff') + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + inner.replace(/currentColor/g, '#fff').replace(/var\([^)]*\)/g, '#fff') + '</svg>');
    }));
  }
  /* le radar d'attente */
  function scanShape(){ var P = [], i, r; [1, .68, .36].forEach(function(q, j){ var n = [230, 156, 84][j]; for(i = 0; i < n; i++) P.push([Math.cos(i / n * 6.2832) * q, Math.sin(i / n * 6.2832) * q, i / n * 6.2832]); });
    for(i = 0; i < 620; i++){ r = Math.sqrt(rnd()) * .97; var a = rnd() * 6.2832; P.push([Math.cos(a) * r, Math.sin(a) * r, a]); }
    return { n:P.length, sway:0, at:function(i, o, T){ var p = P[i], k = ((T * 2.3 - p[2]) % 6.2832 + 6.2832) % 6.2832, f = Math.max(0, 1 - k / 2.6); o[0] = p[0]; o[1] = p[1]; o[2] = 0; o[3] = (i < 470 ? .3 : .06) + f * f * .9; o[4] = f > .93 ? 1 : 0; } }; }
  /* un astre, le même que sur la carte des étoiles : <cu-pt k="astre:Hurston"> */
  function astre(n){ var P = w.CUStars.sphere(n.toLowerCase(), 1500); return { n:P.length, ball:1, at:function(i, o, T){ var p = P[i], a = T * .3, c = Math.cos(a), s = Math.sin(a), X = p[0] * c + p[2] * s, Z = -p[0] * s + p[2] * c, x = X * .95 - p[1] * .3, y = X * .3 + p[1] * .95, li = -x * .5 + y * .55 - Z * .55; o[0] = x; o[1] = y; o[2] = Z; o[3] = Z > .04 ? 0 : p[3] * Math.max(.12, li) * 1.25; o[4] = p[3] === 1 && li > .6 ? 1 : 0; } }; }
  function objShape(k, big){
    if(/^astre:/.test(k) && w.CUStars) return astre(k.slice(6));
    var P = w.CUPts; if(!P) return null; if(k === 'scan') return scanShape();
    var s = P.shape.solo(k), n = big ? 1700 : 620, st = Math.floor(2100 / n);
    return { n:n, obj:1, at:function(i, o, T){ s.dyn(i * st, o, T); } };
  }

  /* ---------- l'élément ---------- */
  function Dot(el){
    var me = this; me.el = el; me.c = d.createElement('canvas'); me.svg = el.querySelector('svg'); el.setAttribute('aria-hidden', 'true'); el.appendChild(me.c); me.born = 0; me.hot = 0; me.y = 0; me.see = !w.IntersectionObserver; me.live = el.hasAttribute('live') || el.getAttribute('k') === 'scan'; me.d = (parseFloat(getComputedStyle(el).getPropertyValue('--i')) || 0) * 60;
    var host = el.closest('button, a, [data-pt-host], .cu-empty') || el;
    host.addEventListener('pointerenter', function(){ me.hot = 1; go(); }); host.addEventListener('pointerleave', function(){ me.hot = 0; go(); });
    host.addEventListener('focus', function(){ me.hot = 1; go(); }); host.addEventListener('blur', function(){ me.hot = 0; go(); });
    if(w.IntersectionObserver) (me.io = new IntersectionObserver(function(e){ me.see = e[e.length - 1].isIntersecting; if(me.see){ me.still = 0; go(); } })).observe(el);
    if(w.ResizeObserver) (me.ro = new ResizeObserver(function(){ me.still = 0; me.load(); })).observe(el);
    ALL.add(me); me.load();
  }
  Dot.prototype.load = function(){
    var me = this, el = me.el, sz = Math.min(el.offsetWidth, el.offsetHeight); if(!sz) return; me.pen = pen(el);
    if(me.svg){ var n = Math.max(15, Math.min(72, Math.round(sz / (sz < 70 ? 2.05 : 2.9)))); if(me.n === n){ go(); return; } me.n = n;
      fromSvg(me.svg.outerHTML, '', n).then(function(o){ me.sh = { n:o.P.length, st:o.st, at:function(i, q){ var p = o.P[i]; q[0] = p[0]; q[1] = p[1]; q[2] = 0; q[3] = p[3]; q[4] = 0; } }; el.setAttribute('data-ok', ''); me.still = 0; go(); }, function(){ me.c.remove(); }); }
    else if(!me.sh){ me.sh = objShape(el.getAttribute('k') || 'crate', sz > 130 || el.hasAttribute('big')); if(me.sh) el.setAttribute('data-ok', ''); }
    go();
  };
  Dot.prototype.set = function(k){ if(this.k === k) return; this.k = k; this.sh = objShape(k, 1); this.svg = null; this.born = 0; this.still = 0; go(); };
  Dot.prototype.off = function(){ ALL.delete(this); if(this.io) this.io.disconnect(); if(this.ro) this.ro.disconnect(); };
  var o5 = [0, 0, 0, 1, 0];
  Dot.prototype.draw = function(now, dt){
    var me = this, c = me.c, W = c.offsetWidth, H = c.offsetHeight, D = Math.min(2, w.devicePixelRatio || 1); if(!W || !H || !me.sh) return false; if(!me.born) me.born = now + me.d;
    if(c.width !== Math.round(W * D) || c.height !== Math.round(H * D)){ c.width = Math.round(W * D); c.height = Math.round(H * D); }
    var g = c.getContext('2d'), p = me.pen, T = now / 1000, sh = me.sh, k = RM ? 9 : (now - me.born) / 700, act = me.hot || me.live; me.y += ((act ? 1 : 0) - me.y) * (RM ? 1 : 1 - Math.exp(-dt * 5));
    if(act && !RM) me.t = (me.t || 0) + dt; var tt = me.t || 0;
    var S = Math.min(W, H) * (sh.st ? .5 : sh.ball ? .49 : sh.sway === 0 ? .47 : .4), X = W / 2, Y = H / 2, yaw = sh.obj || sh.ball || sh.sway === 0 || RM ? 0 : Math.sin(tt * 1.7) * .62 * me.y, cy = Math.cos(yaw), sy = Math.sin(yaw), tl = sh.obj ? -.3 : 0, ct = Math.cos(tl), sn = Math.sin(tl), layers = sh.st && me.y > .02 ? 2 : 1;
    var q = sh.st ? Math.max(1.1, sh.st * S * .74) : Math.max(1.1, Math.min(2.1, S / 62)), B = me.b || (me.b = [[], []]), n0 = 0, n1 = 0, bx = me.bx || (me.bx = new Float32Array(9000)); if(p.look === 'retro') q *= 1.1;
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    var pts = []; for(var L = layers - 1; L >= 0; L--) for(var i = 0; i < sh.n; i++){
      sh.at(i, o5, sh.obj || sh.ball ? tt + .6 : T); var x = o5[0], y = o5[1], z = o5[2] + (L ? .26 : 0), a = o5[3] * (L ? .34 * me.y : 1), R = RND[i % 2600];
      if(k < 1.5){ var e = ez((k - R[2] * .45) / .8); x += (R[0] * 1.15 - x) * (1 - e); y += (R[1] * 1.15 - y) * (1 - e); a *= e; }
      var x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * ct - z1 * sn; z1 = y * sn + z1 * ct; var pp = 3.6 / (3.6 + z1); if(sh.obj) a *= Math.max(.2, Math.min(1, .7 - z1 * .5));
      if(a > .02) pts.push(X + x1 * S * pp - q / 2, Y + y1 * S * pp - q / 2, a, o5[4]);
    }
    if(p.look === 'neon'){ g.fillStyle = p.a2; for(i = 0; i < pts.length; i += 4){ g.globalAlpha = pts[i + 2] * .5; g.fillRect(pts[i] + 1.1 + me.y, pts[i + 1] + .6, q, q); } }
    var lc = -1, la = -1; for(i = 0; i < pts.length; i += 4){ if(pts[i + 3] !== lc){ lc = pts[i + 3]; g.fillStyle = lc ? p.ink : p.a; } var al = Math.round(pts[i + 2] * 16) / 16; if(al !== la) g.globalAlpha = la = al; g.fillRect(pts[i], pts[i + 1], q, q); }
    if(p.look === 'retro' && S > 34) lines(g, W, H, D);
    return !RM && (k < 1.6 || act || me.y > .02);
  };
  function go(){ if(!raf && !d.hidden) raf = requestAnimationFrame(tick); }
  function tick(now){
    raf = 0; if(now - last < (OVL ? 31 : 15)){ go(); return; } var dt = Math.min(.05, (now - last) / 1000), more = false; last = now;
    ALL.forEach(function(e){ if(!e.el.isConnected){ e.off(); e.el.__pt = null; return; } if(!e.see || e.still && !e.hot) return; var m = e.draw(now, dt); e.still = !m && !!e.sh; if(m) more = true; });
    if(more) go();
  }
  d.addEventListener('visibilitychange', function(){ if(!d.hidden) go(); });
  w.addEventListener('cu-look', function(){ requestAnimationFrame(function(){ ALL.forEach(function(e){ e.pen = pen(e.el); e.still = 0; }); go(); }); });
  if(!customElements.get('cu-pt')) customElements.define('cu-pt', class extends HTMLElement { connectedCallback(){ var t = this; if(t.__pt){ ALL.add(t.__pt); go(); return; } t.querySelectorAll('canvas').forEach(function(c){ c.remove(); }); requestAnimationFrame(function(){ if(t.isConnected && !t.__pt) t.__pt = new Dot(t); }); } });

  /* une scène libre en points : loop(canvas, dessin) ; dessin(o) reçoit o = { W, H, T, dt, put(couleur, x, y, taille, opacité), still }
     couleurs : 0 le style, 1 l'encre, 2 danger, 3 info, 4 ok. S'arrête hors écran et onglet caché ; image fixe en mouvement réduit. */
  function loop(cv, fn){
    var g = cv.getContext('2d'), B = [[], [], [], [], []], pn = null, COL = [], id = 0, seen = false, dead = false, t0 = 0, last2 = 0, io, ro;
    var o = { W:0, H:0, T:0, dt:0, still:RM, put:function(c, x, y, s, a){ if(a > .03) B[c].push(x, y, s, a > 1 ? 1 : a); } };
    function draw(now){
      var W = cv.offsetWidth, H = cv.offsetHeight, D = Math.min(w.CUDots.slow ? 1 : 1.5, w.devicePixelRatio || 1), i, c; if(!W || !H) return;
      if(cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)){ cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
      if(!pn){ pn = pen(cv); var cs = getComputedStyle(cv), v = function(n, f){ return cs.getPropertyValue(n).trim() || f; }; COL = [pn.a, pn.ink, v('--danger', '#ff5a48'), v('--info', pn.a2), v('--ok', '#39d98a')]; }
      if(!t0) t0 = now; o.dt = Math.min(.05, (now - (last2 || now)) / 1000); last2 = now; o.T = RM ? 5 : (now - t0) / 1000; o.W = W; o.H = H; for(c = 0; c < 5; c++) B[c].length = 0;
      fn(o); g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
      if(pn.look === 'neon'){ g.fillStyle = pn.a2; for(c = 0; c < 2; c++) for(i = 0; i < B[c].length; i += 4){ g.globalAlpha = B[c][i + 3] * .4; g.fillRect(B[c][i] - B[c][i + 2] / 2 + 1.3, B[c][i + 1] - B[c][i + 2] / 2 + .7, B[c][i + 2], B[c][i + 2]); } }
      for(c = 0; c < 5; c++){ var b = B[c], la = -1; g.fillStyle = COL[c]; for(i = 0; i < b.length; i += 4){ var al = Math.round(b[i + 3] * 16) / 16; if(al !== la) g.globalAlpha = la = al; g.fillRect(b[i] - b[i + 2] / 2, b[i + 1] - b[i + 2] / 2, b[i + 2], b[i + 2]); } }
      if(pn.look === 'retro') lines(g, W, H, D); g.globalAlpha = 1;
    }
    function kick(){ if(!id && !dead && seen && !d.hidden) id = requestAnimationFrame(tk); }
    function tk(now){ id = 0; if(dead) return; if(!cv.isConnected){ stop(); return; } if(now - last2 >= (w.CUDots.slow ? 31 : 14)) draw(now); if(!RM) kick(); }
    function re(){ pn = null; requestAnimationFrame(kick); } function vis(){ last2 = 0; kick(); }
    function stop(){ dead = true; cancelAnimationFrame(id); if(io) io.disconnect(); if(ro) ro.disconnect(); w.removeEventListener('cu-look', re); d.removeEventListener('visibilitychange', vis); }
    w.addEventListener('cu-look', re); d.addEventListener('visibilitychange', vis);
    if(w.IntersectionObserver) (io = new IntersectionObserver(function(e){ seen = e[e.length - 1].isIntersecting; last2 = 0; kick(); })).observe(cv); else seen = true; if(w.ResizeObserver) (ro = new ResizeObserver(kick)).observe(cv); kick();
    return { stop:stop, kick:kick, reset:function(){ t0 = 0; } };
  }

  /* ---------- le HTML prêt à poser ---------- */
  function icon(x, att){ x = String(x || 'crate'); return x.charAt(0) === '<' ? '<cu-pt' + (att ? ' ' + att : '') + '>' + (/^<svg/.test(x) ? x : '<svg viewBox="0 0 24 24" aria-hidden="true">' + x + '</svg>') + '</cu-pt>' : '<cu-pt k="' + esc(x) + '"' + (att ? ' ' + att : '') + '></cu-pt>'; }
  function empty(o){ return '<div class="pt-empty' + (o.cls ? ' ' + esc(o.cls) : '') + '" data-pt-host>' + icon(o.svg || o.k, 'live') + (o.t ? '<b>' + esc(o.t) + '</b>' : '') + (o.s ? '<p>' + esc(o.s) + '</p>' : '') + (o.btn || '') + '</div>'; }
  /* le compagnon d'un parcours : les mêmes points passent d'une forme à l'autre (moteur de cu-points.js) */
  function side(host, k){
    var P = w.CUPts, s = host && host.__side; if(!host || !P) return null;
    if(!s || !s.el.isConnected){ var el = d.createElement('div'); el.className = 'pt-side is-off'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<canvas></canvas>'; host.appendChild(el); s = host.__side = { el:el, E:P.engine(el.firstChild) }; s.E.blank(); s.k = ''; }
    if(s.k !== k){ s.k = k; s.el.classList.toggle('is-off', !k); if(k){ var f = k === 'emblem' ? P.shape.mascot({ free:1 }) : P.shape.solo(k); f.lens = 1; s.E.go(f, { dur:1100 }); } }
    return s;
  }
  w.CUDots = { icon:icon, empty:empty, loop:loop, side:side, pen:pen, lines:lines, scan:function(){ return '<cu-pt k="scan" class="pt-scan"></cu-pt>'; }, reduced:RM, slow:OVL };
})();
