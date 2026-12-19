/* =====================================================================
   COURIERS UNITED · Routes multi-arrêts (Commerce › Achat-revente)
   Les terminaux ne remplissent presque jamais une soute entière : on compose des routes qui passent par plusieurs
   terminaux pour charger (souvent sur la même lune / planète) puis vendre au meilleur endroit, en limitant les Gm.
   Données :
     /api/uex?q=multi&from=<terminal> : offres de l'orbite du joueur + 2 voisines, reventes du même système, distances UEX d'orbite à orbite ;
     /api/uex?q=far&from=<terminal>   : pour chaque système relié par un portail, ce qui s'y achète et s'y revend (+ ce qu'on peut
                                        acheter ici pour le revendre là-bas) : la route « qui vaut le voyage ».
   Le serveur garde toujours les offres du haut du classement UEX (score, ROI) en plus des plus grosses marges.
   Le calcul se fait ici, dans le navigateur : il suit la soute et le budget à l'instant.
     CURoute.load(from) / CURoute.loadFar(from)   → Promise(graphe) / Promise({ far:[graphes] })
     CURoute.plan(G, { scu, budget }, far)        → 3 routes au plus : Gain max · Gain / heure · Petit budget (ou La plus courte),
                                                    la 3e devient « Vaut le voyage » quand un autre système rapporte nettement plus
     CURoute.view(el, { plans, lang, ship, onTake(info), onEscort(info), isOn(info) }) → { destroy, refresh, update(plans) }
   La carte (SVG) est un schéma du ou des systèmes : planètes et points de Lagrange, lunes des arrêts, portails, route animée
   (puis un flux continu le long du tracé). Zoom : molette, pincement (téléphone), glisser, double-clic pour recadrer.
   Styles : cu-ds.css, section « ROUTES MULTI-ARRÊTS ».
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window;
  var TX = {
    fr:{ kinds:{ here:'Sur place', near:'Près d\'ici', max:'Gain max', ph:'Gain / heure', bulk:'Gros chargement', low:'Petit budget', short:'La plus courte', far:'Vaut le voyage' }, inv:'Investissement', invS:'aUEC à engager', gain:'Plus-value', roi:'{n} du capital',
      trip:'Trajet', jumps:'{n} sauts quantiques', jump1:'1 saut quantique', gate:' + portail', dur:'Durée estimée', perH:'{n} aUEC / h', hold:'Soute', holdS:'remplie au plus haut',
      sheet:'Feuille de route', stops:'{n} arrêts', start:'Départ', buy:'Achat', sell:'Vente', startBuy:'Départ · achat', sellBuy:'Vente · achat', via:'+{n} arrêts', via1:'+1 arrêt', perHs:'Par heure', here:'ici', sameMoon:'même lune', sameOrb:'même orbite',
      replay:'Rejouer', take:'Prendre cette route', on:'✓ Route en cours', escort:'Demander une escorte', zoomHint:'Molette ou pincement pour zoomer · double-clic pour recadrer',
      legend:{ buy:'Achat', sell:'Vente', start:'Départ' }, min:'min', hShort:'h', soute:'Soute', none:'Aucune route rentable depuis ce lieu pour le moment.', mapL:'Carte du système {s}, route {r}',
      gateTo:'Portail → {s}', farMore:'+{n} % vs ici' },
    en:{ kinds:{ here:'Right here', near:'Close by', max:'Max profit', ph:'Profit / hour', bulk:'Bulk haul', low:'Small budget', short:'Shortest', far:'Worth the trip' }, inv:'Investment', invS:'aUEC to commit', gain:'Profit', roi:'{n} of capital',
      trip:'Trip', jumps:'{n} quantum jumps', jump1:'1 quantum jump', gate:' + gateway', dur:'Estimated time', perH:'{n} aUEC / h', hold:'Hold', holdS:'filled at peak',
      sheet:'Route sheet', stops:'{n} stops', start:'Start', buy:'Buy', sell:'Sell', startBuy:'Start · buy', sellBuy:'Sell · buy', via:'+{n} stops', via1:'+1 stop', perHs:'Per hour', here:'here', sameMoon:'same moon', sameOrb:'same orbit',
      replay:'Replay', take:'Take this route', on:'✓ Current route', escort:'Request an escort', zoomHint:'Scroll or pinch to zoom · double-click to reframe',
      legend:{ buy:'Buy', sell:'Sell', start:'Start' }, min:'min', hShort:'h', soute:'Hold', none:'No profitable route from here right now.', mapL:'Map of the {s} system, route {r}',
      gateTo:'Gateway → {s}', farMore:'+{n} % vs here' }
  };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function num(n){ return Math.round(n).toLocaleString('fr-FR').replace(/ | /g, ' '); }
  function mins(m){ m = Math.round(m); return m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') : m + ' min'; }
  function big(n){ return n >= 1e6 ? (Math.round(n / 1e4) / 100).toLocaleString('fr-FR') + ' M' : n >= 1e4 ? Math.round(n / 1e3) + ' K' : num(n); }
  var PATH_SEG = '<svg viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5H198"/></svg>';
  function gmTx(g){ return (Math.round(g * 10) / 10).toString().replace('.', ','); }

  /* ------------------------------------------------------------------ données */
  var cache = {}, farCache = {};
  function getJ(u){ return fetch(u).then(function(r){ return r.json(); }).then(function(j){ if(!j || !j.ok) throw new Error('uex'); return j; }); }
  function load(from){
    var c = cache[from]; if(c && Date.now() - c.at < 300000) return loadClaims().then(function(){ return c.g; });
    return Promise.all([getJ('/api/uex?q=multi&from=' + from), loadClaims()]).then(function(a){ var j = a[0]; if(!j.partial) cache[from] = { at:Date.now(), g:j }; return j; });
  }

  /* ------------------------------------------------------------------ routes prises par les autres membres (sql/2026-12-14-trade-claims.sql)
     Prendre une route note ses achats 90 min (trade_claim_set) ; le calcul retire du stock ce que les autres ont déjà pris
     (trade_claims_recent : totaux par terminal et ressource, sans nom). « Terminer » efface. Sans compte ou sans la table : rien. */
  var CL = { map:{}, at:0, p:null };
  function sbc(){ try{ /* global sb */ if(typeof sb !== 'undefined' && sb && sb.rpc) return sb; }catch(e){} return null; }
  function loadClaims(){
    var c = sbc(); if(!c) return Promise.resolve(CL.map);
    if(Date.now() - CL.at < 90000) return Promise.resolve(CL.map);
    if(CL.p) return CL.p;
    CL.p = Promise.resolve(c.rpc('trade_claims_recent')).then(function(r){
      var m = {}; ((r && r.data) || []).forEach(function(x){ m[x.terminal_id + ':' + x.commodity] = +x.scu || 0; });
      CL.map = m; CL.at = Date.now(); CL.p = null; return m;
    }, function(){ CL.at = Date.now(); CL.p = null; return CL.map; });
    return CL.p;
  }
  function setClaims(info){
    var c = sbc(); if(!c) return;
    var rows = [];
    if(info && info.plan && info.plan.stops) info.plan.stops.forEach(function(s){ (s.buys || []).forEach(function(g){ if(rows.length < 12) rows.push({ t:+s.tid, c:g.c, q:g.q }); }); });
    Promise.resolve(c.rpc('trade_claim_set', { p_rows:rows })).then(function(){}, function(){});
  }
  // route prise / terminée (site, dashboard, overlay) : on note ou on efface ses achats
  // (une route simple ou « Terminer » efface les achats notés)
  w.addEventListener('cu-sell-route', function(e){ setClaims(e.detail); });
  function loadFar(from){
    var c = farCache[from]; if(c && Date.now() - c.at < 600000) return c.p;
    var p = getJ('/api/uex?q=far&from=' + from).then(function(j){ if(j.partial) delete farCache[from]; return j; }, function(e){ delete farCache[from]; throw e; });   // réponse incomplète : on redemandera
    farCache[from] = { at:Date.now(), p:p }; return p;
  }
  // graphe prêt à l'emploi : noms des ressources, systèmes des orbites, offres en objets
  function prep(G, from){
    if(G._ok) return G;
    if(G.coms && G.coms.length && Array.isArray(G.coms[0])) G.coms = G.coms.map(function(c){ return c[0]; });
    if(from && !G.from) G.from = from;
    G.osys = G.osys || {};
    G._sys = function(orb){ return G.osys[orb] || G.from.sys; };
    G._offers = (G.offers || []).map(function(x){ return { o:x[0], d:x[1], c:x[2], po:x[3], pd:x[4], so:x[5] || 0, sd:x[6] || 0, crowd:x[8] || 0, depth:x[9] || 0 }; })
      .filter(function(x){ return G.terms[x.o] && G.terms[x.d]; });
    Object.keys(G.terms).forEach(function(id){ var t = G.terms[id]; if(!t.sys) t.sys = G._sys(t.orb); });
    G._ok = 1;
    return G;
  }

  /* ------------------------------------------------------------------ calcul des routes */
  // distance (Gm) entre deux orbites : relevé UEX s'il existe, sinon estimation (même planète : ~20 Gm ; sinon d'après une orbite de référence).
  // D'un système à l'autre : jusqu'au portail, puis du portail d'arrivée à l'orbite (la traversée elle-même se compte en minutes).
  function family(n){ return String(n || '').replace(/\s+Lagrange Point \d.*$/i, '').replace(/^Pyro II$/, 'Monox').replace(/^Pyro III$/, 'Bloom').replace(/^Pyro VI$/, 'Terminus').toLowerCase(); }
  function distFn(G){
    var memo = {};
    function known(a, b){ var k = a < b ? a + '-' + b : b + '-' + a; return G.od[k]; }
    function ref(sys){ return sys === G.from.sys ? G.from.orb : G.gwT; }
    function one(a, b){
      if(a === b) return 0;
      var k = a < b ? a + '-' + b : b + '-' + a; if(k in memo) return memo[k];
      var v = known(a, b);
      if(v == null){
        var o0 = ref(G._sys(a));
        if(family(G.orbits[a]) && family(G.orbits[a]) === family(G.orbits[b])) v = 20;
        else { var da = a === o0 ? 0 : known(a, o0), db = b === o0 ? 0 : known(b, o0); v = da != null && db != null ? Math.max(da, db) * 0.9 + 5 : 45; }
      }
      return (memo[k] = v);
    }
    return function(a, b){
      var sa = G._sys(a), sb = G._sys(b);
      if(sa === sb || !G.gwH || !G.gwT) return one(a, b);
      var ga = sa === G.from.sys ? G.gwH : G.gwT, gb = sb === G.from.sys ? G.gwH : G.gwT;
      return one(a, ga) + one(gb, b);
    };
  }
  function atmo(k){ return k === 'city' || k === 'outpost'; }
  var JUMP_MIN = 15;   // rejoindre le portail, le traverser, ressortir de l'autre côté
  // minutes d'un trajet entre deux terminaux : même lieu, même lune, même orbite, saut quantique (+ décollage / atterrissage), portail
  function legMin(A, B, gm){
    if(A.n === B.n && A.sys === B.sys) return 1;
    var m = (atmo(A.k) ? 3 : 0) + (atmo(B.k) ? 3 : 0);
    if(A.sys !== B.sys) return m + 6 + gm / 12 + JUMP_MIN;
    if(A.orb === B.orb) return m + (A.mo && A.mo === B.mo ? 3 : 6);
    return m + 3 + gm / 12;
  }
  var STOP_MIN = 5;   // atterrir, charger / décharger, repartir

  // toutes les routes candidates d'un graphe : jusqu'à 3 terminaux d'achat (parmi les 7 meilleurs) et 2 de vente (parmi les 6 meilleurs)
  // Voyage (autre système) : on y prend des risques (joueurs qui campent les terminaux au sol, surtout à Pyro), donc
  //   · 3 arrêts au plus dans l'autre système (2 achats au plus) ;
  //   · au moins un achat ou une vente dans une station spatiale (pas que des terminaux au sol) ;
  //   · dans un système dangereux, chaque arrêt doit rapporter au moins 300 000 aUEC, sinon il ne vaut pas le risque.
  var DANGER = { Pyro:1 }, FAR_STOPS = 3, FAR_MIN = 300000;
  function farOk(G, p){
    var T = G.terms, home = G.from.sys, per = {};
    p.lots.forEach(function(l){ var v = l.q * (l.pd - l.po); [l.o, l.d].forEach(function(id){ if(T[id].sys !== home) per[id] = (per[id] || 0) + v; }); });
    var ids = Object.keys(per);
    if(!ids.length || ids.length > FAR_STOPS) return false;
    if(!ids.some(function(id){ return T[id].k === 'station'; })) return false;
    return !ids.some(function(id){ return DANGER[T[id].sys] && per[id] < FAR_MIN; });
  }
  function candidates(G, o){
    var scu = Math.max(1, o.scu || 1), budget = o.budget > 0 ? o.budget : Infinity, D = distFn(G), from = G.from.id, offers = G._offers, isFar = !!(G.sys && G.sys !== G.from.sys);
    // ce que d'autres membres viennent de prendre (routes en cours) : déjà parti du stock
    if(!o.claims) o.claims = CL.map;
    if(o.claims) offers = offers.map(function(x){ var c = o.claims[x.o + ':' + G.coms[x.c]]; if(!c) return x; var y = Object.assign({}, x); y.so = x.so - c; return y; }).filter(function(x){ return x.so > 0; });
    if(!offers.length || !G.terms[from]) return [];
    var cap = function(x){ return Math.min(scu, x.so || scu, x.sd || scu); };
    var pot = {}; offers.forEach(function(x){ var v = (x.pd - x.po) * cap(x); pot[x.o] = Math.max(pot[x.o] || 0, v); });
    var ranked = Object.keys(pot).map(Number).sort(function(a, b){ return pot[b] - pot[a]; }), buys = ranked.slice(0, 7);
    // voyage : les meilleures stations spatiales sont toujours dans le lot
    if(isFar) ranked.filter(function(id){ return G.terms[id].k === 'station'; }).slice(0, 3).forEach(function(id){ if(buys.indexOf(id) < 0) buys.push(id); });
    if(pot[from] && buys.indexOf(from) < 0) buys.push(from);
    var subsets = [];
    for(var i = 0; i < buys.length; i++){ subsets.push([buys[i]]);
      for(var j = i + 1; j < buys.length; j++){ subsets.push([buys[i], buys[j]]);
        if(!isFar) for(var k = j + 1; k < buys.length; k++) subsets.push([buys[i], buys[j], buys[k]]); } }
    var out = [], seen = {};
    subsets.forEach(function(S){
      var mine = offers.filter(function(x){ return S.indexOf(x.o) !== -1; });
      var dp = {}; mine.forEach(function(x){ dp[x.d] = (dp[x.d] || 0) + (x.pd - x.po) * cap(x); });
      var dests = Object.keys(dp).map(Number).sort(function(a, b){ return dp[b] - dp[a]; }).slice(0, 6), dsets = [];
      for(var a = 0; a < dests.length; a++){ dsets.push([dests[a]]); for(var b = a + 1; b < dests.length; b++) dsets.push([dests[a], dests[b]]); }
      dsets.forEach(function(Dset){
        var p = fill(mine.filter(function(x){ return Dset.indexOf(x.d) !== -1; }), scu, budget);
        if(!p || p.profit <= 0) return;
        if(isFar && !farOk(G, p)) return;
        var r = route(G, D, p, from); if(!r) return;
        if(seen[r.sig]) return; seen[r.sig] = 1;
        out.push(r);
      });
    });
    return out;
  }
  // « Gros chargement » : une seule ressource, un achat et une vente (2 arrêts au plus), le plus gros gain ; revendre en station
  // spatiale compte plus (déchargement plus simple et plus sûr). Fait pour les grosses soutes.
  function bulk(G, o){
    var scu = Math.max(1, o.scu || 1), budget = o.budget > 0 ? o.budget : Infinity, D = distFn(G), from = G.from.id, out = [], isFar = !!(G.sys && G.sys !== G.from.sys);
    if(!G.terms[from]) return out;
    G._offers.forEach(function(x){
      var so = x.so - ((o.claims || {})[x.o + ':' + G.coms[x.c]] || 0);
      var q = Math.min(scu, so > 0 ? so : 0, x.sd || scu, Math.floor(budget / x.po));
      if(!(q >= 8)) return;
      var p = { lots:[{ o:x.o, d:x.d, c:x.c, q:q, po:x.po, pd:x.pd, crowd:x.crowd }], invest:q * x.po, revenue:q * x.pd, profit:q * (x.pd - x.po), load:q };
      if(isFar && !farOk(G, p)) return;   // passer par un autre système : mêmes règles de sécurité que « Vaut le voyage »
      var r = route(G, D, p, from); if(!r) return;
      if(isFar && !r.far) return;
      r.bulkScore = r.adj * (G.terms[x.d].k === 'station' ? 1 : 0.85);
      out.push(r);
    });
    return out.sort(function(a, b){ return b.bulkScore - a.bulkScore; });
  }
  function plan(G, o, far){
    o = o || {};
    var out = G ? candidates(prep(G), o) : [];
    // 3 routes différentes : près d'ici (achat là où on est, sinon dans le même système, le meilleur gain à l'heure),
    // gros chargement (1 ressource, 2 arrêts), petit budget
    // une route trop proche d'une autre déjà choisie (mêmes achats, même gain à 2 % près) n'apporte rien
    var bset = function(r){ return r.stops.filter(function(s){ return s.buys.length; }).map(function(s){ return s.t.sys + s.tid; }).sort().join(','); };
    var pick = [], twin = function(r){ return pick.some(function(p){ return p === r || (bset(p) === bset(r) && Math.abs(p.profit - r.profit) <= p.profit * 0.02); }); };
    var take = function(list, kind){ var x = list.filter(function(r){ return !twin(r); })[0]; if(x){ x.kind = kind; pick.push(x); } return x; };
    if(out.length){
      // garantir une opportunité là où on se trouve, sans voyager loin : on achète sur place, sinon le plus vite rentable du système
      var home = out.filter(function(r){ return !r.far; });
      var here = home.filter(function(r){ return r.stops[0] && r.stops[0].buys && r.stops[0].buys.length; });
      var near = (here.length ? here : home).slice().sort(function(a, b){ return b.ph - a.ph || a.mins - b.mins; });
      var n0 = take(near, here.length ? 'here' : 'near');
      if(!n0) take(out.slice().sort(function(a, b){ return b.adj - a.adj; }), 'max');
      // y compris en passant par un autre système (achat ou vente là-bas), si ça rapporte plus
      var bl = bulk(G, o);
      (far || []).forEach(function(FG){ if(FG && FG.offers && FG.offers.length) bl = bl.concat(bulk(prep(FG, G.from), o)); });
      take(bl.sort(function(a, b){ return b.bulkScore - a.bulkScore; }), 'bulk');
      // 3e route : moins de capital engagé ; si le budget borne déjà tout, la plus courte
      var A = out.slice().sort(function(a, b){ return b.adj - a.adj; })[0], small = out.filter(function(r){ return r.invest <= A.invest * 0.5; });
      if(small.length) take(small.sort(function(a, b){ return b.adj - a.adj; }), 'low');
      else take(out.slice().sort(function(a, b){ return a.mins - b.mins || b.profit - a.profit; }), 'short');
    }
    // un autre système rapporte nettement plus (comme les meilleures routes de UEX, souvent à Pyro) : au moins une route « qui vaut le voyage »
    var fl = [];
    (far || []).forEach(function(FG){ if(!FG || !FG.offers || !FG.offers.length) return;
      FG = prep(FG, G && G.from); candidates(FG, o).forEach(function(r){ if(r.far) fl.push(r); }); });
    if(fl.length){
      var bestF = fl.filter(function(r){ return !twin(r) && !pick.some(function(p){ return p.sig === r.sig; }); }).sort(function(a, b){ return b.adj - a.adj; })[0] || fl.slice().sort(function(a, b){ return b.adj - a.adj; })[0];
      var here = pick.filter(function(r){ return !r.far; });   // on compare aux routes qui restent dans le système
      var mx = here.length ? Math.max.apply(null, here.map(function(r){ return r.profit; })) : 0, mph = here.length ? Math.max.apply(null, here.map(function(r){ return r.ph; })) : 0;
      if(!pick.length || bestF.profit > mx * 1.15 || bestF.ph > mph * 1.05){
        bestF.kind = 'far'; bestF.more = mx ? Math.round((bestF.profit / mx - 1) * 100) : 0;
        if(pick.length >= 3) pick[2] = bestF; else pick.push(bestF);
        // peu de choses ici : on complète avec d'autres voyages, d'abord vers un autre système que le premier
        if(pick.length < 3) take(fl.filter(function(r){ return r.far !== bestF.far; }).sort(function(a, b){ return b.profit - a.profit; }), 'far');
        if(pick.length < 3) take(fl.slice().sort(function(a, b){ return b.ph - a.ph; }), 'far');
        if(pick.length < 3) take(fl.slice().sort(function(a, b){ return b.profit / b.invest - a.profit / a.invest; }), 'far');
      }
    }
    return pick;
  }
  // remplit la soute : les meilleures marges par SCU d'abord, sans dépasser stock au départ, demande à l'arrivée, budget
  function fill(list, scu, budget){
    var best = {};
    list.forEach(function(x){ var k = x.o + ':' + x.c; if(!best[k] || x.pd > best[k].pd) best[k] = x; });
    // les meilleures marges d'abord ; une route que tout le monde fait (crowd) passe après
    var items = Object.keys(best).map(function(k){ return best[k]; }).sort(function(a, b){ return (b.pd - b.po) * (b.crowd ? 0.7 : 1) - (a.pd - a.po) * (a.crowd ? 0.7 : 1); });
    var left = scu, money = budget, dem = {}, lots = [];
    items.forEach(function(x){
      if(left < 1) return;
      var dk = x.d + ':' + x.c, dl = dem[dk] == null ? (x.sd || Infinity) : dem[dk];
      var q = Math.min(left, x.so || left, dl, Math.floor(money / x.po));
      if(!(q >= 1) || q < Math.min(8, left)) return;   // pas de lots minuscules
      lots.push({ o:x.o, d:x.d, c:x.c, q:q, po:x.po, pd:x.pd, crowd:x.crowd });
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
      for(var i = 1; i < seq.length; i++){ var A = T[seq[i - 1]], B = T[seq[i]], g = A.orb === B.orb && A.sys === B.sys ? 0 : D(A.orb, B.orb); gm += g; m += legMin(A, B, g) + STOP_MIN; }
      if(!best || m < best.m) best = { seq:seq, m:m, gm:gm, nb:seq.length - so.length };
    }); });
    if(!best) return null;
    var hold = 0, peak = 0, legs = 0, moved = 0, gates = 0, farSys = '', stops = best.seq.map(function(tid, i){
      var A = i ? T[best.seq[i - 1]] : null, B = T[tid], cross = !!(A && A.sys !== B.sys), g = A ? (A.orb === B.orb && !cross ? 0 : D(A.orb, B.orb)) : 0;
      if(A && g > 0) legs += cross ? 2 : 1;
      if(cross){ gates++; if(B.sys !== G.from.sys) farSys = B.sys; }
      // les arrêts d'achat d'abord, puis ceux de vente : un même terminal peut apparaître deux fois (départ puis retour)
      var bl = i < best.nb ? p.lots.filter(function(l){ return l.o === tid; }) : [], sl = i >= best.nb ? p.lots.filter(function(l){ return l.d === tid; }) : [];
      if(bl.length || sl.length) moved += bl.concat(sl).reduce(function(a, l){ return a + l.q; }, 0);
      bl.forEach(function(l){ hold += l.q; }); peak = Math.max(peak, hold); sl.forEach(function(l){ hold -= l.q; });
      return { tid:tid, t:B, gm:g, min:A ? legMin(A, B, g) : 0, cross:cross, same:A && !cross ? (A.orb === B.orb ? (A.mo && A.mo === B.mo ? 'moon' : 'orb') : '') : '',
        buys:bl.map(function(l){ return { c:G.coms[l.c], q:l.q, p:l.po }; }), sells:sl.map(function(l){ return { c:G.coms[l.c], q:l.q, p:l.pd }; }), hold:hold };
    });
    // acheter puis vendre au même terminal (dernier achat = première vente) : un seul arrêt
    stops = stops.reduce(function(acc, st){ var prev = acc[acc.length - 1];
      if(prev && prev.tid === st.tid && !st.cross){ prev.buys = prev.buys.concat(st.buys); prev.sells = prev.sells.concat(st.sells); prev.hold = st.hold; return acc; }
      acc.push(st); return acc; }, []);
    var tmin = best.m + moved / 500;   // monte-charge : ~1 min pour 500 SCU chargés ou déchargés
    // pour classer : la part de gain qui vient de routes « que tout le monde fait » compte 30 % de moins
    var adj = p.profit - 0.3 * p.lots.reduce(function(a, l){ return a + (l.crowd ? l.q * (l.pd - l.po) : 0); }, 0);
    return { G:G, stops:stops, invest:p.invest, revenue:p.revenue, profit:p.profit, gm:Math.round(best.gm * 10) / 10, mins:tmin, ph:p.profit / (tmin / 60), adj:adj, phAdj:adj / (tmin / 60), peak:peak, legs:legs,
      gates:gates, far:farSys,
      sig:Math.round(p.profit) + ':' + best.seq.map(function(id){ return T[id].sys + id; }).join('>'),
      codes:p.lots.map(function(l){ return G.coms[l.c]; }).filter(function(c, i, a){ return a.indexOf(c) === i; }) };
  }

  /* ------------------------------------------------------------------ carte : un schéma par système (côte à côte pour un voyage) */
  var ORDER = { Stanton:['hurston', 'crusader', 'arccorp', 'microtech'], Pyro:['pyro i', 'monox', 'bloom', 'pyro iv', 'pyro v', 'terminus'], Nyx:['nyx i', 'nyx ii', 'delamar', 'nyx iii'] };
  var ANG = [-150, -35, 35, 140, 205, 290];
  var CY = 330, SQ = 0.62, GAP = 1250, VGAP = 900;   // centre vertical, aplatissement (vue de trois quarts), écart entre deux systèmes (côte à côte / l'un sous l'autre)
  function P(cx, r, deg, cy){ var a = deg * Math.PI / 180; return [cx + Math.cos(a) * r, (cy == null ? CY : cy) + Math.sin(a) * r * SQ]; }
  // vert : carte haute (téléphone) → le système d'arrivée se place sous celui de départ
  function layout(G, vert){
    var home = G.from.sys, list = [home].concat(G.sys && G.sys !== home ? [G.sys] : []), orbs = G.orbits || {}, out = { sys:[], pos:{}, planets:{}, moons:{} };
    list.forEach(function(sys, si){
      var cx = vert ? 500 : 500 + si * GAP, cy = vert ? CY + si * VGAP : CY, fams = [], ids = Object.keys(orbs).filter(function(id){ return G._sys(+id) === sys; });
      ids.forEach(function(id){ var n = orbs[id]; if(/gateway/i.test(n) || /station/i.test(n)) return; var f = family(n); if(fams.indexOf(f) < 0) fams.push(f); });
      var order = (ORDER[sys] || []).filter(function(f){ return fams.indexOf(f) !== -1; }).concat(fams.filter(function(f){ return (ORDER[sys] || []).indexOf(f) < 0; }));
      var n = Math.max(order.length, 1), planets = {};
      order.forEach(function(f, i){ var r = 120 + (n > 1 ? i * (250 / (n - 1)) : 120); planets[f] = { r:r, a:ANG[i % ANG.length] }; });
      var gw = 0, other = 0;
      out.sys.push({ n:sys, cx:cx, cy:cy, planets:planets });
      var toOther = vert ? (si ? -90 : 90) : (si ? 180 : 0);   // le portail du voyage fait face à l'autre système
      ids.forEach(function(id){
        var nme = orbs[id], f = family(nme), pl = planets[f], m = /Lagrange Point (\d)/i.exec(nme);
        if(pl && !m){ out.pos[id] = P(cx, pl.r, pl.a, cy); out.planets[id] = 1; return; }
        if(pl && m){ var L = +m[1]; out.pos[id] = L === 1 ? P(cx, pl.r * 0.8, pl.a, cy) : L === 2 ? P(cx, pl.r * 1.2, pl.a, cy) : L === 3 ? P(cx, pl.r, pl.a + 180, cy) : L === 4 ? P(cx, pl.r, pl.a + 60, cy) : P(cx, pl.r, pl.a - 60, cy); return; }
        if(/gateway/i.test(nme)){
          // le portail vers l'autre système du voyage fait face à ce système
          if(list.length > 1 && (+id === G.gwH || +id === G.gwT)) out.pos[id] = P(cx, 440, toOther, cy);
          else out.pos[id] = P(cx, 440, (vert ? 160 : -100) + (gw++) * 30, cy);
          return;
        }
        out.pos[id] = P(cx, 395, 150 + (other++) * 26, cy);
      });
    });
    out.x0 = -260; out.x1 = 1260 + (vert ? 0 : (list.length - 1) * GAP);
    out.y0 = -160; out.y1 = 820 + (vert ? (list.length - 1) * VGAP : 0);
    Object.keys(G.terms).forEach(function(id){ var t = G.terms[id]; if(t.mo){ var a = out.moons[t.orb] = out.moons[t.orb] || []; if(a.indexOf(t.mo) < 0) a.push(t.mo); } });
    return out;
  }
  // position d'un terminal : sur sa planète / lune, ou au point de Lagrange / à la station
  function termPos(G, Lo, T){
    var p = Lo.pos[T.orb]; if(!p){ var s0 = Lo.sys.filter(function(x){ return x.n === T.sys; })[0]; return [s0 ? s0.cx : 500, s0 ? s0.cy : CY]; }
    if(!Lo.planets[T.orb]) return p;
    if(T.mo){ var ms = Lo.moons[T.orb] || [], i = ms.indexOf(T.mo), a = (i * (360 / Math.max(ms.length, 1)) - 70) * Math.PI / 180; return [p[0] + Math.cos(a) * 58, p[1] + Math.sin(a) * 58 * 0.8]; }
    if(T.k === 'station') return [p[0] + 20, p[1] - 16];
    return [p[0] - 4, p[1] + 6];
  }
  // étoiles du fond : toujours les mêmes (graine fixe), sur une zone bien plus grande que la carte (une carte haute montre du ciel en plus) ;
  // seules celles du cadre visible sont dessinées
  var STARS = (function(){ var s = 7, r = function(){ s = (s * 16807) % 2147483647; return s / 2147483647; }, a = []; for(var i = 0; i < 1100; i++) a.push([r() * 3800 - 750, r() * 3900 - 1350, r(), r()]); return a; })();

  /* ------------------------------------------------------------------ route en cours : de quoi la redessiner ailleurs (dashboard)
     snap(r) → objet simple (gardé avec la route en cours, localStorage) · restore(snap) → route prête pour view(el, { plans:[r], single:true }) */
  function snap(r, scu){
    var G = r.G, terms = {}; r.stops.forEach(function(s){ terms[s.tid] = s.t; });
    return { v:1, scu:scu, kind:r.kind, far:r.far, invest:r.invest, profit:r.profit, gm:r.gm, mins:r.mins, ph:r.ph, peak:r.peak, legs:r.legs, gates:r.gates, sig:r.sig, codes:r.codes,
      stops:r.stops.map(function(s){ return { tid:s.tid, gm:s.gm, cross:s.cross, same:s.same, buys:s.buys, sells:s.sells, hold:s.hold }; }),
      G:{ from:G.from, sys:G.sys || '', gwH:G.gwH || 0, gwT:G.gwT || 0, orbits:G.orbits, osys:G.osys || {}, od:{}, terms:terms, coms:[], offers:[] } };
  }
  function restore(p){
    if(!p || p.v !== 1 || !p.G || !p.stops) return null;
    var G = prep(JSON.parse(JSON.stringify(p.G))), r = {};
    Object.keys(p).forEach(function(k){ if(k !== 'G' && k !== 'stops') r[k] = p[k]; });
    r.G = G; r.stops = p.stops.map(function(s){ var x = Object.assign({}, s); x.t = G.terms[s.tid]; return x; }).filter(function(s){ return s.t; });
    return r.stops.length ? r : null;
  }

  /* ------------------------------------------------------------------ vue : 3 cartes, totaux, carte animée, feuille de route
     single:true → une seule route, sans cartes ni bouton (route en cours sur le dashboard) */
  function view(el, o){
    var lang = function(){ return o.lang && o.lang() === 'en' ? 'en' : 'fr'; }, L = function(){ return TX[lang()]; };
    var plans = o.plans || [], sel = 0, k = 0, raf = 0, ship = o.ship || { scu:1 }, fresh = {};
    var Z = { x:0, y:0, w:1000, h:660 }, AR = 0.66, pinch = null, drag = null, ro = null;   // AR : hauteur / largeur de la carte à l'écran
    var geo = null, pxW = 700, Lo = null, LoG = null, LoV = null;
    var cam = null;   // caméra de l'apparition : suit le vaisseau de près, puis recule jusqu'à la vue de tout le trajet
    el.classList.add('cu-rt');
    function lay(r){ var v = AR > 0.85; if(LoG !== r.G || LoV !== v){ LoG = r.G; LoV = v; Lo = layout(r.G, v); } return Lo; }

    // les 3 routes : les cartes de résultat du funnel (.ds-fn-rc), comme « Où vendre » ; la carte choisie prend le style « meilleure »
    function cardsHtml(count){
      var t = L();
      return '<div class="ds-fn-res cu-rt-res" role="tablist">' + plans.map(function(r, i){
        var last = r.stops[r.stops.length - 1], mid = r.stops.length - 2;
        var path = '<div class="ds-fn-path' + (mid > 0 ? ' is-3' : '') + '"><span title="' + esc(r.stops[0].t.n) + '">' + esc(r.stops[0].t.n) + '</span>' + PATH_SEG +
          (mid > 0 ? '<b>' + esc((mid === 1 ? t.via1 : t.via).replace('{n}', mid)) + '</b>' + PATH_SEG : '') + '<span title="' + esc(last.t.n) + '">' + esc(last.t.n) + '</span></div>';
        var K = w.CUKit && w.CUKit.tag ? w.CUKit.tag : function(x){ return '<span class="ds-tag">' + x + '</span>'; };
        return '<article class="ds-fn-rc cu-rt-rc' + (i === sel ? ' is-best' : '') + (fresh[r.sig] ? ' is-new' : '') + '" role="tab" tabindex="0" aria-selected="' + (i === sel) + '" data-rt="' + i + '" style="--i:' + i + '">' +
          '<header><span class="ds-fn-rank">0' + (i + 1) + '</span><b>' + esc(t.kinds[r.kind] || '') + '</b>' + (r.far ? K(esc(t.gateTo.replace('{s}', r.far)), 'info') : '') + '</header>' +
          path +
          '<div class="ds-fn-gain"><b>+<span data-fn-n="' + Math.round(r.profit) + '">' + (count ? '0' : num(r.profit)) + '</span></b><small>aUEC' + (r.far && r.more > 0 ? ' · ' + esc(t.farMore.replace('{n}', r.more)) : '') + '</small></div>' +
          '<dl class="ds-fn-facts"><div><dt>' + esc(t.dur) + '</dt><dd>≈ ' + mins(r.mins) + '</dd></div><div><dt>' + esc(t.perHs) + '</dt><dd>' + big(r.ph) + '</dd></div></dl></article>';
      }).join('') + '</div>';
    }
    // résumé de la route choisie : mêmes chiffres clés que les cartes (.ds-fn-facts), en 4 colonnes
    function statsHtml(r){
      var t = L();
      return '<dl class="ds-fn-facts cu-rt-facts">' +
        '<div><dt>' + esc(t.inv) + '</dt><dd>' + num(r.invest) + '</dd></div>' +
        '<div><dt>' + esc(t.gain) + '</dt><dd class="is-ok">+' + num(r.profit) + ' <small>+' + Math.round(r.profit / r.invest * 100) + ' %</small></dd></div>' +
        '<div><dt>' + esc(t.trip) + '</dt><dd>' + gmTx(r.gm) + ' Gm <small>' + esc((r.legs === 1 ? t.jump1 : t.jumps.replace('{n}', r.legs)) + (r.gates ? t.gate : '')) + '</small></dd></div>' +
        '<div><dt>' + esc(t.hold) + '</dt><dd>' + num(r.peak) + ' <small>/ ' + num(ship.scu) + ' SCU</small></dd></div></dl>';
    }
    // feuille de route : une ligne par arrêt, numéro du funnel (.ds-fn-rank), action en étiquette (.ds-tag), marchandises en dessous
    function sheetHtml(r){
      var t = L(), G = r.G, K = w.CUKit && w.CUKit.tag ? w.CUKit.tag : function(x){ return '<span class="ds-tag">' + x + '</span>'; };
      return '<ol class="cu-rt-steps">' +
        r.stops.map(function(s, j){
          var tags = (j === 0 ? K(esc(t.start)) : '') + (s.buys.length ? K(esc(t.buy), 'accent') : '') + (s.sells.length ? K(esc(t.sell), 'ok') : '');
          var dist = j === 0 ? t.here : s.same === 'moon' ? t.sameMoon : s.same === 'orb' ? t.sameOrb : '+' + gmTx(s.gm) + ' Gm';
          var where = [s.t.mo, s.t.pl || (G.orbits[s.t.orb] || '')].filter(Boolean).filter(function(v, i, x){ return x.indexOf(v) === i && v !== s.t.n; }).join(' · ');
          if(r.far) where = [where, s.t.sys].filter(Boolean).join(' · ');
          var goods = s.buys.map(function(g){ return '<li><b>' + esc(g.c) + '</b><span>' + num(g.q) + ' SCU × ' + num(g.p) + '</span><em>−' + num(g.q * g.p) + '</em></li>'; })
            .concat(s.sells.map(function(g){ return '<li class="is-sell"><b>' + esc(g.c) + '</b><span>' + num(g.q) + ' SCU × ' + num(g.p) + '</span><em>+' + num(g.q * g.p) + '</em></li>'; })).join('');
          return (s.cross ? '<li class="cu-rt-gate" data-gate="' + j + '">' + K(esc(t.gateTo.replace('{s}', s.t.sys)), 'info') + '</li>' : '') +
            '<li class="cu-rt-step" data-step="' + j + '"><span class="ds-fn-rank">' + (j < 9 ? '0' : '') + (j + 1) + '</span><div>' +
            '<div class="cu-rt-st-top"><b>' + esc(s.t.n) + '</b><span>' + esc(dist) + '</span></div>' +
            '<div class="cu-rt-st-sub">' + tags + (where ? '<small>' + esc(where) + '</small>' : '') + '</div>' +
            (goods ? '<ul class="cu-rt-goods">' + goods + '</ul><p class="cu-rt-hold">' + esc(t.soute) + ' <b>' + num(s.hold) + '</b> / ' + num(ship.scu) + '</p>' : '') + '</div></li>';
        }).join('') + '</ol>';
    }
    // points de passage d'une route : chaque arrêt, et les deux portails quand on change de système
    function waypoints(r){
      var G = r.G, Lo = lay(r), pts = [], at = [];
      r.stops.forEach(function(st, j){
        if(st.cross){ var prev = r.stops[j - 1].t, g1 = prev.sys === G.from.sys ? G.gwH : G.gwT, g2 = st.t.sys === G.from.sys ? G.gwH : G.gwT;
          if(Lo.pos[g1]) pts.push({ p:Lo.pos[g1], gate:1 }); if(Lo.pos[g2]) pts.push({ p:Lo.pos[g2], gate:2 }); }
        at.push(pts.length); pts.push({ p:termPos(G, Lo, st.t) });
      });
      return { pts:pts, at:at };
    }
    // carte : textes et traits gardent la même taille à l'écran quel que soit le zoom
    function mapSvg(r){
      // s : unités de la carte par pixel écran
      var t = L(), G = r.G, Lo = lay(r), s = Z.w / pxW, html = '', wp = waypoints(r), pts = r.stops.map(function(st){ return termPos(G, Lo, st.t); });
      html += '<defs><radialGradient id="cuRtSun"><stop offset="0" stop-color="#ffd28a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd28a" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="cuRtNeb"><stop offset="0" class="cu-rt-neb0"/><stop offset=".55" class="cu-rt-neb1"/><stop offset="1" class="cu-rt-neb2"/></radialGradient></defs>';
      // fond : nébuleuse douce autour de chaque soleil, champ d'étoiles
      Lo.sys.forEach(function(S){ html += '<ellipse cx="' + S.cx + '" cy="' + S.cy + '" rx="580" ry="400" fill="url(#cuRtNeb)"/>'; });
      var vx0 = Z.x - 20, vx1 = Z.x + Z.w + 20, vy0 = Z.y - 20, vy1 = Z.y + Z.h + 20;
      html += '<g class="cu-rt-stars">' + STARS.filter(function(st){ return st[0] > vx0 && st[0] < vx1 && st[1] > vy0 && st[1] < vy1; }).map(function(st){ return '<circle cx="' + st[0].toFixed(0) + '" cy="' + st[1].toFixed(0) + '" r="' + ((0.5 + st[2] * 1.1) * s).toFixed(2) + '" opacity="' + (0.2 + st[3] * 0.55).toFixed(2) + '"' + (st[3] > 0.86 ? ' class="is-tw" style="animation-delay:' + (st[2] * 4).toFixed(2) + 's"' : '') + '/>'; }).join('') + '</g>';
      Lo.sys.forEach(function(S){
        html += '<circle cx="' + S.cx + '" cy="' + S.cy + '" r="40" fill="url(#cuRtSun)" opacity=".35"/><circle cx="' + S.cx + '" cy="' + S.cy + '" r="9" fill="#ffd28a"/>';
        Object.keys(S.planets).forEach(function(f){ var pl = S.planets[f]; html += '<ellipse class="cu-rt-orbit" cx="' + S.cx + '" cy="' + S.cy + '" rx="' + pl.r + '" ry="' + (pl.r * SQ) + '" style="stroke-width:' + s + 'px"/>'; });
        html += '<text class="cu-rt-sys" x="' + S.cx + '" y="' + (S.cy + 26 * s + 14) + '" text-anchor="middle" style="font-size:' + (10 * s) + 'px">' + esc(S.n) + '</text>';
      });
      if(Lo.sys.length > 1 && Lo.pos[G.gwH] && Lo.pos[G.gwT]){   // le couloir du portail entre les deux systèmes
        var a0 = Lo.pos[G.gwH], b0 = Lo.pos[G.gwT];
        html += '<path class="cu-rt-tunnel" d="M' + a0[0] + ' ' + a0[1] + ' L' + b0[0] + ' ' + b0[1] + '" style="stroke-width:' + (14 * s) + 'px"/>';
      }
      Object.keys(G.orbits).forEach(function(id){
        var nm = G.orbits[id], p = Lo.pos[id]; if(!p) return;
        if(/Lagrange Point (\d)/i.test(nm)) html += '<path class="cu-rt-lp" d="M' + p[0] + ' ' + (p[1] - 3 * s) + 'l' + (3 * s) + ' ' + (3 * s) + 'l' + (-3 * s) + ' ' + (3 * s) + 'l' + (-3 * s) + ' ' + (-3 * s) + 'z"/>';
        else if(/gateway/i.test(nm)){ var key = Lo.sys.length > 1 && (+id === G.gwH || +id === G.gwT);
          html += '<circle class="cu-rt-gw' + (key ? ' is-key' : '') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + ((key ? 9 : 6) * s) + '" style="stroke-width:' + (1.2 * s) + 'px"/><text class="cu-rt-lbl' + (key ? ' is-key' : '') + '" x="' + p[0] + '" y="' + (p[1] + (key ? 22 : 18) * s) + '" text-anchor="middle" style="font-size:' + (9 * s) + 'px">' + esc(nm.replace(/\s*\(.*\)/, '')) + '</text>'; }
        else if(Lo.planets[id]){
          html += '<circle class="cu-rt-pl" cx="' + p[0] + '" cy="' + p[1] + '" r="16" style="stroke-width:' + s + 'px"/><text class="cu-rt-big" x="' + p[0] + '" y="' + (p[1] - 16 - 8 * s) + '" text-anchor="middle" style="font-size:' + (11 * s) + 'px">' + esc(nm) + '</text>';
          (Lo.moons[id] || []).forEach(function(m, i){ var a = (i * (360 / Lo.moons[id].length) - 70) * Math.PI / 180, mx = p[0] + Math.cos(a) * 58, my = p[1] + Math.sin(a) * 58 * 0.8;
            var used = r.stops.some(function(st){ return st.t.orb == id && st.t.mo === m; });   // l'étiquette de l'arrêt suffit
            html += '<circle class="cu-rt-moon" cx="' + mx + '" cy="' + my + '" r="7" style="stroke-width:' + s + 'px"/>' + (used ? '' : '<text class="cu-rt-lbl" x="' + mx + '" y="' + (my + 7 + 11 * s) + '" text-anchor="middle" style="font-size:' + (9 * s) + 'px">' + esc(m) + '</text>'); });
        }
      });
      // tracé : un arc doux par saut (échantillonné pour placer le vaisseau), droit dans le couloir du portail
      var P0 = wp.pts, samp = [P0[0].p], at = [0];
      for(var j = 1; j < P0.length; j++){
        var a = P0[j - 1].p, b = P0[j].p, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, bend = P0[j].gate === 2 ? 0 : Math.min(70, len * 0.2), mx = (a[0] + b[0]) / 2 - dy / len * bend, my = (a[1] + b[1]) / 2 + dx / len * bend;
        for(var u = 1; u <= 24; u++){ var q = u / 24; samp.push([(1 - q) * (1 - q) * a[0] + 2 * (1 - q) * q * mx + q * q * b[0], (1 - q) * (1 - q) * a[1] + 2 * (1 - q) * q * my + q * q * b[1]]); }
        at.push(samp.length - 1);
      }
      geo = { samp:samp, at:wp.at.map(function(ix){ return at[ix]; }), len:[0] };
      for(var i2 = 1; i2 < samp.length; i2++) geo.len.push(geo.len[i2 - 1] + Math.hypot(samp[i2][0] - samp[i2 - 1][0], samp[i2][1] - samp[i2 - 1][1]));
      var dd = 'M' + samp.map(function(p){ return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
      html += '<path class="cu-rt-route-bg" d="' + dd + '" style="stroke-width:' + (1.5 * s) + 'px;stroke-dasharray:' + (3 * s) + ' ' + (5 * s) + '"/>';
      html += '<path class="cu-rt-route" data-route d="' + dd + '" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" style="stroke-width:' + (2.4 * s) + 'px"/>';
      // une fois la route tracée, elle reste vivante : un flux de particules et une comète qui la parcourt en boucle
      html += '<path class="cu-rt-flow" d="' + dd + '" style="stroke-width:' + (2 * s) + 'px;stroke-dasharray:' + (1.5 * s) + ' ' + (12 * s) + ';--fl:' + (-13.5 * s).toFixed(2) + 'px"/>';
      html += '<path class="cu-rt-comet" d="' + dd + '" pathLength="1" style="stroke-width:' + (4 * s) + 'px"/>';
      // étiquettes : on décale vers le bas celles qui se chevauchent (arrêts sur la même lune / orbite), avec un trait de rappel
      var placed = [];
      r.stops.forEach(function(st, j){
        var p = pts[j], a = st.buys.length ? 'buy' : st.sells.length ? 'sell' : 'start', S = Lo.sys.filter(function(x){ return x.n === st.t.sys; })[0], right = p[0] >= (S ? S.cx : 500) - 40;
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
      var sysN = Lo.sys.map(function(x){ return x.n; }).join(' → ');
      return '<svg class="' + (k >= 1 ? 'is-live' : '') + '" viewBox="' + Z.x.toFixed(1) + ' ' + Z.y.toFixed(1) + ' ' + Z.w.toFixed(1) + ' ' + Z.h.toFixed(1) + '" role="img" aria-label="' + esc(t.mapL.replace('{s}', sysN).replace('{r}', 'ABC'[sel])) + '">' + html + '</svg>';
    }

    function fit(r){
      var Lo = lay(r), pts = waypoints(r).pts.map(function(x){ return x.p; }), xs = pts.map(function(p){ return p[0]; }), ys = pts.map(function(p){ return p[1]; });
      var x0 = Math.min.apply(null, xs) - 260, x1 = Math.max.apply(null, xs) + 260, y0 = Math.min.apply(null, ys) - 130, y1 = Math.max.apply(null, ys) + 100 + r.stops.length * 22;
      // fr : part visible de la carte en largeur (une colonne d'infos peut la recouvrir à droite, --rt-inset-r)
      var fr = visFr(), wd = Math.max(x1 - x0, 380), ht = Math.max(y1 - y0, 250), ratio = fr / AR, mw = maxW();
      if(wd / ht > ratio) ht = wd / ratio; else wd = ht * ratio;
      var full = wd / fr; if(full > mw){ full = mw; wd = full * fr; ht = full * AR; }
      Z = clampZ({ x:(x0 + x1) / 2 - wd / 2 - full * insL(), y:(y0 + y1) / 2 - ht / 2, w:full, h:full * AR });
    }
    // dézoom maximal : toute la carte tient, en largeur comme en hauteur
    // colonnes d'infos posées sur la carte : à droite (--rt-inset-r) et, dans l'overlay, à gauche (--rt-inset-l) ; la route est cadrée entre les deux
    function insets(){ var b = el.querySelector('[data-map]'), r = 0, l = 0; try{ if(b){ var cs = getComputedStyle(b); r = parseFloat(cs.getPropertyValue('--rt-inset-r')) || 0; l = parseFloat(cs.getPropertyValue('--rt-inset-l')) || 0; } }catch(e){} if(!(pxW > 0) || r + l >= pxW * .75) return { r:0, l:0 }; return { r:r / pxW, l:l / pxW }; }
    function visFr(){ var i = insets(); return 1 - i.r - i.l; }
    function insL(){ return insets().l; }
    function maxW(){ var W = Lo ? Lo.x1 - Lo.x0 : 1520, H = Lo ? Lo.y1 - Lo.y0 : 980; return Math.max(W / Math.max(.3, visFr()), H / AR); }   // dézoom max : toute la carte tient dans la partie visible
    function clampZ(z){
      var x0 = Lo ? Lo.x0 : -260, x1 = Lo ? Lo.x1 : 1260, y0 = Lo ? Lo.y0 : -160, y1 = Lo ? Lo.y1 : 820;
      z.w = Math.max(160, Math.min(maxW(), z.w)); z.h = z.w * AR;
      var ins = insets(), il = ins.l * z.w, ir = ins.r * z.w, vw = z.w - il - ir;   // la carte peut glisser sous les colonnes d'infos
      z.x = vw >= x1 - x0 ? (x0 + x1) / 2 - vw / 2 - il : Math.max(x0 - il, Math.min(x1 - z.w + ir, z.x));   // plus grand que la carte : centrée dans la partie visible
      z.y = z.h >= y1 - y0 ? (y0 + y1) / 2 - z.h / 2 : Math.max(y0, Math.min(y1 - z.h, z.y));
      return z;
    }

    function render(count){
      var r = plans[sel], t = L();
      if(!r){ el.innerHTML = '<p class="ds-fn-msg">' + esc(t.none) + '</p>'; return; }
      var on = o.isOn ? o.isOn(info(r)) : false;
      el.innerHTML = (o.single ? '' : cardsHtml(count)) +
        '<div class="cu-rt-main"><div class="cu-rt-map" data-map>' + mapSvg(r) +
          '<p class="cu-rt-hint">' + esc(t.zoomHint) + '</p>' +
          '<button type="button" class="cu-rt-replay" data-replay aria-label="' + esc(t.replay) + '"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7-4.5z"/></svg>' + esc(t.replay) + '</button></div>' +
        '<div class="cu-rt-side"><h3 class="ds-h">' + esc(t.sheet) + '<small>' + esc(t.kinds[r.kind] || '') + (r.far ? ' · ' + esc(r.far) : '') + '</small></h3>' +
          statsHtml(r) +
          (o.single ? '' : '<div class="ds-fn-acts cu-rt-acts"><button type="button" class="' + (on ? 'btn-secondary is-on' : 'btn-primary') + '" data-rt-take aria-pressed="' + on + '">' + esc(on ? t.on : t.take) + '</button>' +
            (o.onEscort ? '<button type="button" class="mk-link" data-rt-escort>' + esc(t.escort) + '</button>' : '') + '</div>') +
          sheetHtml(r) + '</div></div>';
      bindMap();
      paint();
      if(count && !o.single && w.CUFunnel && w.CUFunnel.count) w.CUFunnel.count(el.querySelector('.cu-rt-res'));
      // téléphone : les cartes défilent à l'horizontale, la route choisie reste visible
      var res = el.querySelector('.cu-rt-res'), cur = res && res.querySelector('.is-best');
      if(cur && res.scrollWidth > res.clientWidth + 4) res.scrollLeft = cur.offsetLeft - res.offsetLeft - 14;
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
      var sv = el.querySelector('[data-map] svg'); if(sv) sv.classList.toggle('is-live', k >= 1);
      if(cam && sv){
        if(cam.cx == null){ cam.cx = x; cam.cy = y; }
        var z;
        if(k < .78){ cam.cx += (x - cam.cx) * .14; cam.cy += (y - cam.cy) * .14; z = clampZ({ x:cam.cx - cam.w * visFr() / 2 - cam.w * insL(), y:cam.cy - cam.w * AR / 2, w:cam.w, h:cam.w * AR }); cam.last = z; }
        else { var u = Math.min(1, (k - .78) / .22); u = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; if(!cam.f2){ var Zs = Z; fit(r); cam.f2 = Z; Z = Zs; }   // vue d'ensemble recalculée maintenant : les colonnes d'infos sont en place
          var A = cam.last || cam.f, F = cam.f2;
          z = { x:A.x + (F.x - A.x) * u, y:A.y + (F.y - A.y) * u, w:A.w + (F.w - A.w) * u, h:A.h + (F.h - A.h) * u }; }
        Z = z; sv.setAttribute('viewBox', Z.x.toFixed(1) + ' ' + Z.y.toFixed(1) + ' ' + Z.w.toFixed(1) + ' ' + Z.h.toFixed(1));
        if(k >= 1){ Z = cam.f2 || cam.f; cam = null; redrawMap(); }   // fin du vol : vue d'ensemble, textes redessinés à la bonne taille
      }
      var reached = 0; geo.at.forEach(function(ix, j){ if(geo.len[ix] <= want + 0.5) reached = j; });
      [].forEach.call(el.querySelectorAll('[data-stop]'), function(g){ var j = +g.getAttribute('data-stop'); g.setAttribute('opacity', j <= reached ? '1' : '.3'); g.classList.toggle('is-done', j <= reached); g.classList.toggle('is-now', j === reached && k < 1); });
      [].forEach.call(el.querySelectorAll('[data-step]'), function(li){ var j = +li.getAttribute('data-step'); li.classList.toggle('is-done', j <= reached || k >= 1); li.classList.toggle('is-now', j === reached && k < 1); });
      [].forEach.call(el.querySelectorAll('[data-gate]'), function(li){ li.classList.toggle('is-done', +li.getAttribute('data-gate') <= reached || k >= 1); });
    }
    function play(){
      cancelAnimationFrame(raf);
      var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(reduce){ k = 1; paint(); return; }
      k = 0; var t0 = performance.now(), D = 2400 + plans[sel].stops.length * 900 + plans[sel].gates * 1000;
      cam = { f:Object.assign({}, Z), w:Math.max(200, Z.w * .4), cx:null, cy:null, last:null };
      (function tick(now){ if(!el.isConnected) return; k = Math.min(1, (now - t0) / D); paint(); if(k < 1) raf = requestAnimationFrame(tick); })(t0);
    }
    function pickRoute(i){ sel = i; fit(plans[sel]); render(); play(); }

    // zoom : molette (vers le curseur), pincement à deux doigts, glisser pour se déplacer, double-clic pour recadrer la route
    function bindMap(){
      var box = el.querySelector('[data-map]'); if(!box) return;
      var measure = function(){
        var cw = box.clientWidth, ch = box.clientHeight; if(!cw || !ch) return;
        var ar = ch / cw, arCh = Math.abs(ar - AR) > 0.02;
        if(arCh){ AR = ar; fit(plans[sel]); if(cam){ cam.f = Object.assign({}, Z); cam.w = Math.max(200, Z.w * .4); } }
        if(arCh || Math.abs(cw - pxW) > 4){ pxW = cw; redrawMap(); }
      };
      measure();
      if(w.ResizeObserver){ if(ro) ro.disconnect(); ro = new ResizeObserver(measure); ro.observe(box); }
      var pt = function(cx, cy){ var b = box.querySelector('svg').getBoundingClientRect(); return [Z.x + (cx - b.left) / b.width * Z.w, Z.y + (cy - b.top) / b.height * Z.h, b]; };
      var zoomAt = function(f, cx, cy){ var p = pt(cx, cy), nw = Math.max(160, Math.min(maxW(), Z.w / f)), fx = (p[0] - Z.x) / Z.w, fy = (p[1] - Z.y) / Z.h; Z = clampZ({ x:p[0] - fx * nw, y:p[1] - fy * nw * AR, w:nw, h:nw * AR }); redrawMap(); };
      var stopCam = function(){ if(cam){ cam = null; } };   // le joueur prend la main sur la carte : la caméra s'arrête
      box.addEventListener('wheel', function(e){ stopCam(); e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0018)), e.clientX, e.clientY); box.classList.add('is-used'); }, { passive:false });
      var ptrs = {};
      box.addEventListener('pointerdown', function(e){ if(e.target.closest('button')) return; stopCam(); ptrs[e.pointerId] = [e.clientX, e.clientY]; try{ box.setPointerCapture(e.pointerId); }catch(err){}
        var ids = Object.keys(ptrs); if(ids.length === 2){ var A = ptrs[ids[0]], B = ptrs[ids[1]]; pinch = { d:Math.hypot(A[0] - B[0], A[1] - B[1]), z:Object.assign({}, Z) }; drag = null; }
        else drag = { x:e.clientX, y:e.clientY, z:Object.assign({}, Z), w:box.getBoundingClientRect().width };
        box.classList.add('is-grab'); });
      box.addEventListener('pointermove', function(e){ if(!ptrs[e.pointerId]) return; ptrs[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(ptrs);
        if(pinch && ids.length === 2){ var A = ptrs[ids[0]], B = ptrs[ids[1]], dd = Math.hypot(A[0] - B[0], A[1] - B[1]); Z = Object.assign({}, pinch.z); zoomAt(dd / pinch.d, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2); box.classList.add('is-used'); return; }
        if(drag){ var sc = drag.z.w / drag.w; Z = clampZ({ x:drag.z.x - (e.clientX - drag.x) * sc, y:drag.z.y - (e.clientY - drag.y) * sc, w:drag.z.w, h:drag.z.h }); var sv = box.querySelector('svg'); sv.setAttribute('viewBox', Z.x.toFixed(1) + ' ' + Z.y.toFixed(1) + ' ' + Z.w.toFixed(1) + ' ' + Z.h.toFixed(1)); } });
      var up = function(e){ delete ptrs[e.pointerId]; if(Object.keys(ptrs).length < 2) pinch = null; if(!Object.keys(ptrs).length){ if(drag) redrawMap(); drag = null; box.classList.remove('is-grab'); } };   // fin du glisser : on redessine (étoiles du nouveau cadre)
      box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
      box.addEventListener('dblclick', function(e){ if(e.target.closest('button')) return; fit(plans[sel]); redrawMap(); });
    }
    function info(r){
      var last = r.stops[r.stops.length - 1], first = r.stops[0];
      return { kind:'trade', tid:+last.tid, terminal:last.t.t || last.t.n, place:last.t.n, loc:last.t.pl || '', sys:last.t.sys || r.G.from.sys, min:Math.round(r.mins), gm:Math.round(r.gm),
        price:0, buy:0, qty:r.peak, total:r.profit, crates:null, commodity:r.codes.join(', '), code:r.codes.length > 2 ? r.codes.length + (lang() === 'en' ? ' goods' : ' ressources') : r.codes.join(' + '),
        from:first.t.n, via:r.stops.slice(1, -1).map(function(s){ return s.t.n; }).join(' → ') || null, multi:1, at:Date.now(), plan:snap(r, ship.scu) };
    }
    el.addEventListener('keydown', function(e){ var c = e.target.closest('[data-rt]'); if(c && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); c.click(); } });
    el.addEventListener('click', function(e){
      var c = e.target.closest('[data-rt]'); if(c){ var i = +c.getAttribute('data-rt'); if(i !== sel) pickRoute(i); else play(); return; }
      if(e.target.closest('[data-replay]')){ play(); return; }
      if(e.target.closest('[data-rt-take]') && o.onTake){ o.onTake(info(plans[sel])); return; }
      if(e.target.closest('[data-rt-escort]') && o.onEscort){ o.onEscort(info(plans[sel])); }
    });
    if(plans.length) fit(plans[0]);
    render(true); play();
    return {
      destroy:function(){ cancelAnimationFrame(raf); if(ro) ro.disconnect(); el.innerHTML = ''; },
      refresh:function(){ var keep = k; render(); k = keep; paint(); },
      info:function(){ return plans[sel] ? info(plans[sel]) : null; },
      // nouvelles routes (ex. un voyage vers un autre système arrive après coup) : la route affichée reste si elle est toujours là
      update:function(next){
        var cur = plans[sel], was = {}; plans.forEach(function(r){ was[r.sig] = 1; });
        fresh = {}; (next || []).forEach(function(r){ if(!was[r.sig]) fresh[r.sig] = 1; });
        plans = next || [];
        var i = cur ? plans.map(function(r){ return r.sig; }).indexOf(cur.sig) : -1;
        if(i >= 0){ sel = i; var keep = k; render(); k = keep; paint(); }
        else { sel = 0; if(plans.length) fit(plans[0]); render(true); play(); }
        fresh = {};   // l'apparition ne se joue qu'une fois
      }
    };
  }

  w.CURoute = { load:load, loadFar:loadFar, plan:plan, view:view, restore:restore, _layout:layout, _prep:prep };
})();
