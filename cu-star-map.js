/* =====================================================================
   COURIERS UNITED · La carte des étoiles, en nuage de points (30/12/2026)
   Une seule carte pour tout Trade : on y choisit sa position, elle cherche les routes, puis elle les montre.
     CUStars.world([{ n:'Stanton', cx, cy, planets:{ 'crusader':{ r, a } }, moons, … }]) → décor prêt (positions, tailles)
     CUStars.scene(canvas) → { world(W), view(Z), route(points | null), prog(0…1), hot(clé), scan(oui), redraw(), stop(), px(x, y) }
         Z = { x, y, w, h } : la partie de la carte visible, dans les unités de la carte.
     CUStars.atlas(boîte, { lang, places, at, pick(nom, système) }) → choisir un lieu (tour:true : la visite de la page d'accueil) : { show(système, planète), set(place), scan(oui), stop() }
     CUStars.size(nom) → rayon d'un astre · .planets(système) · .spot(système, orbite UEX) → [distance, angle] · .moon(nom) · .tube(portail, centre, portail, centre)
   Schéma, pas une mesure : les distances viennent d'UEX, jamais du jeu (télémétrie). Couleurs et rendu : le style du joueur (CUDots.pen).
   ===================================================================== */
(function(){
  'use strict';
  var w = window, d = document, PI2 = 6.283185, SQ = .62;
  var RAD = { crusader:21, hurston:15, microtech:15, arccorp:13, 'pyro i':7, monox:11, bloom:12, 'pyro iv':8, 'pyro v':20, terminus:13, 'nyx i':11, 'nyx ii':14, 'nyx iii':20, delamar:7 }, MOONR = 36, SUN = 14, GAS = { crusader:1, 'pyro v':1, 'nyx iii':1 };
  /* LES POSITIONS, une seule fois pour tout le site : [distance au soleil, angle en degrés (0 = droite, 90 = bas)].
     Relevées sur les cartes que Victor a données le 30/12/2026 (Star Map Stanton et Pyro, carte du jeu pour Nyx).
     pl : astres (3e valeur : l'astre autour duquel il tourne) · l : points de Lagrange qui ont une station (angle seulement s'il s'écarte de la règle) · g : portails · st : stations
     L'ordre Nyx, Pyro, Stanton est celui des cartes, de gauche à droite : les portails se font face. */
  var MAP = {
    Nyx:{ pl:{ 'Nyx I':[90, 30], 'Nyx II':[128, -111], 'Delamar':[178, 130], 'Nyx III':[370, 140] }, l:{}, g:{ Pyro:[234, -121], Stanton:[268, 120] },
      st:{ "People's Service Station Alpha":[432, 162], "People's Service Station Lambda":[432, -26], "People's Service Station Theta":[436, 32], "People's Service Station Delta":[434, 97], 'Transit Point Glaciem Alpha':[180, 205], 'Transit Point Glaciem Bravo':[180, 50], 'Transit Point Glaciem Charlie':[180, -51],
        'QV Breaker Station BRK-320':[428, 234], 'QV Breaker Station BRK-546':[428, -71], 'QV Breaker Station BRK-204':[430, 200], 'QV Breaker Station BRK-127':[434, 10], 'QV Breaker Station BRK-425':[436, 55] } },
    Pyro:{ pl:{ 'Pyro I':[120, 163], 'Monox':[173, 55], 'Bloom':[227, 205], 'Pyro V':[296, 95], 'Pyro IV':[340, 89, 'pyro v'], 'Terminus':[370, 225] }, l:{ monox:{ 4:0 }, bloom:{ 1:0, 3:0 }, 'pyro v':{ 2:0, 4:15, 5:170 }, terminus:{ 3:40, 4:155, 5:-65 } }, g:{ Stanton:[322, -50], Nyx:[317, 134] }, st:{} },
    Stanton:{ pl:{ 'Hurston':[133, 0], 'Crusader':[229, 173], 'ArcCorp':[300, 50], 'MicroTech':[370, -59] }, l:{ hurston:{ 1:0, 2:0, 3:0, 4:0, 5:0 }, crusader:{ 1:0, 4:0, 5:0 }, arccorp:{ 1:0, 2:0, 3:0, 4:0, 5:0 }, microtech:{ 1:0, 2:0, 3:0, 4:0, 5:0 } }, g:{ Nyx:[404, 201], Pyro:[292, 83], Terra:[382, 6] }, st:{} }
  };
  // les lunes autour de leur planète : angle, et 2e cercle pour les plus lointaines
  var MOON = { ita:[-100, 1.3], aberdeen:[-37, 1], arial:[37, 1], magda:[137, 1], yela:[-140, 1], daymar:[-60, 1], cellin:[140, 1], lyria:[-15, 1], wala:[-144, 1.3], calliope:[165, 1], clio:[23, 1], euterpe:[57, 1.3], vatra:[-73, 1], adir:[-19, 1], fuego:[25, 1], fairo:[125, 1], ignis:[165, 1], vuur:[-140, 1] };
  var ORDER = {}; Object.keys(MAP).forEach(function(n){ ORDER[n] = Object.keys(MAP[n].pl); });
  var UP = { 'nyx ii':1, 'pyro v':1, delamar:1, 'pyro i':1, bloom:1, terminus:1, microtech:1 };   // nom au-dessus de l'astre : la place est prise en dessous
  var BELT = { Stanton:[265, 300], Nyx:[178, 520] };   // ceintures (Aaron Halo, Glaciem) : distance, combien de points
  function pl(sys, n){ var P = MAP[sys] && MAP[sys].pl, k = P && Object.keys(P).filter(function(x){ return x.toLowerCase() === n; })[0]; return k ? P[k] : null; }
  /* où se trouve une orbite d'UEX (« Bloom Lagrange Point 1 », « Pyro Gateway (Stanton system) », « Terminus »…) : [distance, angle] ou null */
  function spot(sys, name){
    var M = MAP[sys]; if(!M) return null; name = String(name || ''); var m = /^(.*?)\s+Lagrange Point (\d)/i.exec(name), g = /^(\w+) Gateway/i.exec(name), q, k;
    var fam = (m ? m[1] : name).replace(/^Pyro II$/, 'Monox').replace(/^Pyro III$/, 'Bloom').replace(/^Pyro VI$/, 'Terminus').toLowerCase();
    if(g) return M.g[g[1]] || null;
    if(m){ q = pl(sys, fam); if(!q) return null; k = +m[2]; var o = M.l[fam] && M.l[fam][k], R = size(fam) + 24; return k === 1 ? [q[0] - R, q[1]] : k === 2 ? [q[0] + R, q[1]] : [q[0], o || q[1] + (k === 3 ? 180 : k === 4 ? -60 : 60)]; }
    q = pl(sys, fam); if(q) return q; k = Object.keys(M.st).filter(function(x){ return x.toLowerCase() === fam; })[0]; return k ? M.st[k] : null;
  }
  function planets(sys){ var o = {}, P = (MAP[sys] || { pl:{} }).pl; Object.keys(P).forEach(function(n){ o[n.toLowerCase()] = { n:n, r:P[n][0], a:P[n][1], on:P[n][2] }; }); return o; }
  function xy(S, q){ var a = q[1] * Math.PI / 180; return [S.cx + Math.cos(a) * q[0], S.cy + Math.sin(a) * q[0] * SQ]; }
  /* le couloir entre deux portails : il part de chacun vers l'extérieur de son système */
  function tube(A, ca, B, cb){
    var l = Math.hypot(B[0] - A[0], B[1] - A[1]) * .3, un = function(p, c){ var x = p[0] - c[0], y = p[1] - c[1], k = Math.hypot(x, y) || 1; return [p[0] + x / k * l, p[1] + y / k * l]; }, a = un(A, ca), b = un(B, cb), P = [];
    for(var i = 0; i <= 24; i++){ var u = i / 24, v = 1 - u; P.push([0, 1].map(function(j){ return v * v * v * A[j] + 3 * v * v * u * a[j] + 3 * v * u * u * b[j] + u * u * u * B[j]; })); } return P;
  }
  function size(n){ return RAD[String(n || '').toLowerCase()] || 12; }
  function ez(e){ e = e < 0 ? 0 : e > 1 ? 1 : e; return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
  function cl(v, a, b){ return v < a ? a : v > b ? b : v; }
  function gen(name){ var s = 7; for(var i = 0; i < name.length; i++) s = (s * 31 + name.charCodeAt(i)) % 2147483647 || 7; return function(){ return (s = s * 16807 % 2147483647) / 2147483647; }; }
  function ang(a){ a %= PI2; return a < 0 ? a + PI2 : a; }

  /* ---------- astres : relief propre à chacun, toujours le même ---------- */
  var SPH = {};
  function sphere(name, n){
    if(SPH[name]) return SPH[name]; var r = gen(name), P = [], W = [], K = [], gas = GAS[name], g = 0;
    var dir = function(){ var u = r() * 2 - 1, a = r() * PI2, k = Math.sqrt(1 - u * u); return [k * Math.cos(a), u, k * Math.sin(a)]; };
    for(var i = 0; i < 5; i++) W.push(dir().concat([2.4 + r() * 5, r() * PI2])); for(i = 0; i < 5; i++) K.push(dir().concat([.1 + r() * .2]));
    while(P.length < n && g++ < 60000){
      var p = dir(), h = 0, q, k; if(gas){ h = Math.sin(p[1] * 11 + Math.sin(p[0] * 2.4 + W[0][4]) * .7) + .5 * Math.sin(p[1] * 23 + W[1][4]); q = h > .35 ? 1 : h > -.35 ? .45 : .14; }
      else { for(k = 0; k < 5; k++) h += Math.sin((p[0] * W[k][0] + p[1] * W[k][1] + p[2] * W[k][2]) * W[k][3] + W[k][4]); q = h > .7 ? 1 : h > -.2 ? .42 : .13; for(k = 0; k < 5; k++){ var c = Math.acos(cl(p[0] * K[k][0] + p[1] * K[k][1] + p[2] * K[k][2], -1, 1)) / K[k][3]; if(c < .8) q = .06; else if(c < 1.15) q = 1.4; } }
      if(r() < q) P.push([p[0], p[1], p[2], h > .7 ? 1 : .6]);
    }
    return (SPH[name] = P);
  }
  var STARS = (function(){ var r = gen('ciel'), a = []; for(var i = 0; i < 720; i++) a.push([r(), r(), r() * r(), r() * PI2]); return a; })();
  var RAND = (function(){ var r = gen('hasard'), a = []; for(var i = 0; i < 1024; i++) a.push(r()); return a; })();

  /* ---------- décor ---------- */
  function world(list){
    return { sys:list.map(function(S){
      var ks = Object.keys(S.planets), b = BELT[S.n], B = [], r = gen('b' + S.n), dust = [];
      if(b) for(var i = 0; i < b[1]; i++) B.push([r() * PI2, b[0] + (r() + r() - 1) * 17, .25 + r() * .6]);
      for(i = 0; i < 260; i++){ var q = Math.pow(r(), .7) * 470; dust.push([r() * PI2, q, .05 + r() * .16]); }
      return { n:S.n, cx:S.cx, cy:S.cy, belt:B, dust:dust, tone:S.n === 'Pyro' ? 2 : S.n === 'Nyx' ? 3 : 0,
        pl:ks.map(function(k){ var p = S.planets[k], a = p.a * Math.PI / 180, R = size(k); return { k:k.toLowerCase(), on:p.on || '', r:p.r, a:a, x:S.cx + Math.cos(a) * p.r, y:S.cy + Math.sin(a) * p.r * SQ, R:R, P:sphere(k.toLowerCase(), 1500), spin:gen('s' + k)() * 6 }; }) }; }),
      moons:[], lps:[], gates:[] };
  }
  /* trois systèmes côte à côte, sans données : pour choisir un lieu */
  function plain(){
    var W = world(Object.keys(MAP).map(function(n, i){ return { n:n, cx:500 + i * 1500, cy:330, planets:planets(n) }; }));
    W.sys.forEach(function(S){ var M = MAP[S.n]; Object.keys(M.l).forEach(function(f){ Object.keys(M.l[f]).forEach(function(k){ W.lps.push(xy(S, spot(S.n, f + ' Lagrange Point ' + k))); }); }); Object.keys(M.st).forEach(function(n){ W.lps.push(xy(S, M.st[n])); }); Object.keys(M.g).forEach(function(n){ var p = xy(S, M.g[n]); W.gates.push({ x:p[0], y:p[1] }); }); });
    return W;
  }

  /* ---------- la scène ---------- */
  function scene(cv){
    var g = cv.getContext('2d'), Wd = null, Z = { x:0, y:0, w:1000, h:660 }, Zt = null, zt0 = 0, zf = null, zd = 1, rt = null, old = null, rm = 1, rt0 = 0, k = 0, hot = '', scan = false, born = 0, raf = 0, last = 0, seen = true, dead = false, pn = null, COL = [], onView = null, doneAt = 0;
    var RM = w.CUDots.reduced, SHIP = null, B = [[], [], [], [], [], []], ro = null, io = null;
    function look(){ var c = getComputedStyle(cv), v = function(n, f){ return c.getPropertyValue(n).trim() || f; }; pn = w.CUDots.pen(cv); COL = [pn.a, pn.ink, v('--danger', '#ff5a48'), v('--info', pn.a2), v('--ok', '#39d98a'), pn.a2]; }
    function put(c, x, y, s, a){ if(a > .03) B[c].push(x, y, s, a > 1 ? 1 : a); }
    function hull(){ if(SHIP) return SHIP; var s = w.CUPts && w.CUPts.shape.solo('ship'), o = [0, 0, 0, 1, 0], P = []; if(!s) return []; s.dyn(0, o, -.5 / .6); for(var i = 0; i < 2100; i += 7){ s.dyn(i, o, 0); P.push([o[0], o[1], o[2]]); }
      /* on défait la rotation de la forme : le nez doit pointer vers l'avant */ var b = Math.sin(0) * .5, x = Math.cos(b), n = Math.sin(b); return (SHIP = P.map(function(p){ return [p[0] * x - p[2] * n, p[1], p[0] * n + p[2] * x]; })); }
    function at(R, u){ var L = R.len, t = u * L[L.length - 1], i = 1, lo = 1, hi = L.length - 1; while(lo < hi){ i = (lo + hi) >> 1; if(L[i] < t) lo = i + 1; else hi = i; } i = lo; var a = R.p[i - 1], b = R.p[i] || a, f = (t - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[1] - a[1], b[0] - a[0])]; }
    function draw(now){
      var W = cv.offsetWidth, H = cv.offsetHeight, D = Math.min(w.CUDots.slow || w.CUPts && w.CUPts.quality() > 0 ? 1 : 1.5, w.devicePixelRatio || 1); if(!W || !H || !Wd) return;
      if(cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)){ cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
      if(!pn) look(); if(!born) born = now; var T = RM ? 4 : now / 1000, bk = RM ? 9 : (now - born) / 1500, i, x, y, a, q, u, rr, p;
      if(Zt){ var ze = RM ? 1 : ez((now - zt0) / zd); ['x', 'y', 'w', 'h'].forEach(function(c){ Z[c] = zf[c] + (Zt[c] - zf[c]) * ze; }); if(ze >= 1) Zt = null; if(onView) onView(Z); }
      var s = W / Z.w, sx = function(v){ return (v - Z.x) * s; }, sy = function(v){ return (v - Z.y) * s; }, tn = pn.look === 'retro' ? 1.15 : 1; for(i = 0; i < 6; i++) B[i].length = 0;
      g.setTransform(D, 0, 0, D, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H);
      // ciel : trois profondeurs qui glissent moins vite que la carte
      var mx = (Z.x + Z.w / 2) / 5200, my = (Z.y + Z.h / 2) / 5200; for(i = 0; i < STARS.length; i++){ var st = STARS[i], dp = .25 + st[2]; x = st[0] - mx * dp; y = st[1] - my * dp; x = (x - Math.floor(x)) * W; y = (y - Math.floor(y)) * H; put(st[2] > .5 ? 1 : 0, x, y, (1 + st[2] * 1.1) * tn, (.14 + st[2] * .5) * (st[2] > .3 ? .7 + .3 * Math.sin(T * 1.3 + st[3]) : 1)); }
      Wd.sys.forEach(function(S, si){
        var X = sx(S.cx), Y = sy(S.cy), far = X < -W || X > W * 2 || Y < -H || Y > H * 2; if(far) return; var tone = S.tone, e0 = ez(bk * 1.5 - si * .1), sw = scan ? ang(T * 1.5) : -1;
        var gr = g.createRadialGradient(X, Y, 0, X, Y, 460 * s); gr.addColorStop(0, COL[tone]); gr.addColorStop(1, 'transparent'); g.globalAlpha = .11 * e0; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
        var glow = function(th){ if(sw < 0) return 0; var z = ang(sw - th); return z < 1 ? 1 - z : 0; };
        for(i = 0; i < S.dust.length; i++){ u = S.dust[i]; a = u[0] + T * 6 / (u[1] + 60) + (1 - e0) * 1.5; put(tone, X + Math.cos(a) * u[1] * s * e0, Y + Math.sin(a) * u[1] * SQ * s * e0, 1.1 * tn, (u[2] + glow(ang(a)) * .5) * e0); }
        for(i = 0; i < S.belt.length; i++){ u = S.belt[i]; a = u[0] + T * .012 + (1 - e0) * 2; put(tone, X + Math.cos(a) * u[1] * s * e0, Y + Math.sin(a) * u[1] * SQ * s * e0, cl(1.5 * Math.sqrt(s), 1, 2) * tn, (u[2] * .62 + glow(ang(a)) * .6) * e0); }
        if(sw >= 0) for(i = 0; i < 420; i++){ q = RAND[i] * .9; rr = Math.sqrt(RAND[i + 420]) * 420; put(i % 5 ? tone : 1, X + Math.cos(sw - q) * rr * s, Y + Math.sin(sw - q) * rr * SQ * s, 1.3 * tn, Math.pow(1 - q / .9, 2) * .75 * e0); }
        // soleil : une boule de lumière et sa couronne
        var SR = Math.max(6, SUN * s), sp = sphere('soleil' + S.n, 700), sn = Math.round(cl(SR * SR * 1.4, 60, 700)); for(i = 0; i < sn; i++){ p = sp[i]; a = T * .25; x = p[0] * Math.cos(a) + p[2] * Math.sin(a); var z = -p[0] * Math.sin(a) + p[2] * Math.cos(a); if(z > 0) continue; put(i % 3 ? 1 : tone, X + x * SR * e0, Y + p[1] * SR * e0, cl(SR / 12, 1.1, 2.2) * tn, (.5 - z * .55) * e0); }
        for(i = 0; i < 170; i++){ q = (RAND[i] + T * (.1 + RAND[i + 200] * .12)) % 1; a = RAND[i + 400] * PI2; rr = SR * (1.02 + q * 1.35); put(tone, X + Math.cos(a) * rr * e0, Y + Math.sin(a) * rr * e0, 1.3 * tn, (1 - q) * .6 * e0); }
        S.pl.forEach(function(P, pi){
          var e = ez(bk * 1.35 - .12 - pi * .09), isH = hot && hot === P.k, tw = (1 - e) * 1.4;
          // orbite : des points qui défilent, plus vifs dans le sillage de l'astre
          if(P.on){ var O = S.pl.filter(function(q){ return q.k === P.on; })[0]; if(O) for(i = 0; i < 44; i++){ a = i / 44 * PI2 + T * .05; put(tone, sx(O.x + Math.cos(a) * MOONR), sy(O.y + Math.sin(a) * MOONR * .8), 1.1 * tn, .22 * e); } }
          else { var n = Math.round(cl(P.r * s * .8, 60, 380)), of = T * .05 * 120 / P.r; for(i = 0; i < n; i++){ a = i / n * PI2 + of; q = ang(P.a + tw - a); put(tone, X + Math.cos(a) * P.r * s, Y + Math.sin(a) * P.r * SQ * s, 1.25 * tn, (.13 + (isH ? .3 : 0) + .62 * Math.exp(-q * 1.7) + glow(ang(a)) * .55) * e); } }
          a = P.a + tw; x = X + Math.cos(a) * P.r * s; y = Y + Math.sin(a) * P.r * SQ * s; var R = Math.max(3.6, P.R * s) * (.3 + .7 * e); if(x < -R * 2 || x > W + R * 2 || y < -R * 2 || y > H + R * 2) return;
          ball(P, x, y, R, X - x, Y - y, e, T, tone, isH, tn);
          if(sw >= 0 && glow(ang(P.a)) > .55 || isH) for(i = 0; i < 64; i++){ a = i / 64 * PI2; q = (T * .8) % 1; rr = R * 1.22 + q * 13; put(1, x + Math.cos(a) * rr, y + Math.sin(a) * rr, 1.6 * tn, (1 - q) * .9); }
        });
      });
      var e1 = ez(bk * 1.3 - .5); if(e1 > 0){
        Wd.moons.forEach(function(m){ ball(m, sx(m.x), sy(m.y), Math.max(2.4, m.R * s), -(m.x - m.ox), -(m.y - m.oy) - 20, e1 * (m.dim || 1), T, m.tone || 0, false, tn); for(i = 0; i < 40; i++){ a = i / 40 * PI2; put(m.tone || 0, sx(m.ox + Math.cos(a) * m.or), sy(m.oy + Math.sin(a) * m.or * .8), 1 * tn, .16 * e1 * (m.dim || 1)); } });
        Wd.lps.forEach(function(p){ x = sx(p[0]); y = sy(p[1]); q = 2.6; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function(o){ put(0, x + o[0] * q, y + o[1] * q, 1.4 * tn, .5 * e1); }); });
        Wd.gates.forEach(function(G){ x = sx(G.x); y = sy(G.y); var R = (G.key ? 21 : 11) * cl(s, .75, 1.6), n = G.key ? 74 : 36, an = G.key ? (G.a || 0) : .35, fl = G.key ? .42 : .55; for(i = 0; i < n; i++){ a = i / n * PI2 + T * .3; var ex = Math.cos(a) * R * fl, ey = Math.sin(a) * R, ca = Math.cos(an), sa = Math.sin(an); put(3, x + ex * ca - ey * sa, y + ex * sa + ey * ca, (G.key ? 1.9 : 1.4) * tn, (G.key ? .95 : .55) * e1); }
          if(G.key) for(i = 0; i < 110; i++){ q = (RAND[i] + T * .3) % 1; a = RAND[i + 300] * PI2 + q * 4; rr = R * (1 - q) * .92; ex = Math.cos(a) * rr * fl; ey = Math.sin(a) * rr; put(i % 4 ? 3 : 1, x + ex * Math.cos(an) - ey * Math.sin(an), y + ex * Math.sin(an) + ey * Math.cos(an), 1.3 * tn, q * .85 * e1); } });
        // le couloir entre deux portails
        var K = Wd.gates.filter(function(G){ return G.key; }); if(K.length > 1){ var TB = Wd.tube || (Wd.tube = tube([K[0].x, K[0].y], K[0].c, [K[1].x, K[1].y], K[1].c)); for(i = 0; i < 520; i++){ q = (RAND[i] + T * .06 * (1 + RAND[i + 500])) % 1; a = RAND[i + 100] * PI2 + q * 9 + T; var ti = Math.min(23, Math.floor(q * 24)), tf = q * 24 - ti, t0 = TB[ti], t1 = TB[ti + 1], dx = t1[0] - t0[0], dy = t1[1] - t0[1], l = Math.hypot(dx, dy) || 1, hx = Math.cos(a) * 12 * cl(s, .6, 1.5), dz = Math.sin(a); put(i % 6 ? 3 : 1, sx(t0[0] + dx * tf) - dy / l * hx, sy(t0[1] + dy * tf) + dx / l * hx, (1.2 + dz * .5) * tn, (.3 - dz * .2) * e1 * Math.min(1, q * 9, (1 - q) * 9)); } }
      }
      if(rt){
        rm = RM ? 1 : ez((now - rt0) / 850); var px = rt.len[rt.len.length - 1] * s, M = Math.round(cl(px / 4.6, 90, 760)), es = k; q = (T * .16) % 1;
        for(i = 0; i <= M; i++){ u = i / M; p = at(rt, u); if(old && rm < 1){ var o = at(old, u); p[0] = o[0] + (p[0] - o[0]) * rm; p[1] = o[1] + (p[1] - o[1]) * rm; } x = sx(p[0]); y = sy(p[1]); if(x < -9 || x > W + 9 || y < -9 || y > H + 9) continue; var lit = u <= es, pu = lit ? Math.max(0, 1 - Math.abs(((u * px / 190 - T * .55) % 1 + 1) % 1 - .5) * 5) : 0;
          put(lit ? 1 : 0, x, y, (lit ? 2.1 + pu * 1.3 : 1.5) * tn, (lit ? .62 + pu * .38 : .34) * e1);
          if(lit && i % 2){ var nn = p[2] + 1.57, w2 = Math.sin(u * px / 17 - T * 3) * 4.2; put(0, x + Math.cos(nn) * w2, y + Math.sin(nn) * w2, 1.5 * tn, .75 * e1); } }
        // le vaisseau : il trace la route, puis la reparcourt tant qu'on la regarde
        if(es >= 1 && !doneAt) doneAt = now; if(es < 1) doneAt = 0; u = es < 1 ? es : RM ? 1 : ((now - doneAt) / 1000 / cl(px / 95, 5, 14)) % 1; p = at(rt, u); if(es >= 1 && rm < 1) p = at(rt, 1);
        if(rm > .5){ x = sx(p[0]); y = sy(p[1]); var Hl = hull(), ca = Math.cos(p[2]), sa = Math.sin(p[2]), sc = 10 * (Wd.ship || 1) * cl(Math.sqrt(s), .85, 1.35), fd = es >= 1 ? Math.min(1, u * 12, (1 - u) * 12) : 1; for(i = 0; i < Hl.length; i++){ var h = Hl[i], f = -h[2], si2 = h[0] * .8 + h[1] * .45; put(1, x + (f * ca - si2 * sa) * sc, y + (f * sa + si2 * ca) * sc, 1.35 * tn, .95 * e1 * fd); }
          for(i = 0; i < 26; i++){ q = (RAND[i] + T * 2) % 1; put(0, x - ca * sc * (1.1 + q * 2.2) + (RAND[i + 60] - .5) * 5 * sa, y - sa * sc * (1.1 + q * 2.2) - (RAND[i + 60] - .5) * 5 * ca, 1.6 * tn, (1 - q) * .9 * fd * e1); } }
      }
      // tout est peint d'un coup, une couleur après l'autre
      if(pn.look === 'neon'){ g.fillStyle = pn.a2; g.globalAlpha = .4; [0, 1, 2].forEach(function(c){ var b = B[c]; for(i = 0; i < b.length; i += 4){ g.globalAlpha = b[i + 3] * .42; g.fillRect(b[i] - b[i + 2] / 2 + 1.4, b[i + 1] - b[i + 2] / 2 + .7, b[i + 2], b[i + 2]); } }); }
      for(var c = 0; c < 6; c++){ var b = B[c], la = -1; g.fillStyle = COL[c]; for(i = 0; i < b.length; i += 4){ a = Math.round(b[i + 3] * 16) / 16; if(a !== la) g.globalAlpha = la = a; q = b[i + 2]; g.fillRect(b[i] - q / 2, b[i + 1] - q / 2, q, q); } }
      if(pn.look === 'bord' && !RM){ var cg = g.createConicGradient ? g.createConicGradient(T * .7 % PI2, W / 2, H / 2) : null; if(cg){ cg.addColorStop(0, 'transparent'); cg.addColorStop(.8, 'transparent'); cg.addColorStop(1, pn.a); g.globalAlpha = .1; g.fillStyle = cg; g.fillRect(0, 0, W, H); } }
      if(pn.look === 'retro') w.CUDots.lines(g, W, H, D); g.globalAlpha = 1;
    }
    /* un astre : éclairé par son soleil, sa nuit reste devinable */
    function ball(P, x, y, R, lx, ly, e, T, tone, isH, tn){
      var l = Math.hypot(lx, ly) || 1; lx /= l; ly /= l; var n = Math.round(cl(R * R * 1.5, 46, P.P.length)), a = T * .12 + (P.spin || 0), ca = Math.cos(a), sa = Math.sin(a), s = cl(R / 17, 1.1, 2) * tn, i;
      for(i = 0; i < n; i++){ var p = P.P[i], X = p[0] * ca + p[2] * sa, Q = -p[0] * sa + p[2] * ca, Y = p[1]; var X2 = X * .95 - Y * .3; Y = X * .3 + Y * .95; if(Q > .04) continue; var li = X2 * lx + Y * ly - Q * .55; li = li < .1 ? .1 : li; put(p[3] === 1 && li > .55 || isH ? 1 : tone, x + X2 * R, y + Y * R, s, (p[3] * li * 1.15 + .05) * e); }
      n = Math.round(cl(R * 2.2, 18, 90)); for(i = 0; i < n; i++){ a = i / n * PI2; li = Math.cos(a) * lx + Math.sin(a) * ly; put(tone, x + Math.cos(a) * R * 1.07, y + Math.sin(a) * R * 1.07, 1.2 * tn, (.14 + .55 * Math.max(0, li)) * e); }
    }
    function kick(){ if(!raf && !dead && seen && !d.hidden) raf = requestAnimationFrame(tick); }
    function tick(now){ raf = 0; if(dead) return; if(!cv.isConnected){ stop(); return; } if(now - last < (w.CUDots.slow ? 31 : 14)){ kick(); return; } last = now; draw(now); if(!RM || Zt) kick(); }
    function lk(){ requestAnimationFrame(function(){ pn = null; kick(); }); } function vis(){ if(!d.hidden) kick(); }
    function stop(){ dead = true; cancelAnimationFrame(raf); if(ro) ro.disconnect(); if(io) io.disconnect(); w.removeEventListener('cu-look', lk); d.removeEventListener('visibilitychange', vis); }
    w.addEventListener('cu-look', lk); d.addEventListener('visibilitychange', vis);
    if(w.ResizeObserver) (ro = new ResizeObserver(kick)).observe(cv); if(w.IntersectionObserver) (io = new IntersectionObserver(function(e){ seen = e[e.length - 1].isIntersecting; kick(); })).observe(cv);
    var me = { world:function(W, keep){ Wd = W; if(!keep) born = 0; kick(); }, view:function(z, ms, cb){ onView = cb || null; if(ms && !RM){ zf = { x:Z.x, y:Z.y, w:Z.w, h:Z.h }; Zt = z; zt0 = performance.now(); zd = ms; } else { Zt = null; Z = { x:z.x, y:z.y, w:z.w, h:z.h }; } kick(); },
      route:function(p){ if(!p){ rt = old = null; return; } var L = [0]; for(var i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); var R = { p:p, len:L }; if(rt && JSON.stringify(rt.p) === JSON.stringify(p)) return; old = rt; rt = R; rt0 = performance.now(); doneAt = 0; kick(); },
      prog:function(v){ k = v; kick(); }, hot:function(v){ hot = String(v || '').toLowerCase(); kick(); }, scan:function(v){ scan = !!v; kick(); }, redraw:kick, stop:stop, get z(){ return Z; }, el:cv };
    return me;
  }

  /* ---------- choisir un lieu sur la carte ---------- */
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function atlas(box, o){
    box.classList.add('st-atlas'); box.innerHTML = '<canvas aria-hidden="true"></canvas><div class="st-pts"></div><div class="st-sys" role="group"></div>';
    var W = plain(), A = scene(box.firstChild), pts = box.children[1], bar = box.children[2], cur = '', cnt = {}, Z0 = null, tm = 0;
    (o.places || []).forEach(function(p){ var k = p.sys + '|' + String(p.ctx || '').toLowerCase(); cnt[k] = (cnt[k] || 0) + 1; cnt[p.sys] = (cnt[p.sys] || 0) + 1; });
    A.world(W); var list = W.sys.filter(function(S){ return o.tour || cnt[S.n]; });
    bar.innerHTML = list.map(function(S){ return '<button type="button" data-st="' + esc(S.n) + '" aria-pressed="false">' + esc(S.n) + '</button>'; }).join('');
    function frame(S){ var r = Math.max(.35, box.offsetHeight / Math.max(1, box.offsetWidth)), wd = Math.max(900, 610 / r); return { x:S.cx - wd / 2, y:S.cy - wd * r / 2 + 14, w:wd, h:wd * r }; }
    function lay(Z){ Z0 = Z; var s = box.offsetWidth / Z.w; [].forEach.call(pts.children, function(b){ b.style.transform = 'translate(' + ((+b.dataset.x - Z.x) * s).toFixed(1) + 'px,' + ((+b.dataset.y - Z.y) * s).toFixed(1) + 'px)'; b.style.setProperty('--r', (+b.dataset.r * s).toFixed(1) + 'px'); }); }
    function show(n, pl){
      var S = list.filter(function(x){ return x.n === n; })[0] || list[0]; if(!S) return; A.hot(pl || '');
      if(S.n !== cur){ var first = !cur; cur = S.n; pts.innerHTML = S.pl.map(function(p, i){ var nm = ORDER[S.n][i], c = cnt[S.n + '|' + p.k] || 0; return '<button type="button" class="st-p' + (UP[p.k] ? ' is-up' : '') + '" data-x="' + p.x + '" data-y="' + p.y + '" data-r="' + p.R + '" data-pl="' + esc(nm) + '"' + (c && !o.tour ? '' : ' disabled') + '><span>' + esc(nm) + (c ? '<small>' + c + '</small>' : '') + '</span></button>'; }).join(''); A.view(frame(S), first ? 0 : 1100, lay); lay(first ? frame(S) : A.z); }
      [].forEach.call(bar.children, function(b){ b.setAttribute('aria-pressed', b.dataset.st === cur); }); [].forEach.call(pts.children, function(b){ b.classList.toggle('is-on', !!pl && b.dataset.pl.toLowerCase() === String(pl).toLowerCase()); });
    }
    box.addEventListener('click', function(e){ var s = e.target.closest('[data-st]'), p = e.target.closest('[data-pl]'); if(s){ show(s.dataset.st); if(o.tour) trip(); } else if(p && o.pick) o.pick(p.dataset.pl, cur); });
    box.addEventListener('pointerover', function(e){ var p = e.target.closest('[data-pl]'); if(p) A.hot(p.dataset.pl); }); box.addEventListener('pointerout', function(e){ if(e.target.closest('[data-pl]')) A.hot((pts.querySelector('.is-on') || { dataset:{} }).dataset.pl); });
    var ro = w.ResizeObserver ? new ResizeObserver(function(){ var S = list.filter(function(x){ return x.n === cur; })[0]; if(S && box.offsetWidth){ var z = frame(S); A.view(z, 0, lay); lay(z); } }) : null; if(ro) ro.observe(box);
    show(o.at && o.at.sys || 'Stanton', o.at && o.at.ctx);
    // visite (page d'accueil) : un trajet dans chaque système, l'un après l'autre
    var t0 = 0, tr = 0, HOPS = { Stanton:[1, 3, 0], Pyro:[5, 2, 3], Nyx:[0, 3, 1] };
    function trip(){
      var S = list.filter(function(x){ return x.n === cur; })[0], h = HOPS[cur].map(function(i){ return S.pl[i]; }), P = [];
      for(var j = 1; j < h.length; j++){ var a = h[j - 1], b = h[j], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, bd = l * .22, mx = (a.x + b.x) / 2 - dy / l * bd, my = (a.y + b.y) / 2 + dx / l * bd; for(var q = 0; q <= 24; q++){ var u = q / 24; P.push([(1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mx + u * u * b.x, (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * my + u * u * b.y]); } }
      A.route(null); A.prog(0); t0 = performance.now() + 1300; A.route(P); if(!tr) tr = requestAnimationFrame(run);
    }
    function run(now){ tr = 0; if(!box.isConnected) return; var v = Math.max(0, Math.min(1, (now - t0) / 5200)); A.prog(w.CUDots.reduced ? 1 : ez(v)); if(now - t0 > 9500 && !w.CUDots.reduced){ var i = list.map(function(x){ return x.n; }).indexOf(cur); show(list[(i + 1) % list.length].n); trip(); return; } tr = setTimeout(function(){ tr = requestAnimationFrame(run); }, v < 1 && !d.hidden ? 0 : 400); }
    if(o.tour){ box.classList.add('is-tour'); trip(); }
    return { show:function(n, p){ clearTimeout(tm); tm = setTimeout(function(){ show(n, p); }, 90); }, scan:function(v){ box.classList.toggle('is-scan', !!v); A.scan(v); }, stop:function(){ if(ro) ro.disconnect(); A.stop(); box.remove(); }, el:box };
  }
  /* petite route de démonstration (film de l'overlay) : lieu a → lieu b de Stanton */
  function demo(cv){ var W = plain(), A = scene(cv), S; W.sys = W.sys.filter(function(x){ return x.n === 'Stanton'; }); S = W.sys[0]; A.world(W); return { at:function(a, b, v){ var p = S.pl[a], q = S.pl[b], P = [], dx = q.x - p.x, dy = q.y - p.y; for(var i = 0; i <= 24; i++){ var u = i / 24, mx = (p.x + q.x) / 2 - dy * .22, my = (p.y + q.y) / 2 + dx * .22; P.push([(1 - u) * (1 - u) * p.x + 2 * (1 - u) * u * mx + u * u * q.x, (1 - u) * (1 - u) * p.y + 2 * (1 - u) * u * my + u * u * q.y]); } var r = cv.offsetHeight / Math.max(1, cv.offsetWidth), wd = Math.max(880, 600 / r); A.view({ x:S.cx - wd / 2, y:S.cy - wd * r / 2, w:wd, h:wd * r }); A.route(P); A.prog(v); }, stop:A.stop }; }
  w.CUStars = { demo:demo, world:world, scene:scene, atlas:atlas, size:size, moonR:MOONR, sphere:sphere, ORDER:ORDER, MAP:MAP, planets:planets, spot:spot, tube:tube, moon:function(n){ return MOON[String(n || '').toLowerCase()] || null; } };
})();
