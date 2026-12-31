/* =====================================================================
   COURIERS UNITED · Les outils de la Map en relief (31/12/2026) : mesurer, enchaîner des étapes, voir arriver des lieux achetés
     CUMapOutils(x) → { btn(), click(a, v, bouton), prend(la, lo), actif(), frame(R), liste(), sheet(p), pluie(ids, fini), cache(id), quitte() }
   Une seule toile posée sur le relief (.tr-cal), dessinée en points : la règle, la route, et la pluie qui forme les nouveaux repères.
   Rien n'y bouge en permanence : la toile n'est redessinée que si le relief l'est.
   Itinéraire : des lieux déjà notés, dans l'ordre choisi par le joueur (gardé sur cet appareil). L'overlay reçoit leurs identifiants, rien d'autre.
   x : { G, S, L, esc, svg, IC, num, toast, el(), TR(), get(id), places(), refresh(), guide(liste, bouton), me() } donné par cu-map.js
   ===================================================================== */
(function(){
'use strict';
var w = window, RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
var TX = {
  fr:{ m:'Mesurer', m1:'Clique un premier point', m2:'Clique le second point', brg:'cap {c}° {d}', up:'{h} m plus haut', dn:'{h} m plus bas', flat:'même altitude', again:'Recommencer', close:'Fermer', dirs:['N','NE','E','SE','S','SO','O','NO'],
    rt:'Itinéraire', add:'Ajouter à l\'itinéraire', rem:'Retirer de l\'itinéraire', go:'Lancer l\'itinéraire', clr:'Vider', up1:'Passer {n} avant', rm:'Retirer {n}', full:'12 étapes maximum', st:'{n} étape(s)', added:'{n}, étape {i}', one:'Ajoute une autre étape depuis la fiche d\'un lieu.',
    getT:'Y aller', hop:'Saute à {n}', hopS:'puis {d}{c}', cap:', cap {c}°', here:'Depuis l\'espace, c\'est le point de saut le plus proche.' },
  en:{ m:'Measure', m1:'Click a first point', m2:'Click the second point', brg:'heading {c}° {d}', up:'{h} m higher', dn:'{h} m lower', flat:'same altitude', again:'Start over', close:'Close', dirs:['N','NE','E','SE','S','SW','W','NW'],
    rt:'Route', add:'Add to route', rem:'Remove from route', go:'Start the route', clr:'Clear', up1:'Move {n} earlier', rm:'Remove {n}', full:'12 stops at most', st:'{n} stop(s)', added:'{n}, stop {i}', one:'Add another stop from a place\'s page.',
    getT:'Getting there', hop:'Jump to {n}', hopS:'then {d}{c}', cap:', heading {c}°', here:'From space, it\'s the closest jump point.' }
};
var RULE = 'M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2', WAY = 'M5 20a2 2 0 1 0 .1 0M19 8a2 2 0 1 0-.1 0M7 20h8a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8h6', UPI = 'M12 20V5M5 12l7-7 7 7';
w.CUMapOutils = function(x){
  var G = x.G, esc = x.esc, M = null, rt = null, rain = null, hide = {}, cv = null, g = null, cs = null, csT = 0, Z = Array.from({ length:900 }, function(_, i){ var q = Math.sin(i * 91.7) * 43758.5453; return q - Math.floor(q); });
  function T(){ return TX[x.L()]; }
  function fill(s, o){ return s.replace(/\{(\w)\}/g, function(_, k){ return o[k]; }); }
  function km(m){ return m >= 1e5 ? x.num(m / 1000) + ' km' : m >= 1000 ? x.num(m / 1000, 1) + ' km' : x.num(Math.round(m)) + ' m'; }
  function cap3(c){ return ('00' + Math.round(c) % 360).slice(-3); }
  function kick(){ var R = x.TR(); if(R) R.kick(); }

  /* ---------- la règle ---------- */
  function alt(p){ var R = x.TR(); if(!R || R.view() !== 'ile' || !R.zone) return null; var q = R.loc(p.la, p.lo), h = R.zone.h; return Math.abs(q.x) > h || Math.abs(q.y) > h ? null : R.alt(q.x, q.y); }
  function bar(){
    var m = x.el() && x.el().querySelector('.pm-map.is-tr'), b = m && m.querySelector('.tr-mes'); if(!m) return; m.classList.toggle('is-mes', !!M); if(!M){ if(b) b.remove(); return; }
    if(!b){ b = document.createElement('div'); b.className = 'tr-mes'; b.setAttribute('role', 'status'); m.querySelector('.pm-st').appendChild(b); }
    var t = T(), h = '';
    if(M.b){ var p = G.path(M.a, M.b), u = alt(M.a), v = alt(M.b), dz = u == null || v == null ? null : Math.round(v - u);
      h = '<b class="cd">' + esc(km(p.m)) + '</b><span>' + esc(fill(t.brg, { c:cap3(p.brg), d:t.dirs[Math.round(p.brg / 45) % 8] })) + '</span>' + (dz == null ? '' : '<span>' + esc(Math.abs(dz) < 3 ? t.flat : fill(dz > 0 ? t.up : t.dn, { h:x.num(Math.abs(dz)) })) + '</span>') + '<button type="button" class="btn s tr-b" data-pm="mesr">' + esc(t.again) + '</button>'; }
    else h = '<span>' + esc(M.a ? t.m2 : t.m1) + '</span>';
    b.innerHTML = h + '<button type="button" class="btn s tr-b" data-pm="mes" aria-label="' + esc(t.close) + '">' + x.svg(x.IC.x) + '</button>';
  }
  function mode(on){ M = on ? { t:0 } : null; var b = x.el() && x.el().querySelector('.tr-rule'); if(b) b.setAttribute('aria-pressed', String(!!on)); bar(); kick(); }
  function prend(la, lo){ if(!M) return false; var p = { w:x.S.w, la:la, lo:lo }; if(!M.a || M.b) M = { a:p, t:0 }; else { M.b = p; M.t = performance.now(); } bar(); kick(); return true; }

  /* ---------- l'itinéraire ---------- */
  function key(){ return 'cu-map-rt:' + (x.me() || ''); }
  function stops(){ if(!rt){ try{ rt = JSON.parse(localStorage.getItem(key()) || '[]'); }catch(e){ rt = []; } if(!Array.isArray(rt)) rt = []; } return rt.map(x.get).filter(Boolean); }
  function keep(l){ rt = l.map(function(p){ return p.id; }); try{ localStorage.setItem(key(), JSON.stringify(rt)); }catch(e){} x.refresh(); kick(); }
  function on(id){ return stops().some(function(p){ return p.id === id; }); }
  function add(id){ var l = stops(), p = x.get(id); if(!p) return; if(on(id)){ keep(l.filter(function(q){ return q.id !== id; })); return; } if(l.length > 11){ x.toast(T().full, true); return; } l.push(p); keep(l); x.toast(fill(T().added, { n:p.n, i:l.length })); }
  function total(l){ var d = 0; for(var i = 1; i < l.length; i++) if(l[i].w === l[i - 1].w) d += G.path(l[i - 1], l[i]).m; return d; }
  function liste(){
    var l = stops(), t = T(); if(!l.length) return ''; var d = total(l);
    return '<section class="pm-rt"><h3 class="cd">' + esc(t.rt) + '<small>' + esc(t.st.replace('{n}', l.length).replace(/\(s\)/, l.length > 1 ? 's' : '') + (d ? ' · ' + km(d) : '')) + '</small></h3><ol>' + l.map(function(p, i){
      return '<li><span class="mono">' + (i + 1) + '</span><button type="button" class="pm-rn" data-pm="open:' + p.id + '" data-hov="' + p.id + '"><b>' + esc(p.n) + '</b><small>' + esc(G.get(p.w).n) + '</small></button>' + (i ? '<button type="button" class="pm-ri" data-pm="rtup:' + p.id + '" aria-label="' + esc(fill(t.up1, { n:p.n })) + '">' + x.svg(UPI) + '</button>' : '') + '<button type="button" class="pm-ri" data-pm="rtx:' + p.id + '" aria-label="' + esc(fill(t.rm, { n:p.n })) + '">' + x.svg(x.IC.x) + '</button></li>'; }).join('') + '</ol>' +
      (l.length > 1 ? '<div class="pm-ra"><button type="button" class="btn p sm" data-pm="rtgo">' + x.svg(x.IC.go) + esc(t.go) + '</button><button type="button" class="btn s sm" data-pm="rtc">' + esc(t.clr) + '</button></div>' : '<p>' + esc(t.one) + '</p>') + '</section>';
  }

  /* ---------- la fiche d'un lieu : d'où sauter, et l'étape ---------- */
  function sheet(p){ var h = G.hop(p, x.places()), t = T(); if(!h) return ''; var r = Math.max(5e3, Math.round(h.m / 5e3) * 5e3); return '<p class="pm-hop" title="' + esc(t.here) + '"><b>' + esc(fill(t.hop, { n:h.n })) + '</b><span>' + esc(fill(t.hopS, { d:km(h.om ? r : h.m), c:h.brg == null ? '' : fill(t.cap, { c:cap3(h.brg) }) })) + '</span></p>'; }
  function etape(p){ return '<button type="button" class="btn s sm" data-pm="rt:' + p.id + '">' + x.svg(WAY) + esc(on(p.id) ? T().rem : T().add) + '</button>'; }

  /* ---------- le dessin ---------- */
  function pt(R, p, up){
    if(R.view() === 'globe'){ var n = R.nail(p.la, p.lo); return n && n.v > .03 ? [n.x, n.y, Math.min(1, n.v * 6)] : null; }
    if(R.view() !== 'ile' || !R.zone) return null; var q = R.loc(p.la, p.lo), h = R.zone.loin ? R.zone.loin.h : R.zone.h; if(Math.abs(q.x) > h || Math.abs(q.y) > h) return null;
    var s = R.at([q.x, q.y, Math.max(0, R.alt(q.x, q.y) - R.zone.so), up == null ? 14 : up]); return s && s[2] > 0 ? [s[0], s[1], 1] : null;
  }
  function dot(X, Y, z, c, a){ if(a < .03) return; g.globalAlpha = a * .7; g.fillStyle = '#000'; g.fillRect(X - z / 2 - 1.4, Y - z / 2 - 1.4, z + 2.8, z + 2.8); g.globalAlpha = a; g.fillStyle = c; g.fillRect(X - z / 2, Y - z / 2, z, z); }
  // une ligne au sol : des points régulièrement espacés à l'écran, quel que soit le zoom
  function line(R, a, b, k, c, z, pas){
    var p = G.path(a, b), n = 160, last = null, q = 0, i, s; if(p.m < 1) return;
    for(i = 0; i <= n * k; i++){ s = pt(R, i ? G.move(a, p.brg, p.m * i / n) : a); if(!s){ last = null; continue; } if(last){ var l = Math.hypot(s[0] - last[0], s[1] - last[1]); if(l > 260){ last = s; continue; } for(var u = pas - q; u <= l; u += pas) dot(last[0] + (s[0] - last[0]) * u / l, last[1] + (s[1] - last[1]) * u / l, z, c, s[2]); q = (q + l) % pas; } last = s; }
  }
  function ring(s, r, c, a){ for(var i = 0; i < 26; i++) dot(s[0] + Math.cos(i / 26 * 6.2832) * r, s[1] + Math.sin(i / 26 * 6.2832) * r, 2.6, c, a); }
  function frame(R){
    var l = x.S.v === 'add' ? [] : stops(), busy = M && M.a || rain || l.length > 1, host = x.el() && x.el().querySelector('.pm-cv');
    if(!busy){ if(cv && cv.__on){ cv.__on = 0; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); } return; } if(!host) return;
    if(!cv){ cv = document.createElement('canvas'); cv.className = 'tr-cal'; cv.setAttribute('aria-hidden', 'true'); g = cv.getContext('2d'); } if(cv.parentNode !== host) host.appendChild(cv);
    var W = host.clientWidth, H = host.clientHeight, r = Math.min(w.devicePixelRatio || 1, 2), n = performance.now(); if(cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)){ cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
    if(n - csT > 800){ csT = n; var s0 = getComputedStyle(cv); cs = [s0.color, s0.getPropertyValue('--ink').trim() || '#fff']; }
    cv.__on = 1; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H);
    for(var i = 1; i < l.length; i++) if(l[i].w === x.S.w && l[i - 1].w === x.S.w) line(R, l[i - 1], l[i], 1, cs[0], 3.2, 10);
    if(M && M.a){ var k = !M.b ? 0 : RM ? 1 : Math.min(1, (n - M.t) / 650), a = pt(R, M.a), b = M.b && pt(R, M.b); k = 1 - Math.pow(1 - k, 3); if(M.b && M.a.w === x.S.w) line(R, M.a, M.b, k, cs[1], 4, 9); if(a) ring(a, 10, cs[0], a[2]); if(b && k > .95) ring(b, 10, cs[0], b[2]); if(M.b && k < 1) kick(); }
    if(rain) pleut(R, n);
    g.globalAlpha = 1;
  }

  /* ---------- la pluie : des points tombent et chaque lieu acheté sort du sol ---------- */
  function pleut(R, n){
    var left = 0; rain.l.forEach(function(p, i){
      var t = (n - rain.t - i * 460) / 1000, s = pt(R, p, 0); if(t < 1.9) left++; if(t < 0) return; if(t > .95 && hide[p.id]){ delete hide[p.id]; x.refresh(); if(rain.un) rain.un(p); } if(!s) return;
      if(t < 1.1) for(var j = 0; j < 140; j++){ var d = Z[(i * 97 + j) % 900] * .45, k = Math.max(0, Math.min(1, (t - d) / .62)); if(k <= 0 || k >= 1) continue; var e = k * k, u = Z[(i * 31 + j * 7) % 900] * 2 - 1, X = s[0] + u * 130 * (1 - e), Y = s[1] - (260 + 160 * Z[(j * 13) % 900]) * (1 - e); dot(X, Y, 3.8, cs[j % 4 ? 0 : 1], Math.min(1, k * 4)); }
      if(t > .9 && t < 1.9){ var q = (t - .9); ring(s, 8 + q * 54, cs[0], 1 - q); ring(s, 4 + q * 28, cs[1], .8 - q * .8); }
    });
    if(left){ kick(); return; } var f = rain.f; rain = null; kick(); if(f) f();
  }
  function pluie(l, un, fini){ if(RM || !x.TR()){ l.forEach(function(p){ delete hide[p.id]; }); x.refresh(); if(un) l.forEach(un); fini(); return; } rain = { l:l, t:performance.now(), un:un, f:fini }; kick(); setTimeout(function(){ if(rain && rain.l === l){ l.forEach(function(p){ delete hide[p.id]; }); rain = null; x.refresh(); fini(); } }, 4200 + l.length * 460); }   // onglet caché : on ne laisse jamais un lieu invisible

  return { btn:function(){ return '<button type="button" class="btn s tr-b tr-rule" data-pm="mes" aria-pressed="' + !!M + '" title="' + esc(T().m) + '" aria-label="' + esc(T().m) + '">' + x.svg(RULE) + '<span>' + esc(T().m) + '</span></button>'; },
    actif:function(){ return !!M; }, prend:prend, bar:bar, frame:frame, liste:liste, sheet:sheet, etape:etape, titre:function(){ return T().getT; }, pluie:pluie, cache:function(id, on0){ if(on0) hide[id] = 1; return !!hide[id]; }, quitte:function(){ if(M) mode(false); }, oublie:function(){ rt = null; },
    click:function(a, v, b){
      if(a === 'mes') mode(!M); else if(a === 'mesr') mode(true); else if(a === 'rt') add(v); else if(a === 'rtx') keep(stops().filter(function(p){ return p.id !== v; })); else if(a === 'rtc') keep([]); else if(a === 'rtgo') x.guide(stops(), b);
      else if(a === 'rtup'){ var l = stops(), i = l.map(function(p){ return p.id; }).indexOf(v); if(i > 0) l.splice(i - 1, 0, l.splice(i, 1)[0]); keep(l); } else return false; return true; } };
};
})();
