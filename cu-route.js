/* =====================================================================
   COURIERS UNITED · Routes multi-arrêts (Commerce › Achat-revente)
   Les terminaux ne remplissent presque jamais une soute entière : on compose des routes qui passent par plusieurs
   terminaux pour charger (souvent sur la même lune / planète) puis vendre au meilleur endroit, en limitant les Gm.
   Données : /api/uex?q=multi&from=<terminal> (offres de l'orbite du joueur + 2 voisines, reventes du même système,
   distances UEX d'orbite à orbite). Le calcul se fait ici, dans le navigateur : il suit la soute et le budget à l'instant.
     CURoute.load(from)                       → Promise(graphe)
     CURoute.plan(G, { scu, budget })         → 3 routes au plus : Gain max · Gain / heure · Petit budget
     CURoute.view(el, { G, plans, lang, ship, onTake(plan, info), onEscort(info), isOn(info) }) → { destroy, refresh }
   La carte (SVG) est un schéma du système : planètes et points de Lagrange, lunes des arrêts, route animée.
   Zoom : molette, pincement (téléphone), glisser pour se déplacer, double-clic pour recadrer la route.
   Styles : cu-ds.css, section « ROUTES MULTI-ARRÊTS ».
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window;
  var TX = {
    fr:{ kinds:{ max:'Gain max', ph:'Gain / heure', low:'Petit budget', short:'La plus courte' }, inv:'Investissement', invS:'aUEC à engager', gain:'Plus-value', roi:'{n} du capital',
      trip:'Trajet', jumps:'{n} sauts quantiques', jump1:'1 saut quantique', dur:'Durée estimée', perH:'{n} aUEC / h', hold:'Soute', holdS:'remplie au plus haut',
      sheet:'Feuille de route', stops:'{n} arrêts', start:'Départ', buy:'Achat', sell:'Vente', startBuy:'Départ · achat', here:'ici', sameMoon:'même lune', sameOrb:'même orbite',
      replay:'Rejouer', take:'Prendre cette route', on:'✓ Route en cours', escort:'Demander une escorte', zoomHint:'Molette ou pincement pour zoomer · double-clic pour recadrer',
      legend:{ buy:'Achat', sell:'Vente', start:'Départ' }, min:'min', hShort:'h', soute:'Soute', none:'Aucune route rentable depuis ce lieu pour le moment.', mapL:'Carte du système {s}, route {r}' },
    en:{ kinds:{ max:'Max profit', ph:'Profit / hour', low:'Small budget', short:'Shortest' }, inv:'Investment', invS:'aUEC to commit', gain:'Profit', roi:'{n} of capital',
      trip:'Trip', jumps:'{n} quantum jumps', jump1:'1 quantum jump', dur:'Estimated time', perH:'{n} aUEC / h', hold:'Hold', holdS:'filled at peak',
      sheet:'Route sheet', stops:'{n} stops', start:'Start', buy:'Buy', sell:'Sell', startBuy:'Start · buy', here:'here', sameMoon:'same moon', sameOrb:'same orbit',
      replay:'Replay', take:'Take this route', on:'✓ Current route', escort:'Request an escort', zoomHint:'Scroll or pinch to zoom · double-click to reframe',
      legend:{ buy:'Buy', sell:'Sell', start:'Start' }, min:'min', hShort:'h', soute:'Hold', none:'No profitable route from here right now.', mapL:'Map of the {s} system, route {r}' }
  };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function num(n){ return Math.round(n).toLocaleString('fr-FR').replace(/ | /g, ' '); }
  function mins(m){ m = Math.round(m); return m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') : m + ' min'; }
  function gmTx(g){ return (Math.round(g * 10) / 10).toString().replace('.', ','); }

  /* ------------------------------------------------------------------ données */
  var cache = {};
  function load(from){
    var c = cache[from]; if(c && Date.now() - c.at < 300000) return Promise.resolve(c.g);
    return fetch('/api/uex?q=multi&from=' + from).then(function(r){ return r.json(); }).then(function(j){
      if(!j || !j.ok) throw new Error('uex');
      cache[from] = { at:Date.now(), g:j }; return j;
    });
  }

  /* ------------------------------------------------------------------ calcul des routes */
  // distance (Gm) entre deux orbites : relevé UEX s'il existe, sinon estimation (même planète : ~20 Gm ; sinon d'après l'orbite du joueur)
  function family(n){ return String(n || '').replace(/\s+Lagrange Point \d.*$/i, '').replace(/^Pyro II$/, 'Monox').replace(/^Pyro III$/, 'Bloom').replace(/^Pyro VI$/, 'Terminus').toLowerCase(); }
  function distFn(G){
    var memo = {}, o0 = G.from.orb;
    function known(a, b){ var k = a < b ? a + '-' + b : b + '-' + a; return G.od[k]; }
    return function(a, b){
      if(a === b) return 0;
      var k = a < b ? a + '-' + b : b + '-' + a; if(k in memo) return memo[k];
      var v = known(a, b);
      if(v == null){
        if(family(G.orbits[a]) && family(G.orbits[a]) === family(G.orbits[b])) v = 20;
        else { var da = a === o0 ? 0 : known(a, o0), db = b === o0 ? 0 : known(b, o0); v = da != null && db != null ? Math.max(da, db) * 0.9 + 5 : 45; }
      }
      return (memo[k] = v);
    };
  }
  function atmo(k){ return k === 'city' || k === 'outpost'; }
  // minutes d'un trajet entre deux terminaux : même lieu, même lune, même orbite, ou saut quantique (+ décollage / atterrissage)
  function legMin(A, B, gm){
    if(A.n === B.n) return 1;
    var m = (atmo(A.k) ? 3 : 0) + (atmo(B.k) ? 3 : 0);
    if(A.orb === B.orb) return m + (A.mo && A.mo === B.mo ? 3 : 6);
    return m + 3 + gm / 12;
  }
  var STOP_MIN = 5;   // atterrir, charger / décharger, repartir

  function plan(G, o){
    o = o || {};
    if(G.coms && G.coms.length && Array.isArray(G.coms[0])) G.coms = G.coms.map(function(c){ return c[0]; });
    var scu = Math.max(1, o.scu || 1), budget = o.budget > 0 ? o.budget : Infinity, T = G.terms, D = distFn(G), from = G.from.id;
    var offers = (G.offers || []).map(function(x){ return { o:x[0], d:x[1], c:x[2], po:x[3], pd:x[4], so:x[5] || 0, sd:x[6] || 0 }; }).filter(function(x){ return T[x.o] && T[x.d]; });
    if(!offers.length) return [];
    var cap = function(x){ return Math.min(scu, x.so || scu, x.sd || scu); };
    // terminaux d'achat les plus prometteurs (le point de départ en fait toujours partie s'il vend quelque chose)
    var pot = {}; offers.forEach(function(x){ var v = (x.pd - x.po) * cap(x); pot[x.o] = Math.max(pot[x.o] || 0, v); });
    var buys = Object.keys(pot).map(Number).sort(function(a, b){ return pot[b] - pot[a]; }).slice(0, 7);
    if(pot[from] && buys.indexOf(from) < 0) buys.push(from);
    var subsets = [];
    for(var i = 0; i < buys.length; i++){ subsets.push([buys[i]]);
      for(var j = i + 1; j < buys.length; j++){ subsets.push([buys[i], buys[j]]);
        for(var k = j + 1; k < buys.length; k++) subsets.push([buys[i], buys[j], buys[k]]); } }
    var out = [], seen = {};
    subsets.forEach(function(S){
      var mine = offers.filter(function(x){ return S.indexOf(x.o) !== -1; });
      var dp = {}; mine.forEach(function(x){ dp[x.d] = (dp[x.d] || 0) + (x.pd - x.po) * cap(x); });
      var dests = Object.keys(dp).map(Number).sort(function(a, b){ return dp[b] - dp[a]; }).slice(0, 6), dsets = [];
      for(var a = 0; a < dests.length; a++){ dsets.push([dests[a]]); for(var b = a + 1; b < dests.length; b++) dsets.push([dests[a], dests[b]]); }
      dsets.forEach(function(Dset){
        var p = fill(mine.filter(function(x){ return Dset.indexOf(x.d) !== -1; }), scu, budget);
        if(!p || p.profit <= 0) return;
        var r = route(G, D, p, from); if(!r) return;
        var sig = Math.round(r.profit) + ':' + r.stops.map(function(s){ return s.tid; }).slice().sort().join(',');
        if(seen[sig]) return; seen[sig] = 1;
        out.push(r);
      });
    });
    if(!out.length) return [];
    // 3 routes différentes : gain max, gain par heure, petit budget
    // une route trop proche d'une autre déjà choisie (mêmes achats, même gain à 2 % près) n'apporte rien
    var bset = function(r){ return r.stops.filter(function(s){ return s.buys.length; }).map(function(s){ return s.tid; }).sort().join(','); };
    var twin = function(r){ return pick.some(function(p){ return p === r || (bset(p) === bset(r) && Math.abs(p.profit - r.profit) <= p.profit * 0.02); }); };
    var pick = [], take = function(list, kind){ var x = list.filter(function(r){ return !twin(r); })[0]; if(x){ x.kind = kind; pick.push(x); } };
    take(out.slice().sort(function(a, b){ return b.profit - a.profit; }), 'max');
    take(out.slice().sort(function(a, b){ return b.ph - a.ph; }), 'ph');
    // 3e route : moins de capital engagé ; si le budget borne déjà tout, la plus courte
    var A = pick[0], small = out.filter(function(r){ return r.invest <= A.invest * 0.5; });
    if(small.length) take(small.sort(function(a, b){ return b.profit - a.profit; }), 'low');
    else take(out.slice().sort(function(a, b){ return a.mins - b.mins || b.profit - a.profit; }), 'short');
    return pick;
  }
  // remplit la soute : les meilleures marges par SCU d'abord, sans dépasser stock au départ, demande à l'arrivée, budget
  function fill(list, scu, budget){
    var best = {};
    list.forEach(function(x){ var k = x.o + ':' + x.c; if(!best[k] || x.pd > best[k].pd) best[k] = x; });
    var items = Object.keys(best).map(function(k){ return best[k]; }).sort(function(a, b){ return (b.pd - b.po) - (a.pd - a.po); });
    var left = scu, money = budget, dem = {}, lots = [];
    items.forEach(function(x){
      if(left < 1) return;
      var dk = x.d + ':' + x.c, dl = dem[dk] == null ? (x.sd || Infinity) : dem[dk];
      var q = Math.min(left, x.so || left, dl, Math.floor(money / x.po));
      if(!(q >= 1) || q < Math.min(8, left)) return;   // pas de lots minuscules
      lots.push({ o:x.o, d:x.d, c:x.c, q:q, po:x.po, pd:x.pd });
      left -= q; money -= q * x.po; dem[dk] = dl - q;
    });
    if(!lots.length) return null;
    var inv = 0, rev = 0; lots.forEach(function(l){ inv += l.q * l.po; rev += l.q * l.pd; });
    return { lots:lots, invest:inv, revenue:rev, profit:rev - inv, load:scu - left };
  }
  function perms(a){ if(a.length < 2) return [a.slice()]; var r = []; a.forEach(function(x, i){ perms(a.slice(0, i).concat(a.slice(i + 1))).forEach(function(p){ r.push([x].concat(p)); }); }); return r; }
  // ordre des arrêts : départ → achats → ventes, le moins de minutes possible
  function route(G, D, p, from){
    var T = G.terms, buyT = [], sellT = [];
    p.lots.forEach(function(l){ if(buyT.indexOf(l.o) < 0) buyT.push(l.o); if(sellT.indexOf(l.d) < 0) sellT.push(l.d); });
    var best = null;
    perms(buyT).forEach(function(bo){ perms(sellT).forEach(function(so){
      var seq = (bo[0] === from ? [] : [from]).concat(bo, so), m = 0, gm = 0;
      for(var i = 1; i < seq.length; i++){ var A = T[seq[i - 1]], B = T[seq[i]], g = A.orb === B.orb ? 0 : D(A.orb, B.orb); gm += g; m += legMin(A, B, g) + STOP_MIN; }
      if(!best || m < best.m) best = { seq:seq, m:m, gm:gm, nb:seq.length - so.length };
    }); });
    if(!best) return null;
    var hold = 0, peak = 0, legs = 0, moved = 0, stops = best.seq.map(function(tid, i){
      var A = i ? T[best.seq[i - 1]] : null, B = T[tid], g = A ? (A.orb === B.orb ? 0 : D(A.orb, B.orb)) : 0;
      if(A && g > 0) legs++;
      // les arrêts d'achat d'abord, puis ceux de vente : un même terminal peut apparaître deux fois (départ puis retour)
      var bl = i < best.nb ? p.lots.filter(function(l){ return l.o === tid; }) : [], sl = i >= best.nb ? p.lots.filter(function(l){ return l.d === tid; }) : [];
      if(bl.length || sl.length) moved += bl.concat(sl).reduce(function(a, l){ return a + l.q; }, 0);
      bl.forEach(function(l){ hold += l.q; }); peak = Math.max(peak, hold); sl.forEach(function(l){ hold -= l.q; });
      return { tid:tid, t:B, gm:g, min:A ? legMin(A, B, g) : 0, same:A ? (A.orb === B.orb ? (A.mo && A.mo === B.mo ? 'moon' : 'orb') : '') : '',
        buys:bl.map(function(l){ return { c:G.coms[l.c], q:l.q, p:l.po }; }), sells:sl.map(function(l){ return { c:G.coms[l.c], q:l.q, p:l.pd }; }), hold:hold };
    });
    var tmin = best.m + moved / 500;   // monte-charge : ~1 min pour 500 SCU chargés ou déchargés
    return { stops:stops, invest:p.invest, revenue:p.revenue, profit:p.profit, gm:Math.round(best.gm * 10) / 10, mins:tmin, ph:p.profit / (tmin / 60), peak:peak, legs:legs,
      codes:p.lots.map(function(l){ return G.coms[l.c]; }).filter(function(c, i, a){ return a.indexOf(c) === i; }) };
  }

  /* ------------------------------------------------------------------ carte du système (schéma) */
  var ORDER = { Stanton:['hurston', 'crusader', 'arccorp', 'microtech'], Pyro:['pyro i', 'monox', 'bloom', 'pyro iv', 'pyro v', 'terminus'], Nyx:['nyx i', 'nyx ii', 'delamar', 'nyx iii'] };
  var ANG = [-150, -35, 35, 140, 205, 290];
  var CX = 500, CY = 330, SQ = 0.62;   // centre du schéma, aplatissement (vue de trois quarts)
  function P(r, deg){ var a = deg * Math.PI / 180; return [CX + Math.cos(a) * r, CY + Math.sin(a) * r * SQ]; }
  function layout(G){
    var sys = G.from.sys, fams = [], orbs = G.orbits || {};
    Object.keys(orbs).forEach(function(id){ var n = orbs[id]; if(/gateway/i.test(n) || /station/i.test(n)) return; var f = family(n); if(fams.indexOf(f) < 0) fams.push(f); });
    var order = (ORDER[sys] || []).filter(function(f){ return fams.indexOf(f) !== -1; }).concat(fams.filter(function(f){ return (ORDER[sys] || []).indexOf(f) < 0; }));
    var n = Math.max(order.length, 1), planets = {};
    order.forEach(function(f, i){ var r = 120 + (n > 1 ? i * (250 / (n - 1)) : 120); planets[f] = { r:r, a:ANG[i % ANG.length], name:'' }; });
    var pos = {}, gw = 0, other = 0;
    Object.keys(orbs).forEach(function(id){
      var nme = orbs[id], f = family(nme), pl = planets[f], m = /Lagrange Point (\d)/i.exec(nme);
      if(pl && !m){ pos[id] = P(pl.r, pl.a); if(!pl.name) pl.name = nme; return; }
      if(pl && m){ var L = +m[1], at = L === 1 ? P(pl.r * 0.8, pl.a) : L === 2 ? P(pl.r * 1.2, pl.a) : L === 3 ? P(pl.r, pl.a + 180) : L === 4 ? P(pl.r, pl.a + 60) : P(pl.r, pl.a - 60); pos[id] = at; return; }
      if(/gateway/i.test(nme)){ pos[id] = P(430, -95 + (gw++) * 32); return; }
      pos[id] = P(395, 160 + (other++) * 28);
    });
    return { planets:planets, pos:pos };
  }
  // position d'un terminal : sur sa planète / lune, ou au point de Lagrange de sa station
  function termPos(Lo, T, moonsOf){
    var p = Lo.pos[T.orb]; if(!p) return [CX, CY];
    var nm = (G0.orbits || {})[T.orb] || '';
    if(/Lagrange|Gateway/i.test(nm) || !Lo.planets[family(nm)]) return p;
    if(T.mo){ var ms = moonsOf[T.orb] || [], i = ms.indexOf(T.mo), a = (i * (360 / Math.max(ms.length, 1)) - 70) * Math.PI / 180; return [p[0] + Math.cos(a) * 58, p[1] + Math.sin(a) * 58 * 0.8]; }
    if(T.k === 'station') return [p[0] + 20, p[1] - 16];
    return [p[0] - 4, p[1] + 6];
  }
  var G0 = null;

  /* ------------------------------------------------------------------ vue : 3 cartes, totaux, carte animée, feuille de route */
  function view(el, o){
    var lang = function(){ return o.lang && o.lang() === 'en' ? 'en' : 'fr'; }, L = function(){ return TX[lang()]; };
    var G = o.G, plans = o.plans || [], sel = 0, k = 0, raf = 0, ship = o.ship || { scu:1 };
    var Z = { x:0, y:0, w:1000, h:660 }, AR = 0.66, pinch = null, drag = null, ro = null;   // AR : hauteur / largeur de la carte à l'écran
    G0 = G;
    var Lo = layout(G), moonsOf = {};
    Object.keys(G.terms).forEach(function(id){ var t = G.terms[id]; if(t.mo){ var a = moonsOf[t.orb] = moonsOf[t.orb] || []; if(a.indexOf(t.mo) < 0) a.push(t.mo); } });
    el.classList.add('cu-rt');

    function cardsHtml(){
      var t = L();
      return '<div class="cu-rt-cards" role="tablist">' + plans.map(function(r, i){
        var dots = r.stops.map(function(s, j){ var a = s.buys.length ? 'buy' : s.sells.length ? 'sell' : 'start'; return (j ? '<i class="cu-rt-dash"></i>' : '') + '<i class="cu-rt-dot is-' + a + '"></i>'; }).join('');
        return '<button type="button" role="tab" class="cu-rt-card' + (i === sel ? ' is-on' : '') + '" aria-selected="' + (i === sel) + '" data-rt="' + i + '" style="--i:' + i + '">' +
          '<span class="cu-rt-card-top"><span class="cu-rt-tag">' + esc(t.kinds[r.kind] || '') + '</span><span class="cu-rt-letter">' + 'ABC'[i] + '</span></span>' +
          '<span class="cu-rt-gain">+' + num(r.profit) + '<small>aUEC</small></span>' +
          '<span class="cu-rt-meta"><span><b>' + gmTx(r.gm) + '</b> Gm</span><span><b>' + mins(r.mins) + '</b></span><span><b>' + num(r.ph) + '</b>/h</span></span>' +
          '<span class="cu-rt-dots" aria-hidden="true">' + dots + '</span>' +
          '<span class="cu-rt-fill"><span><span>' + esc(t.soute) + '</span><span>' + Math.round(r.peak / ship.scu * 100) + ' %</span></span><i style="--p:' + Math.min(1, r.peak / ship.scu).toFixed(3) + '"></i></span></button>';
      }).join('') + '</div>';
    }
    function totsHtml(r){
      var t = L();
      return '<div class="cu-rt-tot">' +
        '<div><small>' + esc(t.inv) + '</small><b>' + num(r.invest) + '</b><em>' + esc(t.invS) + '</em></div>' +
        '<div><small>' + esc(t.gain) + '</small><b class="ok">+' + num(r.profit) + '</b><em>' + esc(t.roi.replace('{n}', '+' + Math.round(r.profit / r.invest * 100) + ' %')) + '</em></div>' +
        '<div><small>' + esc(t.trip) + '</small><b>' + gmTx(r.gm) + ' Gm</b><em>' + esc(r.legs === 1 ? t.jump1 : t.jumps.replace('{n}', r.legs)) + '</em></div>' +
        '<div><small>' + esc(t.dur) + '</small><b>' + mins(r.mins) + '</b><em>' + esc(t.perH.replace('{n}', num(r.ph))) + '</em></div>' +
        '<div><small>' + esc(t.hold) + '</small><b>' + Math.round(r.peak / ship.scu * 100) + ' %</b><em>' + num(r.peak) + ' / ' + num(ship.scu) + ' SCU</em></div></div>';
    }
    function sheetHtml(r){
      var t = L();
      return '<div class="cu-rt-sheet"><div class="cu-rt-sheet-h"><span>' + esc(t.sheet) + '</span><small>' + esc(t.stops.replace('{n}', r.stops.length)) + '</small></div><ol class="cu-rt-steps">' +
        r.stops.map(function(s, j){
          var a = s.buys.length ? 'buy' : s.sells.length ? 'sell' : 'start', act = a === 'buy' ? (j === 0 ? t.startBuy : t.buy) : a === 'sell' ? t.sell : t.start;
          var dist = j === 0 ? t.here : s.same === 'moon' ? t.sameMoon : s.same === 'orb' ? t.sameOrb : '+' + gmTx(s.gm) + ' Gm';
          var where = [s.t.mo, s.t.pl || (G.orbits[s.t.orb] || '')].filter(Boolean).filter(function(v, i, x){ return x.indexOf(v) === i && v !== s.t.n; }).join(' · ');
          var goods = s.buys.map(function(g){ return '<div class="cu-rt-good"><b>' + esc(g.c) + '</b><span>' + num(g.q) + ' SCU × ' + num(g.p) + '</span><em>−' + num(g.q * g.p) + '</em></div>'; })
            .concat(s.sells.map(function(g){ return '<div class="cu-rt-good is-sell"><b>' + esc(g.c) + '</b><span>' + num(g.q) + ' SCU × ' + num(g.p) + '</span><em>+' + num(g.q * g.p) + '</em></div>'; })).join('');
          return '<li class="cu-rt-step is-' + a + '" data-step="' + j + '"><span class="cu-rt-n"><span>' + (j + 1) + '</span></span><div>' +
            '<div class="cu-rt-st-top"><span class="cu-rt-act">' + esc(act) + '</span><span class="cu-rt-gm' + (s.same ? ' is-same' : '') + '">' + esc(dist) + (j && !s.same ? '' : '') + '</span></div>' +
            '<p class="cu-rt-place">' + esc(s.t.n) + (where ? '<small>' + esc(where) + '</small>' : '') + '</p>' +
            (goods ? '<div class="cu-rt-goods">' + goods + '</div>' : '') +
            (goods ? '<div class="cu-rt-hold"><span>' + esc(t.soute) + '</span><i style="--p:' + Math.min(1, s.hold / ship.scu).toFixed(3) + '"></i><span>' + num(s.hold) + ' / ' + num(ship.scu) + '</span></div>' : '') + '</div></li>';
        }).join('') + '</ol></div>';
    }
    // carte : textes et traits gardent la même taille à l'écran quel que soit le zoom
    function mapSvg(r){
      // s : unités de la carte par pixel écran, pour que textes et traits gardent leur taille quel que soit le zoom
      var t = L(), s = Z.w / pxW, html = '', pts = r.stops.map(function(st){ return termPos(Lo, st.t, moonsOf); });
      html += '<defs><radialGradient id="cuRtSun"><stop offset="0" stop-color="#ffd28a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd28a" stop-opacity="0"/></radialGradient></defs>';
      html += '<circle cx="' + CX + '" cy="' + CY + '" r="' + 40 + '" fill="url(#cuRtSun)" opacity=".35"/><circle cx="' + CX + '" cy="' + CY + '" r="' + 9 + '" fill="#ffd28a"/>';
      Object.keys(Lo.planets).forEach(function(f){ var pl = Lo.planets[f]; html += '<ellipse class="cu-rt-orbit" cx="' + CX + '" cy="' + CY + '" rx="' + pl.r + '" ry="' + (pl.r * SQ) + '" style="stroke-width:' + s + 'px"/>'; });
      html += '<text class="cu-rt-sys" x="' + CX + '" y="' + (CY + 26 * s + 14) + '" text-anchor="middle" style="font-size:' + (10 * s) + 'px">' + esc(G.from.sys) + '</text>';
      Object.keys(G.orbits).forEach(function(id){
        var nm = G.orbits[id], p = Lo.pos[id]; if(!p) return;
        var lp = /Lagrange Point (\d)/i.exec(nm);
        if(lp) html += '<path class="cu-rt-lp" d="M' + p[0] + ' ' + (p[1] - 3 * s) + 'l' + (3 * s) + ' ' + (3 * s) + 'l' + (-3 * s) + ' ' + (3 * s) + 'l' + (-3 * s) + ' ' + (-3 * s) + 'z"/>';
        else if(/gateway/i.test(nm)) html += '<circle class="cu-rt-gw" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (6 * s) + '" style="stroke-width:' + (1.2 * s) + 'px"/><text class="cu-rt-lbl" x="' + p[0] + '" y="' + (p[1] + 18 * s) + '" text-anchor="middle" style="font-size:' + (9 * s) + 'px">' + esc(nm.replace(/\s*\(.*\)/, '')) + '</text>';
        else if(Lo.planets[family(nm)]){
          html += '<circle class="cu-rt-pl" cx="' + p[0] + '" cy="' + p[1] + '" r="' + 16 + '" style="stroke-width:' + s + 'px"/><text class="cu-rt-big" x="' + p[0] + '" y="' + (p[1] - 16 - 8 * s) + '" text-anchor="middle" style="font-size:' + (11 * s) + 'px">' + esc(nm) + '</text>';
          (moonsOf[id] || []).forEach(function(m, i){ var a = (i * (360 / moonsOf[id].length) - 70) * Math.PI / 180, mx = p[0] + Math.cos(a) * 58, my = p[1] + Math.sin(a) * 58 * 0.8;
            var used = r.stops.some(function(st){ return st.t.orb == id && st.t.mo === m; });   // l'étiquette de l'arrêt suffit
            html += '<circle class="cu-rt-moon" cx="' + mx + '" cy="' + my + '" r="7" style="stroke-width:' + s + 'px"/>' + (used ? '' : '<text class="cu-rt-lbl" x="' + mx + '" y="' + (my + 7 + 11 * s) + '" text-anchor="middle" style="font-size:' + (9 * s) + 'px">' + esc(m) + '</text>'); });
        }
      });
      // tracé : un arc doux par saut (échantillonné pour placer le vaisseau)
      var samp = [pts[0]], at = [0];
      for(var j = 1; j < pts.length; j++){
        var a = pts[j - 1], b = pts[j], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, bend = Math.min(70, len * 0.2), mx = (a[0] + b[0]) / 2 - dy / len * bend, my = (a[1] + b[1]) / 2 + dx / len * bend;
        for(var u = 1; u <= 24; u++){ var q = u / 24; samp.push([(1 - q) * (1 - q) * a[0] + 2 * (1 - q) * q * mx + q * q * b[0], (1 - q) * (1 - q) * a[1] + 2 * (1 - q) * q * my + q * q * b[1]]); }
        at.push(samp.length - 1);
      }
      geo = { samp:samp, at:at, len:[0] };
      for(var i2 = 1; i2 < samp.length; i2++) geo.len.push(geo.len[i2 - 1] + Math.hypot(samp[i2][0] - samp[i2 - 1][0], samp[i2][1] - samp[i2 - 1][1]));
      var dd = 'M' + samp.map(function(p){ return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
      html += '<path class="cu-rt-route-bg" d="' + dd + '" style="stroke-width:' + (1.5 * s) + 'px;stroke-dasharray:' + (3 * s) + ' ' + (5 * s) + '"/>';
      html += '<path class="cu-rt-route" data-route d="' + dd + '" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" style="stroke-width:' + (2.4 * s) + 'px"/>';
      // étiquettes : on décale vers le bas celles qui se chevauchent (arrêts sur la même lune / orbite), avec un trait de rappel
      var placed = [];
      r.stops.forEach(function(st, j){
        var p = pts[j], a = st.buys.length ? 'buy' : st.sells.length ? 'sell' : 'start', right = p[0] >= CX - 40;
        var nm = pxW < 520 && st.t.n.length > 18 ? st.t.n.slice(0, 17) + '…' : st.t.n;
        var lbl = (j + 1) + ' · ' + nm, sub = (a === 'buy' ? t.legend.buy : a === 'sell' ? t.legend.sell : t.legend.start).toUpperCase();
        var ly = p[1], hit = true, guard = 0;
        while(hit && guard++ < 12){ hit = placed.some(function(q){ return q.r === right && Math.abs(q.x - p[0]) < 190 * s && Math.abs(q.y - ly) < 30 * s; }); if(hit) ly += 30 * s; }
        placed.push({ x:p[0], y:ly, r:right });
        var dy = (ly - p[1]) / s;
        if(dy) html += '<path class="cu-rt-lead" d="M' + p[0] + ' ' + p[1] + 'L' + (p[0] + (right ? 10 : -10) * s) + ' ' + (ly) + '" style="stroke-width:' + s + 'px"/>';
        html += '<g class="cu-rt-stop is-' + a + '" data-stop="' + j + '" opacity=".3">' +
          '<circle class="cu-rt-ping" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (7 * s) + '" style="stroke-width:' + (1.5 * s) + 'px"/>' +
          '<rect x="' + (p[0] - 6 * s) + '" y="' + (p[1] - 6 * s) + '" width="' + (12 * s) + '" height="' + (12 * s) + '" transform="rotate(45 ' + p[0] + ' ' + p[1] + ')" style="stroke-width:' + (1.5 * s) + 'px"/>' +
          '<text class="cu-rt-sl" x="' + (p[0] + (right ? 14 : -14) * s) + '" y="' + (p[1] + (dy + 4) * s) + '" text-anchor="' + (right ? 'start' : 'end') + '" style="font-size:' + (12 * s) + 'px">' + esc(lbl) + '</text>' +
          '<text class="cu-rt-ss" x="' + (p[0] + (right ? 14 : -14) * s) + '" y="' + (p[1] + (dy + 16) * s) + '" text-anchor="' + (right ? 'start' : 'end') + '" style="font-size:' + (9.5 * s) + 'px">' + esc(sub) + '</text></g>';
      });
      html += '<g class="cu-rt-ship" data-ship><path d="M' + (9 * s) + ' 0 L' + (-6 * s) + ' ' + (-5.5 * s) + ' L' + (-3 * s) + ' 0 L' + (-6 * s) + ' ' + (5.5 * s) + ' Z" style="stroke-width:' + s + 'px"/></g>';
      return '<svg viewBox="' + Z.x.toFixed(1) + ' ' + Z.y.toFixed(1) + ' ' + Z.w.toFixed(1) + ' ' + Z.h.toFixed(1) + '" role="img" aria-label="' + esc(t.mapL.replace('{s}', G.from.sys).replace('{r}', 'ABC'[sel])) + '">' + html + '</svg>';
    }
    var geo = null, pxW = 700;

    function fit(r){
      var pts = r.stops.map(function(st){ return termPos(Lo, st.t, moonsOf); }), xs = pts.map(function(p){ return p[0]; }), ys = pts.map(function(p){ return p[1]; });
      var x0 = Math.min.apply(null, xs) - 260, x1 = Math.max.apply(null, xs) + 260, y0 = Math.min.apply(null, ys) - 90, y1 = Math.max.apply(null, ys) + 60 + r.stops.length * 22;
      var wd = Math.max(x1 - x0, 380), ht = Math.max(y1 - y0, 250), ratio = 1 / AR;
      if(wd / ht > ratio) ht = wd / ratio; else wd = ht * ratio;
      if(wd > 1000){ wd = 1000; ht = wd * AR; }
      Z = clampZ({ x:(x0 + x1) / 2 - wd / 2, y:(y0 + y1) / 2 - ht / 2, w:wd, h:ht });
    }
    function clampZ(z){ z.w = Math.max(160, Math.min(1000, z.w)); z.h = z.w * AR; z.x = Math.max(-260, Math.min(1260 - z.w, z.x)); z.y = Math.max(-160, Math.min(820 - z.h, z.y)); return z; }

    function render(){
      var r = plans[sel], t = L();
      if(!r){ el.innerHTML = '<p class="ds-fn-msg">' + esc(t.none) + '</p>'; return; }
      var on = o.isOn ? o.isOn(info(r)) : false;
      el.innerHTML = cardsHtml() + totsHtml(r) +
        '<div class="cu-rt-main"><div class="cu-rt-map" data-map>' + mapSvg(r) +
          '<div class="cu-rt-map-hd"><span>' + 'ABC'[sel] + ' · <b>' + esc(t.kinds[r.kind] || '') + '</b></span><span>' + gmTx(r.gm) + ' Gm · ' + esc(t.stops.replace('{n}', r.stops.length)) + '</span></div>' +
          '<div class="cu-rt-legend"><span><i class="cu-rt-dot is-buy"></i>' + esc(t.legend.buy) + '</span><span><i class="cu-rt-dot is-sell"></i>' + esc(t.legend.sell) + '</span><span><i class="cu-rt-dot is-start"></i>' + esc(t.legend.start) + '</span></div>' +
          '<p class="cu-rt-hint">' + esc(t.zoomHint) + '</p>' +
          '<button type="button" class="cu-rt-replay" data-replay><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7-4.5z"/></svg>' + esc(t.replay) + '</button></div>' +
        sheetHtml(r) + '</div>' +
        '<div class="cu-rt-acts"><button type="button" class="' + (on ? 'btn-secondary is-on' : 'btn-primary') + '" data-rt-take aria-pressed="' + on + '">' + esc(on ? t.on : t.take) + '</button>' +
        (o.onEscort ? '<button type="button" class="mk-link" data-rt-escort>' + esc(t.escort) + '</button>' : '') + '</div>';
      bindMap();
      paint();
    }
    function redrawMap(){ var box = el.querySelector('[data-map]'), old = box && box.querySelector('svg'); if(!old) return; var tmp = d.createElement('div'); tmp.innerHTML = mapSvg(plans[sel]); box.replaceChild(tmp.firstChild, old); paint(); }
    // avancement de l'animation : tracé, vaisseau, arrêts et feuille de route
    function paint(){
      var r = plans[sel]; if(!r || !geo) return;
      var e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, total = geo.len[geo.len.length - 1] || 1, want = e * total, i = 1;
      while(i < geo.len.length - 1 && geo.len[i] < want) i++;
      var a = geo.samp[i - 1], b = geo.samp[i] || a, f = (want - geo.len[i - 1]) / ((geo.len[i] - geo.len[i - 1]) || 1);
      var x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      var path = el.querySelector('[data-route]'); if(path) path.setAttribute('stroke-dashoffset', (1 - e).toFixed(4));
      var sh = el.querySelector('[data-ship]'); if(sh) sh.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
      var reached = 0; geo.at.forEach(function(ix, j){ if(geo.len[ix] <= want + 0.5) reached = j; });
      [].forEach.call(el.querySelectorAll('[data-stop]'), function(g){ var j = +g.getAttribute('data-stop'); g.setAttribute('opacity', j <= reached ? '1' : '.3'); g.classList.toggle('is-done', j <= reached); g.classList.toggle('is-now', j === reached && k < 1); });
      [].forEach.call(el.querySelectorAll('[data-step]'), function(li){ var j = +li.getAttribute('data-step'); li.classList.toggle('is-done', j < reached || k >= 1); li.classList.toggle('is-now', j === reached && k < 1); });
    }
    function play(){
      cancelAnimationFrame(raf);
      var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(reduce){ k = 1; paint(); return; }
      k = 0; var t0 = performance.now(), D = 1800 + plans[sel].stops.length * 750;
      (function tick(now){ if(!el.isConnected) return; k = Math.min(1, (now - t0) / D); paint(); if(k < 1) raf = requestAnimationFrame(tick); })(t0);
    }
    function pickRoute(i){ sel = i; fit(plans[sel]); render(); play(); }

    // zoom : molette (vers le curseur), pincement à deux doigts, glisser pour se déplacer, double-clic pour recadrer la route
    function bindMap(){
      var box = el.querySelector('[data-map]'); if(!box) return;
      var measure = function(){
        var cw = box.clientWidth, ch = box.clientHeight; if(!cw || !ch) return;
        var ar = ch / cw, arCh = Math.abs(ar - AR) > 0.02;
        if(arCh){ AR = ar; fit(plans[sel]); }
        if(arCh || Math.abs(cw - pxW) > 4){ pxW = cw; redrawMap(); }
      };
      measure();
      if(w.ResizeObserver){ if(ro) ro.disconnect(); ro = new ResizeObserver(measure); ro.observe(box); }
      var pt = function(cx, cy){ var b = box.querySelector('svg').getBoundingClientRect(); return [Z.x + (cx - b.left) / b.width * Z.w, Z.y + (cy - b.top) / b.height * Z.h, b]; };
      var zoomAt = function(f, cx, cy){ var p = pt(cx, cy), nw = Math.max(160, Math.min(1000, Z.w / f)), fx = (p[0] - Z.x) / Z.w, fy = (p[1] - Z.y) / Z.h; Z = clampZ({ x:p[0] - fx * nw, y:p[1] - fy * nw * AR, w:nw, h:nw * AR }); redrawMap(); };
      box.addEventListener('wheel', function(e){ e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0018)), e.clientX, e.clientY); box.classList.add('is-used'); }, { passive:false });
      var ptrs = {};
      box.addEventListener('pointerdown', function(e){ if(e.target.closest('button')) return; ptrs[e.pointerId] = [e.clientX, e.clientY]; try{ box.setPointerCapture(e.pointerId); }catch(err){}
        var ids = Object.keys(ptrs); if(ids.length === 2){ var A = ptrs[ids[0]], B = ptrs[ids[1]]; pinch = { d:Math.hypot(A[0] - B[0], A[1] - B[1]), z:Object.assign({}, Z) }; drag = null; }
        else drag = { x:e.clientX, y:e.clientY, z:Object.assign({}, Z), w:box.getBoundingClientRect().width };
        box.classList.add('is-grab'); });
      box.addEventListener('pointermove', function(e){ if(!ptrs[e.pointerId]) return; ptrs[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(ptrs);
        if(pinch && ids.length === 2){ var A = ptrs[ids[0]], B = ptrs[ids[1]], dd = Math.hypot(A[0] - B[0], A[1] - B[1]); Z = Object.assign({}, pinch.z); zoomAt(dd / pinch.d, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2); box.classList.add('is-used'); return; }
        if(drag){ var sc = drag.z.w / drag.w; Z = clampZ({ x:drag.z.x - (e.clientX - drag.x) * sc, y:drag.z.y - (e.clientY - drag.y) * sc, w:drag.z.w, h:drag.z.h }); var sv = box.querySelector('svg'); sv.setAttribute('viewBox', Z.x.toFixed(1) + ' ' + Z.y.toFixed(1) + ' ' + Z.w.toFixed(1) + ' ' + Z.h.toFixed(1)); } });
      var up = function(e){ delete ptrs[e.pointerId]; if(Object.keys(ptrs).length < 2) pinch = null; if(!Object.keys(ptrs).length){ drag = null; box.classList.remove('is-grab'); } };
      box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
      box.addEventListener('dblclick', function(e){ if(e.target.closest('button')) return; fit(plans[sel]); redrawMap(); });
    }
    function info(r){
      var last = r.stops[r.stops.length - 1], first = r.stops[0];
      return { kind:'trade', tid:+last.tid, terminal:last.t.t || last.t.n, place:last.t.n, loc:last.t.pl || '', sys:G.from.sys, min:Math.round(r.mins), gm:Math.round(r.gm),
        price:0, buy:0, qty:r.peak, total:r.profit, crates:null, commodity:r.codes.join(', '), code:r.codes.length > 2 ? r.codes.length + (lang() === 'en' ? ' goods' : ' ressources') : r.codes.join(' + '),
        from:first.t.n, via:r.stops.slice(1, -1).map(function(s){ return s.t.n; }).join(' → ') || null, multi:1, at:Date.now() };
    }
    el.addEventListener('click', function(e){
      var c = e.target.closest('[data-rt]'); if(c){ var i = +c.getAttribute('data-rt'); if(i !== sel) pickRoute(i); else play(); return; }
      if(e.target.closest('[data-replay]')){ play(); return; }
      if(e.target.closest('[data-rt-take]') && o.onTake){ o.onTake(info(plans[sel])); return; }
      if(e.target.closest('[data-rt-escort]') && o.onEscort){ o.onEscort(info(plans[sel])); }
    });
    if(plans.length) fit(plans[0]);
    render(); play();
    return { destroy:function(){ cancelAnimationFrame(raf); if(ro) ro.disconnect(); el.innerHTML = ''; }, refresh:function(){ var keep = k; render(); k = keep; paint(); }, info:function(){ return plans[sel] ? info(plans[sel]) : null; } };
  }

  w.CURoute = { load:load, plan:plan, view:view, _layout:layout };
})();
