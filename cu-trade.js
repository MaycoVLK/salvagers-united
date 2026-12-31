/* =====================================================================
   COURIERS UNITED · Commerce  (site : page « Commerce » ; overlay : panneau du terminal)
   Un parcours en étapes (CUFunnel) qui commence par le choix de l'activité :
     · Achat-revente : vaisseau → position → 3 routes au plus (achat ici, revente là-bas)
     · Où vendre ma cargaison ? : ressource → position → quantité → 3 routes de vente
   Les gains tiennent compte de ce qu'on peut vraiment charger et vendre : soute, budget, stock au départ, demande à l'arrivée.
   Données UEX Corp via /api/uex (vehicles, places, commodities, trade, plan) ; photos des vaisseaux allégées par CUFunnel.img.
   La route choisie devient la « route en cours » partagée (CUSell.active / .now), affichée sur le site et dans l'overlay.
     CUTrade.mount(el, { lang:function(){ return 'fr'|'en'; }, onEscort:function(info){}, start:'trade'|'sell' }) → { destroy }
     CUTrade.demo(true|false) → exemple joué tout seul (visites guidées, nouveautés), sans réseau ni enregistrement
   Styles : cu-ds.css, sections « FUNNEL » et « OÙ VENDRE » (bandeau de route en cours).
   ===================================================================== */
(function(){
  'use strict';
  var d = document, F = function(){ return window.CUFunnel; };
  var TX = {
    fr:{ s:{ what:'Activité', ship:'Vaisseau', from:'Position', res:'Ressource', qty:'Cargaison', routes:'Routes' },
      what:'Que veux-tu <span>faire</span> ?', trade:'Achat-revente', tradeS:'Achète ici, revends là-bas. Les routes les plus rentables depuis l\'endroit où tu es.',
      sellS:'Ta soute est pleine : les meilleurs endroits pour la vendre, au plus près ou au meilleur prix.',
      ship:'Avec quel <span>vaisseau</span> ?', shipPh:'Chercher un vaisseau', from:'Tu es <span>où</span> ?', fromPh:'Station, ville, avant-poste…',
      res:'Quelle <span>ressource</span> ?', resPh:'RMC, Quantainium, Laranite…', qty:'Combien de <span>SCU</span> ?', go:'Voir les routes',
      recent:'Récents', popular:'Les plus utilisés', here:'dernière position', none:'Aucun résultat',
      scanT:'On compare {n} terminaux', scanS:'On cherche les meilleurs acheteurs',
      best3:'Tes <span>meilleures</span> routes', best3s:'Où <span>vendre</span>', budget:'Budget', budgetPh:'illimité',
      dur:'Durée', perH:'Par heure', perScu:'Prix / SCU', go1:'Partir', goSell:'Vendre ici', on:'✓ Route en cours', escort:'Demander une escorte',
      kinds:{ near:'La plus proche', ratio:'La plus rentable', bulk:'Reprend le plus' }, both:'Proche et rentable',
      noRoute:'Aucune route rentable depuis ce lieu avec ce vaisseau pour le moment.', noSell:'Aucun terminal n\'achète cette ressource en ce moment.',
      err:'Les données UEX ne répondent pas pour le moment.', retry:'Réessayer', again:'↺ Recommencer', otherShip:'Changer de vaisseau', otherFrom:'Changer de lieu',
      src:'Données UEX Corp · prix relevés par la communauté, trajets estimés, à titre indicatif.', min:'min', here0:'Sur place',
      hopLead:'Peu de choses à acheter ici : on t\'envoie aussi charger dans un lieu proche, puis vendre ailleurs.', hop:'en 2 trajets',
      det:'Voir les détails', detX:'Masquer les détails', inv:'Investissement', buy:'Achat', sell:'Vente', stock:'stock', demand:'demande', leg1:'Aller à {p}', leg2:'Puis vente', trip:'Trajet',
      atO:'Au départ', atD:'À l\'arrivée', fac:{ l:'Quai de chargement (chargement auto)', e:'Monte-charge', c:'Centre de fret', d:'Port d\'amarrage' }, cs:'Caisses acceptées', mon:'Espace surveillé', yes:'oui', no:'non',
      tStock:'Stock du terminal', lv:['', 'vide', 'très bas', 'bas', 'moyen', 'élevé', 'très élevé', 'plein'], seen:'Prix relevé', ago:{ m:'il y a {n} min', h:'il y a {n} h', d:'il y a {n} j' }, term:'Terminal', dist:'Distance',
      hotSw:'Marchandises volées', hotOn:'Activé · mode pirate', hotOffS:'Désactivé', hotS:'volée',
      hotHint0:'Cargo volé à un autre joueur ? Active-le : seuls les terminaux qui acceptent la marchandise volée seront proposés.', best3h:'Où vendre ta cargaison <span>volée</span>',
      hotHint:'Une marchandise volée ne se vend pas dans les terminaux normaux : on ne te propose que ceux qui ne posent pas de questions (ex. Devlin Scrap & Salvage).',
      noHot:'Aucun terminal « sans questions » n\'a de prix relevé pour cette ressource. Ces lieux reprennent la marchandise volée :', hotD:'Marchandise volée', hotOk:'acceptée ici' },
    en:{ s:{ what:'Activity', ship:'Ship', from:'Location', res:'Commodity', qty:'Cargo', routes:'Routes' },
      what:'What do you want <span>to do</span>?', trade:'Trading', tradeS:'Buy here, sell there. The most profitable routes from where you are.',
      sellS:'Your hold is full: the best places to sell it, closest or at the best price.',
      ship:'Which <span>ship</span>?', shipPh:'Search a ship', from:'Where <span>are you</span>?', fromPh:'Station, city, outpost…',
      res:'Which <span>commodity</span>?', resPh:'RMC, Quantainium, Laranite…', qty:'How many <span>SCU</span>?', go:'See routes',
      recent:'Recent', popular:'Most used', here:'last location', none:'No match',
      scanT:'Comparing {n} terminals', scanS:'Looking for the best buyers',
      best3:'Your <span>best</span> routes', best3s:'Where <span>to sell</span>', budget:'Budget', budgetPh:'unlimited',
      dur:'Time', perH:'Per hour', perScu:'Price / SCU', go1:'Go', goSell:'Sell here', on:'✓ Current route', escort:'Request an escort',
      kinds:{ near:'Closest', ratio:'Most profitable', bulk:'Takes the most' }, both:'Close and profitable',
      noRoute:'No profitable route from here with this ship right now.', noSell:'No terminal buys this commodity right now.',
      err:'UEX data is not responding right now.', retry:'Retry', again:'↺ Start over', otherShip:'Change ship', otherFrom:'Change location',
      src:'UEX Corp data · community-reported prices, estimated trips, for guidance only.', min:'min', here0:'Right here',
      hopLead:'Not much to buy here: we also send you to load up at a nearby place, then sell elsewhere.', hop:'in 2 legs',
      det:'See details', detX:'Hide details', inv:'Investment', buy:'Buy', sell:'Sell', stock:'stock', demand:'demand', leg1:'Go to {p}', leg2:'Then sell', trip:'Trip',
      atO:'At departure', atD:'At arrival', fac:{ l:'Loading dock (auto load)', e:'Freight elevator', c:'Cargo center', d:'Docking port' }, cs:'Crate sizes', mon:'Monitored space', yes:'yes', no:'no',
      tStock:'Terminal stock', lv:['', 'empty', 'very low', 'low', 'medium', 'high', 'very high', 'full'], seen:'Price reported', ago:{ m:'{n} min ago', h:'{n} h ago', d:'{n} d ago' }, term:'Terminal', dist:'Distance',
      hotSw:'Stolen goods', hotOn:'On · pirate mode', hotOffS:'Off', hotS:'stolen',
      hotHint0:'Cargo stolen from another player? Turn it on: only terminals that accept stolen goods will be suggested.', best3h:'Where to sell your <span>stolen</span> cargo',
      hotHint:'Stolen goods can\'t be sold at regular terminals: we only suggest the ones that ask no questions (e.g. Devlin Scrap & Salvage).',
      noHot:'No "no questions asked" terminal has a reported price for this commodity. These places take stolen goods:', hotD:'Stolen goods', hotOk:'accepted here' }
  };
  var IC = {
    trade:'<path d="M4 7h13l-3-3"/><path d="M20 17H7l3 3"/>',
    sell:'<path d="M4 8l8-4 8 4-8 4z"/><path d="M4 12l8 4 8-4"/><path d="M4 16l8 4 8-4"/>'
  };
  var SYS_COL = { Stanton:'var(--sys-stanton, #52b6ff)', Pyro:'var(--sys-pyro, #ff7448)', Nyx:'var(--sys-nyx, #b08cff)' };
  var POP_SHIPS = ['Cutlass Black', 'Freelancer MAX', 'Constellation Taurus', 'Corsair', 'RAFT', 'Caterpillar', 'Hull C', 'C2 Hercules Starlifter', 'Zeus Mk II CL'];
  var POP_PLACES = ['Port Tressler', 'Baijini Point', 'Everus Harbor', 'Seraphim Station', 'Area18', 'Lorville', 'New Babbage', 'Orison', 'Ruin Station', 'Levski'];
  var POP_RES = ['RMC', 'CMAT', 'QUAN', 'LARA', 'TARA', 'BEXA', 'AGRI', 'GOLD'];
  var KEY = 'cu-trade';

  function esc(s){ return F().esc(s); }
  function num(n){ return F().num(n); }
  function big(n){ return n >= 1e6 ? (Math.round(n / 1e4) / 100).toLocaleString('fr-FR') + ' M' : n >= 1e4 ? Math.round(n / 1e3) + ' K' : num(n); }
  function ls(k, v){ try{ if(v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }catch(e){ return null; } }
  function getJSON(u){ return fetch(u).then(function(r){ return r.json(); }).then(function(j){ if(!j || !j.ok) throw new Error('uex'); return j; }); }
  var ships = null, shipsP = null, trades = {}, hopsC = {};
  function loadShips(){ if(ships) return Promise.resolve(ships); return shipsP || (shipsP = getJSON('/api/uex?q=vehicles').then(function(j){ return (ships = j.data); }).catch(function(e){ shipsP = null; throw e; })); }
  function loadTrade(from){
    var c = trades[from]; if(c && Date.now() - c.at < 240000) return Promise.resolve(c.j);
    return getJSON('/api/uex?q=trade&from=' + from).then(function(j){ trades[from] = { at:Date.now(), j:j }; return j; });
  }
  function loadHop(from){
    var c = hopsC[from]; if(c && Date.now() - c.at < 540000) return Promise.resolve(c.j);
    return getJSON('/api/uex?q=hop&from=' + from).then(function(j){ hopsC[from] = { at:Date.now(), j:j }; return j; });
  }
  // peu de choses à acheter ici : la meilleure route directe ne remplit pas la moitié de la soute, ou il y en a moins de 3
  function needHop(direct, scu){ return !direct.length || direct.length < 3 || direct[0].qty < scu * 0.5; }
  function filter(list, q, key, max){ return window.CUKit && window.CUKit.combo && window.CUKit.combo.filter ? window.CUKit.combo.filter(list, q, key, max) : list.filter(function(x){ return key(x).toLowerCase().indexOf(q.toLowerCase()) !== -1; }).slice(0, max); }

  /* classement des routes d'achat-revente pour un vaisseau et un budget : 3 au plus, une ressource par route */
  // 3 routes au plus (toujours 3 dès qu'il y en a 3) : d'abord celles du système où l'on est, une ressource par route,
  // puis, s'il en manque, d'autres destinations pour la même ressource, puis les autres systèmes
  function rankTrade(routes, scu, budget, hop){
    var out = [], sys = hop && hop.from ? hop.from.sys : '';
    var add = function(r, h){
      var q = scu;
      if(r.so > 0) q = Math.min(q, r.so);
      if(r.sd > 0) q = Math.min(q, r.sd);
      if(budget > 0) q = Math.min(q, Math.floor(budget / r.po));
      if(!(q > 0)) return;
      var gain = q * (r.pd - r.po), mins = r.min + 4 + (h ? h.min + 4 : 0);   // + chargement / déchargement (+ trajet jusqu'au lieu d'achat)
      out.push({ r:r, h:h || null, qty:q, gain:gain, inv:q * r.po, mins:mins, ph:gain / (mins / 60), far:h && sys && h.sys && h.sys !== sys ? 1 : 0 });
    };
    routes.forEach(function(r){ add(r); });
    ((hop && hop.hops) || []).forEach(function(h){ (h.routes || []).forEach(function(r){ add(r, h); }); });
    out.sort(function(a, b){ return a.far - b.far || b.ph - a.ph; });
    var pick = [], seen = {};
    out.forEach(function(x){ if(pick.length < 3 && !seen[x.r.code]){ seen[x.r.code] = 1; pick.push(x); } });
    out.forEach(function(x){ if(pick.length < 3 && pick.indexOf(x) < 0 && !pick.some(function(p){ return p.r.code === x.r.code && p.r.to === x.r.to && (p.h ? p.h.via : '') === (x.h ? x.h.via : ''); })) pick.push(x); });
    return pick.sort(function(a, b){ return a.far - b.far || b.ph - a.ph; });
  }

  /* ---------- exemple joué (visites guidées) ---------- */
  var demoOn = false, insts = [];
  var DEMO = {
    ships:[ { id:52, n:'Cutlass Black', m:'Drake', scu:46, ph:'https://assets.uexcorp.space/img/vehicles/52/images/9b0974527f8d53e7d83559465873a50a8d5bc845.jpg' },
      { id:50, n:'Corsair', m:'Drake', scu:72, ph:'https://assets.uexcorp.space/img/vehicles/50/images/9523d8ee9760041b070e6e1be75abe9f9f822344.jpg' },
      { id:82, n:'Freelancer MAX', m:'MISC', scu:120, ph:'https://assets.uexcorp.space/img/vehicles/82/images/feee325bffabd18945c5b9705839003837cc14cc.jpg' },
      { id:207, n:'Zeus Mk II CL', m:'RSI', scu:128, ph:'https://assets.uexcorp.space/img/vehicles/207/images/4529096b3aaeec38d1905981633e52cfc2d49413.jpg' },
      { id:151, n:'RAFT', m:'Argo', scu:192, ph:'https://assets.uexcorp.space/img/vehicles/151/images/a65f70d2d0ca6dbc3e610b06847130ef434bb5d2.jpg' },
      { id:41, n:'Caterpillar', m:'Drake', scu:576, ph:'https://assets.uexcorp.space/img/vehicles/41/images/044f906c0b0581b8088ce4a54cc3efcb2a8ce355.jpg' } ],
    places:[ { id:-1, n:'Baijini Point', sys:'Stanton', ctx:'ArcCorp' }, { id:-2, n:'Area18', sys:'Stanton', ctx:'ArcCorp' }, { id:-3, n:'Port Tressler', sys:'Stanton', ctx:'microTech' },
      { id:-4, n:'Ruin Station', sys:'Pyro', ctx:'' }, { id:-5, n:'Levski', sys:'Nyx', ctx:'Delamar' } ],
    trade:{ from:{ id:-1, n:'Baijini Point', sys:'Stanton' }, routes:[
      { c:'Laranite', code:'LARA', tid:0, t:'TDD - Area 18', to:'Area18', sys:'Stanton', loc:'ArcCorp', po:2800, pd:3720, so:1900, sd:300, gm:38, min:20 },
      { c:'Medical Supplies', code:'MEDS', tid:0, t:'Ruin Station', to:'Ruin Station', sys:'Pyro', loc:'', po:1520, pd:2990, so:2400, sd:900, gm:0, min:44 },
      { c:'Titanium', code:'TITA', tid:0, t:'Seraphim Station', to:'Seraphim', sys:'Stanton', loc:'Crusader', po:820, pd:1557, so:310, sd:1200, gm:42, min:14 } ] },
    // routes multi-arrêts de l'exemple (même forme que /api/uex?q=multi)
    multi:{ ok:true, from:{ id:13, n:'Baijini Point', sys:'Stanton', orb:4 },
      orbits:{ 4:'ArcCorp', 59:'Crusader', 116:'Hurston', 190:'MicroTech', 326:'ArcCorp Lagrange Point 1', 331:'Crusader Lagrange Point 1', 360:'Pyro Gateway (Stanton system)', 394:'Nyx Gateway (Stanton system)' },
      od:{ '4-326':4, '4-331':41, '4-59':42, '4-190':60, '4-116':72, '190-326':58, '190-331':56, '116-331':30, '116-190':85, '116-326':70 },
      terms:{ 13:{ n:'Baijini Point', k:'station', orb:4, pl:'ArcCorp', mo:'' }, 12:{ n:'Area 18', k:'city', orb:4, pl:'ArcCorp', mo:'' }, 6:{ n:'ArcCorp Mining Area 045', k:'outpost', orb:4, pl:'ArcCorp', mo:'Wala' },
        1:{ n:'ARC-L1 Wide Forest Station', k:'station', orb:326, pl:'ArcCorp', mo:'' }, 19:{ n:'CRU-L1 Ambitious Dream Station', k:'station', orb:331, pl:'Crusader', mo:'' },
        89:{ n:'New Babbage', k:'city', orb:190, pl:'MicroTech', mo:'' }, 66:{ n:'Port Tressler', k:'station', orb:190, pl:'MicroTech', mo:'' }, 18:{ n:'Lorville', k:'city', orb:116, pl:'Hurston', mo:'' } },
      coms:['Laranite', 'Medical Supplies', 'Titanium', 'Agricium', 'Waste', 'Scrap'],
      offers:[[13,89,0,2800,3720,300,600],[6,89,3,2500,3300,220,400],[13,18,2,820,1557,310,1200],[1,18,1,1520,2400,400,900],[19,66,5,2990,3700,1900,1900],[6,18,3,2500,3100,220,800],[12,66,4,189,450,2000,2000],[1,66,1,1520,2300,400,400],[13,66,0,2800,3500,300,300]] }
  };
  DEMO.trade.multi = DEMO.multi;
  // un voyage vers Pyro par le portail, pour montrer la route « qui vaut le voyage » (même forme qu'un élément de /api/uex?q=far)
  DEMO.trade.far = [{ from:DEMO.multi.from, sys:'Pyro', gwH:360, gwT:900,
    orbits:{ 4:'ArcCorp', 59:'Crusader', 116:'Hurston', 190:'MicroTech', 360:'Pyro Gateway (Stanton system)', 900:'Stanton Gateway (Pyro system)', 901:'Pyro I', 902:'Monox', 903:'Bloom', 904:'Pyro IV', 905:'Pyro V', 906:'Terminus' },
    osys:{ 4:'Stanton', 59:'Stanton', 116:'Stanton', 190:'Stanton', 360:'Stanton', 900:'Pyro', 901:'Pyro', 902:'Pyro', 903:'Pyro', 904:'Pyro', 905:'Pyro', 906:'Pyro' },
    od:{ '4-360':30, '900-902':25, '900-903':40, '902-903':30, '900-906':55, '903-906':25 },
    terms:{ 13:{ n:'Baijini Point', k:'station', sys:'Stanton', orb:4, pl:'ArcCorp', mo:'' }, 501:{ n:'Checkmate', k:'station', sys:'Pyro', orb:902, pl:'Monox', mo:'' },
      502:{ n:'Ruin Station', k:'station', sys:'Pyro', orb:906, pl:'Terminus', mo:'' }, 503:{ n:'Orbituary', k:'station', sys:'Pyro', orb:903, pl:'Bloom', mo:'' } },
    coms:['Medical Supplies', 'Hephaestanite', 'Laranite', 'Scrap'],
    offers:[[13,502,0,1520,2990,2400,900,9000,96],[501,503,1,3100,6900,600,800,8000,122],[501,502,1,3100,6400,600,500,7000,106],[503,502,3,2400,4300,900,900,5000,79],[13,503,2,2800,4900,300,400,4000,75]] }];
  function demo(on){ demoOn = !!on; insts.forEach(function(f){ f(demoOn); }); }

  function mount(el, opts){
    opts = opts || {};
    var lang = function(){ return opts.lang && opts.lang() === 'en' ? 'en' : 'fr'; }, L = function(){ return TX[lang()]; };
    var st = ls(KEY) || {};
    var S = { mode:st.mode || '', ship:st.ship || 0, from:st.from || 0, budget:st.budget || 0, res:st.res || 0, qty:st.qty > 0 ? st.qty : 0,
      rShip:st.rShip || [], rFrom:st.rFrom || [], rRes:st.rRes || [], q:'', demo:false };
    var places = null, comms = null, timers = [];
    function save(){ if(S.demo) return; ls(KEY, { mode:S.mode, ship:S.ship, from:S.from, budget:S.budget, res:S.res, qty:S.qty, rShip:S.rShip, rFrom:S.rFrom, rRes:S.rRes }); }
    function isHot(){ return !S.demo && !!(window.CUSell && window.CUSell.hot && window.CUSell.hot()); }
    function bump(list, v, n){ return [v].concat(list.filter(function(x){ return x !== v; })).slice(0, n); }
    function shipList(){ return S.demo ? DEMO.ships : ships || []; }
    function placeList(){ return S.demo ? DEMO.places : places || []; }
    function shipBy(id){ return shipList().filter(function(x){ return x.id === +id; })[0]; }
    function placeBy(id){ return placeList().filter(function(x){ return x.id === +id; })[0]; }
    function resBy(id){ return (comms || []).filter(function(x){ return x.id === +id; })[0]; }

    // route choisie : le tracé en points, puis il se range dans le suivi en haut de la page
    function takeRoute(info){
      if(!window.CUSell || S.demo) return; var on = isOn(info); window.CUSell.setActive(on ? null : info); if(on || !window.CUPts) return;
      var en = lang() === 'en'; window.CUPts.play({ obj:'route', from:document.activeElement, t:en ? 'Route set' : 'Route tracée', s:'+' + Math.round(info.total || 0).toLocaleString('fr-FR') + ' aUEC, ' + (info.min || '?') + ' min', land:['.cu-trade-now:not([hidden])', '.sp-trade'] });
    }
    el.classList.add('cu-trade');
    el.innerHTML = '<div class="cu-sell-now cu-trade-now" hidden></div><div class="cu-trade-hot" hidden></div><div class="cu-trade-fn"></div><p class="cu-sell-src">' + esc(L().src) + ' <a href="https://uexcorp.space" target="_blank" rel="noopener">uexcorp.space ↗</a></p>';
    var nowEl = el.querySelector('.cu-trade-now'), host = el.querySelector('.cu-trade-fn'), hotEl = el.querySelector('.cu-trade-hot');
    // « Marchandises volées » : un interrupteur (composant .cu-duty) visible pendant tout « Où vendre » ; il change les terminaux proposés
    function paintHot(){
      // « Marchandises volées » ne se propose qu'à l'étape de la ressource (un mode un peu caché) ; une fois actif, il reste visible ensuite
      var t = L(), on = isHot(), show = S.mode === 'sell' && !S.demo && (curKey === 'res' || (on && curKey !== 'what'));
      hotEl.hidden = !show; if(!show) return;
      hotEl.innerHTML = '<button type="button" class="cu-duty cu-hot-sw' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" data-hot-sw>' +
        '<span class="cu-duty-led" aria-hidden="true"></span><span class="cu-duty-tx"><small>' + esc(t.hotSw) + '</small><b>' + esc(on ? t.hotOn : t.hotOffS) + '</b></span><span class="cu-duty-sw" aria-hidden="true"><i></i></span></button>' +
        '<p class="cu-hot-hint">' + esc(on ? t.hotHint : t.hotHint0) + '</p>';
    }
    function paintNow(){ var h = window.CUSell ? window.CUSell.now(lang(), true) : ''; nowEl.hidden = !h; nowEl.innerHTML = h; }

    function stepsFor(mode){
      var k = function(key){ return { key:key, label:{ fr:TX.fr.s[key], en:TX.en.s[key] } }; };
      if(mode === 'sell') return [k('what'), k('res'), k('from'), k('qty'), k('routes')];
      return [k('what'), k('ship'), k('from'), k('routes')];
    }
    function summary(){
      var t = L(), sh = shipBy(S.ship), pl = placeBy(S.from), rs = resBy(S.res);
      f.sum.what = S.mode === 'sell' ? t.sell.replace(' ?', '').replace('?', '') : S.mode ? t.trade : '';
      f.sum.ship = sh ? sh.n + ' · ' + sh.scu + ' SCU' : '';
      f.sum.from = pl ? pl.n : '';
      f.sum.res = rs ? rs.n : '';
      f.sum.qty = S.qty ? num(S.qty) + ' SCU' + (isHot() ? ' · ' + L().hotS : '') : '';
    }
    var f = null;
    function later(ms, fn){ timers.push(setTimeout(fn, ms)); }
    function clearTimers(){ timers.forEach(clearTimeout); timers = []; }

    /* ----- la carte des étoiles : on y choisit son lieu, puis elle cherche les routes (cu-star-map.js) ----- */
    var atlas = null;
    function atlasAt(mode){
      if(!mode || !window.CUStars){ if(atlas){ atlas.stop(); atlas = null; } return; }
      var pl = placeBy(S.from), root = host;
      if(!atlas || !atlas.el.isConnected){ var b = document.createElement('div'); b.setAttribute('role', 'group'); b.setAttribute('aria-label', L().from.replace(/<[^>]+>/g, '')); root.appendChild(b);
        atlas = window.CUStars.atlas(b, { places:placeList(), at:pl, pick:function(n){ var q = root.querySelector('[data-fn-q]'); if(!q || S.demo) return; q.value = n; S.q = n; var bd = q.closest('.ds-fn-step'); if(bd) paintPlaces(bd); } }); }
      root.classList.toggle('st-scan', mode === 'scan'); atlas.scan(mode === 'scan'); if(pl) atlas.show(pl.sys, pl.ctx);
    }
    el.addEventListener('pointerover', function(e){ if(!atlas || curKey !== 'from') return; var r = e.target.closest('.ds-fn-row[data-fn-pick]'), p = r && placeBy(+r.getAttribute('data-fn-pick')); if(p) atlas.show(p.sys, p.ctx); });

    /* ----- rendu d'une étape ----- */
    var curKey = '';
    function render(key, body, fn){
      f = fn; curKey = key;   // (premier rendu : appelé pendant CUFunnel.create, avant que create ne rende la main)
      paintHot();
      var t = L(), n = f.list.map(function(s){ return s.key; }).indexOf(key) + 1;
      summary();
      atlasAt(key === 'from' ? 'side' : key === 'routes' ? 'scan' : '');
      if(key === 'what'){
        body.innerHTML = F().head(n, t.what) + F().choices([{ k:'trade', ic:IC.trade, t:t.trade, s:t.tradeS }, { k:'sell', ic:IC.sell, t:t.sell, s:t.sellS }]);
      }
      else if(key === 'ship'){ body.innerHTML = F().head(n, t.ship) + F().search(t.shipPh) + '<div data-list></div>'; paintShips(body); }
      else if(key === 'from'){ body.innerHTML = F().head(n, t.from) + F().search(t.fromPh) + '<div data-list></div>'; paintPlaces(body); }
      else if(key === 'res'){ body.innerHTML = F().head(n, t.res) + F().search(t.resPh) + '<div data-list></div>'; paintRes(body); }
      else if(key === 'qty'){
        body.innerHTML = F().head(n, t.qty) +
          '<label class="ds-fn-qty"><input type="number" min="1" max="100000" inputmode="numeric" data-qty value="' + (S.qty || '') + '" placeholder="0" aria-label="SCU"><em>SCU</em></label>' +
          '<div class="ds-fn-chips">' + [32, 64, 96, 128, 256, 576].map(function(v){ return '<button type="button" data-chip="' + v + '"' + (S.qty === v ? ' class="on"' : '') + '>' + v + '</button>'; }).join('') + '</div>' +
          '<button type="button" class="btn-primary" data-go' + (S.qty > 0 ? '' : ' disabled') + '>' + esc(t.go) + '</button>';
        if(!S.demo) setTimeout(function(){ var i = body.querySelector('[data-qty]'); if(i) try{ i.focus(); }catch(e){} }, 300);
      }
      else if(key === 'routes') routes(body);
    }
    function shipCard(s){ return { k:s.id, img:s.ph, t:s.n, s:'<b>' + num(s.scu) + '</b> SCU', on:s.id === S.ship }; }
    function paintShips(body){
      var t = L(), box = body.querySelector('[data-list]'), q = S.q.trim(), list = shipList(), out;
      if(q) out = filter(list, q, function(s){ return s.n + ' ' + s.m; }, 9);
      else {
        var rec = S.rShip.map(shipBy).filter(Boolean), pop = POP_SHIPS.map(function(n){ return list.filter(function(s){ return s.n === n; })[0]; }).filter(function(s){ return s && rec.indexOf(s) < 0; });
        out = rec.concat(pop).slice(0, S.demo ? 6 : 9);
      }
      box.innerHTML = out.length ? F().media(out.map(shipCard)) : '<p class="ds-fn-empty">' + esc(t.none) + '</p>';
    }
    function placeRow(p, i0){ return { k:p.id, t:p.n, s:[p.sys, p.ctx].filter(Boolean).join(' · '), dot:SYS_COL[p.sys], side:i0 === 0 && S.rFrom[0] === p.id ? L().here : '', on:p.id === S.from }; }
    function paintPlaces(body){
      var t = L(), box = body.querySelector('[data-list]'), q = S.q.trim(), list = placeList();
      if(q){ var m = filter(list, q, function(p){ return p.n + ' ' + p.sys + ' ' + (p.ctx || ''); }, 14); box.innerHTML = m.length ? F().rows(m.map(function(p){ return placeRow(p, 1); })) : '<p class="ds-fn-empty">' + esc(t.none) + '</p>'; return; }
      var rec = S.demo ? [] : S.rFrom.map(placeBy).filter(Boolean), pop = POP_PLACES.map(function(n){ return list.filter(function(p){ return p.n === n; })[0]; }).filter(function(p){ return p && rec.indexOf(p) < 0; });
      if(S.demo) pop = list;
      else if(pop.length < 6) pop = pop.concat(list.filter(function(p){ return pop.indexOf(p) < 0 && rec.indexOf(p) < 0; }).slice(0, 8 - pop.length));
      box.innerHTML = (rec.length ? F().rows(rec.map(placeRow), t.recent) : '') + F().rows(pop.slice(0, rec.length ? 6 : 8).map(function(p){ return placeRow(p, 1); }), rec.length ? t.popular : '');
    }
    function paintRes(body){
      var t = L(), box = body.querySelector('[data-list]'), q = S.q.trim(), list = comms || [];
      var row = function(c){ return { k:c.id, t:c.n, s:(c.c ? c.c + ' · ' : '') + (c.k || ''), on:c.id === S.res }; };
      if(q){ var m = filter(list, q, function(c){ return c.n + ' ' + (c.c || ''); }, 8); box.innerHTML = m.length ? F().rows(m.map(row)) : '<p class="ds-fn-empty">' + esc(t.none) + '</p>'; return; }
      var rec = S.rRes.map(resBy).filter(Boolean), pop = POP_RES.map(function(c){ return list.filter(function(x){ return x.c === c && !x.raw; })[0]; }).filter(function(c){ return c && rec.indexOf(c) < 0; });
      box.innerHTML = (rec.length ? F().rows(rec.map(row), t.recent) : '') + F().rows(pop.map(row), rec.length ? t.popular : '');
    }

    /* ----- résultats ----- */
    var token = 0;
    function routes(body){
      var t = L(), my = ++token, t0 = Date.now();
      body.innerHTML = atlas ? '<p class="st-say" role="status"><span data-scan>' + esc(t.scanS) + '</span></p>' : F().scan('<span data-scan>' + esc(t.scanS) + '</span>');
      var cnt = body.querySelector('[data-scan]'), target = 120 + Math.round(Math.random() * 140), k0 = performance.now();
      (function tick(now){ if(my !== token || !cnt.isConnected) return; var p = Math.min(1, (now - k0) / 1300); cnt.innerHTML = esc(t.scanT).replace('{n}', '<b>' + Math.round(target * p) + '</b>'); if(p < 1) requestAnimationFrame(tick); })(k0);
      var job = S.demo ? Promise.resolve(S.mode === 'sell' ? null : DEMO.trade)
        : S.mode === 'sell' ? window.CUSell.loadPlan(S.res, S.from, isHot())
        : Promise.all([
            loadTrade(S.from).then(function(j){   // peu de choses à acheter ici : on regarde aussi les lieux de départ voisins
              var sh = shipBy(S.ship), scu = sh ? sh.scu : 0;
              if(!needHop(rankTrade(j.routes || [], scu, S.budget), scu)) return j;
              return loadHop(S.from).then(function(h){ j.hop = h; return j; }, function(){ return j; });
            }),
            window.CURoute ? window.CURoute.load(S.from).catch(function(){ return null; }) : null   // routes multi-arrêts
          ]).then(function(a){ a[0].multi = a[1]; return a[0]; });
      job.then(function(j){
        var wait = Math.max(0, 1400 - (Date.now() - t0));
        later(wait, function(){ if(my !== token || f.at() !== 'routes') return; atlasAt(''); S.mode === 'sell' ? paintSell(body, j) : paintTrade(body, j); });
      }).catch(function(){
        later(Math.max(0, 900 - (Date.now() - t0)), function(){ if(my !== token) return; atlasAt(''); body.innerHTML = '<p class="ds-fn-msg is-err">' + esc(t.err) + '</p><div class="ds-fn-more"><button type="button" data-retry>' + esc(t.retry) + '</button></div>'; });
      });
    }
    function path(a, b, via){
      var seg = '<svg viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5H198"/></svg>', sp = function(x){ return '<span title="' + esc(x) + '">' + esc(x) + '</span>'; };
      return via ? '<div class="ds-fn-path is-3">' + sp(a) + seg + '<b title="' + esc(via) + '">' + esc(via) + '</b>' + seg + sp(b) + '</div>' : '<div class="ds-fn-path">' + sp(a) + seg + sp(b) + '</div>';
    }
    function isOn(info){ var a = window.CUSell && window.CUSell.active(); return !!(a && info && a.code === info.code && a.place === info.place && a.from === info.from); }
    var cur = [];
    function ago(at){ var t = L().ago, x = Date.now() / 1000 - at; if(!at) return '—'; if(x < 3600) return t.m.replace('{n}', Math.max(1, Math.round(x / 60))); if(x < 86400) return t.h.replace('{n}', Math.round(x / 3600)); return t.d.replace('{n}', Math.round(x / 86400)); }
    function facs(code){ var t = L(); return '<span class="ds-fn-fac">' + ['l', 'e', 'c', 'd'].map(function(k){ var on = String(code || '').indexOf(k) !== -1; return '<i class="' + (on ? 'is-ok' : 'is-no') + '">' + (on ? '✓ ' : '✕ ') + esc(t.fac[k]) + '</i>'; }).join('') + '</span>'; }
    function dl(rows){ return '<dl class="ds-fn-dl">' + rows.filter(Boolean).map(function(x){ return '<div><dt>' + esc(x[0]) + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>'; }
    // « Voir les détails » d'une route d'achat-revente : investissement, prix, stock, équipements des deux terminaux…
    function detTrade(x){
      var t = L(), r = x.r, h = x.h, cs = function(v){ return v ? esc(String(v).replace(/,/g, ' · ')) + ' SCU' : '—'; };
      return dl([
        [t.inv, '<b>' + num(x.inv) + '</b> aUEC <small>(' + num(x.qty) + ' SCU × ' + num(r.po) + ')</small>'],
        [t.buy, num(r.po) + ' aUEC / SCU · ' + esc(h ? h.via : r.ft || '') + ' <small>' + esc(t.stock) + ' ' + (r.so ? num(r.so) + ' SCU' : '—') + '</small>'],
        [t.sell, num(r.pd) + ' aUEC / SCU · ' + esc(r.to) + ' <small>' + esc(t.demand) + ' ' + (r.sd ? num(r.sd) + ' SCU' : '—') + '</small>'],
        h ? [t.trip, esc(t.leg1.replace('{p}', h.via)) + ' ≈ ' + h.min + ' ' + t.min + (h.gm ? ' · ' + h.gm + ' Gm' : '') + '<br>' + esc(t.leg2) + ' ≈ ' + r.min + ' ' + t.min + (r.gm ? ' · ' + r.gm + ' Gm' : '')] : [t.dist, r.gm ? r.gm + ' Gm' : '—'],
        [t.atO, facs(r.fo) + '<small>' + esc(t.cs) + ' : ' + cs(r.cso) + ' · ' + esc(t.mon) + ' : ' + (r.mo ? t.yes : t.no) + '</small>'],
        [t.atD, facs(r.fd) + '<small>' + esc(t.cs) + ' : ' + cs(r.csd) + ' · ' + esc(t.mon) + ' : ' + (r.md ? t.yes : t.no) + '</small>'],
        [t.seen, esc(ago(r.at))]
      ]);
    }
    function detSell(r){
      var t = L();
      return dl([
        r.nqa ? [t.hotD, '<span class="cu-hot-ok">✓ ' + esc(t.hotOk) + '</span>'] : null,
        [t.term, esc(r.t || r.place)],
        [t.perScu, num(r.p) + ' aUEC'],
        r.st ? [t.tStock, esc(t.lv[r.st] || '—')] : null,
        [t.dist, r.gm ? r.gm + ' Gm' : '—'],
        [t.cs, r.cs ? esc(String(r.cs).replace(/,/g, ' · ')) + ' SCU' : '—'],
        [t.seen, esc(ago(r.at))]
      ]);
    }
    function card(i, title, small, a, b, gain, facts, info, cta, det){
      var t = L(), on = isOn(info);
      return '<article class="ds-fn-rc' + (i === 0 ? ' is-best' : '') + (on ? ' is-on' : '') + '" style="--i:' + i + '">' +
        '<header><span class="ds-fn-rank">0' + (i + 1) + '</span><b title="' + esc(title) + '">' + esc(title) + '</b>' + (small ? '<small>' + esc(small) + '</small>' : '') + '</header>' +
        path(a, b, info && info.via) +
        '<div class="ds-fn-gain"><b>+<span data-fn-n="' + Math.round(gain) + '">0</span></b><small>aUEC</small></div>' +
        '<dl class="ds-fn-facts">' + facts.map(function(x){ return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
        (det ? '<button type="button" class="ds-fn-detb" data-det aria-expanded="false">' + esc(t.det) + '</button><div class="ds-fn-det"><div>' + det + '</div></div>' : '') +
        '<div class="ds-fn-acts"><button type="button" class="' + (on ? 'btn-secondary is-on' : i === 0 ? 'btn-primary' : 'btn-secondary') + '" data-take="' + i + '" aria-pressed="' + on + '">' + esc(on ? t.on : cta) + '</button>' +
          (opts.onEscort ? '<button type="button" class="mk-link" data-escort="' + i + '">' + esc(t.escort) + '</button>' : '') + '</div></article>';
    }
    var rv = null;   // vue des routes multi-arrêts (CURoute)
    function budgetBar(){ var t = L(); return '<div class="ds-fn-bar"><label>' + esc(t.budget) + ' <input type="text" inputmode="numeric" data-budget value="' + (S.budget ? num(S.budget) : '') + '" placeholder="' + esc(t.budgetPh) + '"' + (S.demo ? ' readonly tabindex="-1"' : '') + '> aUEC</label></div>'; }
    function paintTrade(body, j){
      var t = L(), sh = shipBy(S.ship), n = f.list.length;
      if(rv){ rv.destroy(); rv = null; }
      // plusieurs terminaux pour remplir la soute, puis les meilleures ventes : 3 routes, carte animée, feuille de route
      var R = window.CURoute, po = { scu:sh ? sh.scu : 0, budget:S.budget };
      var plans = R && (j.multi || j.far) ? R.plan(j.multi, po, j.far) : [];
      // les routes « qui valent le voyage » (autre système, par un portail) arrivent après coup : on les ajoute sans rien interrompre
      if(R && !S.demo && j.far === undefined && j.multi){
        j.far = null; var my = token;
        R.loadFar(S.from).then(function(F){
          j.far = (F.far || []).map(function(g){ g.from = F.from; return g; });
          if(my !== token || f.at() !== 'routes' || !body.isConnected) return;
          var next = R.plan(j.multi, { scu:sh ? sh.scu : 0, budget:S.budget }, j.far);
          if(rv) rv.update(next); else if(next.length) paintTrade(body, j);
        }, function(){ j.far = undefined; });
      }
      if(plans.length){
        cur = [];
        body.innerHTML = F().head(n, t.best3) + budgetBar() + '<div data-rt-host></div>' + more();
        rv = window.CURoute.view(body.querySelector('[data-rt-host]'), { G:j.multi, plans:plans, lang:lang, ship:{ scu:sh ? sh.scu : 1 },
          isOn:isOn, onTake:takeRoute,
          onEscort:opts.onEscort && !S.demo ? function(info){ opts.onEscort(info); } : null });
        return;
      }
      var list = rankTrade(j.routes || [], sh ? sh.scu : 0, S.budget, j.hop);
      var hopped = list.some(function(x){ return x.h; });
      var head = F().head(n, t.best3) + (hopped ? '<p class="ds-fn-lead">' + esc(t.hopLead) + '</p>' : '') + budgetBar();
      cur = list.map(function(x){ var r = x.r; return { kind:'trade', tid:r.tid, terminal:r.t, place:r.to, loc:r.loc, sys:r.sys, min:x.mins, gm:r.gm, price:r.pd, buy:r.po, qty:x.qty, total:x.gain, crates:null, commodity:r.c, code:r.code, from:j.from.n, via:x.h ? x.h.via : null, at:Date.now() }; });
      if(!list.length){ body.innerHTML = head + '<p class="ds-fn-msg">' + esc(t.noRoute) + '</p>' + more(); return; }
      body.innerHTML = head + '<div class="ds-fn-res">' + list.map(function(x, i){
        return card(i, x.r.c, num(x.qty) + ' SCU' + (x.h ? ' · ' + t.hop : ''), j.from.n, x.r.to, x.gain, [[t.dur, '≈ ' + x.mins + ' ' + t.min], [t.perH, big(x.ph)]], cur[i], t.go1, detTrade(x));
      }).join('') + '</div>' + more();
      F().count(body);
    }
    function paintSell(body, j){
      var t = L(), n = f.list.length, R = j && j.routes || {}, keys = ['ratio', 'near', 'bulk'].filter(function(k){ return R[k]; });
      var head = F().head(n, isHot() ? t.best3h : t.best3s);
      cur = keys.map(function(k){ var r = R[k]; return { kind:k, tid:r.tid, terminal:r.t, place:r.place, loc:r.loc, sys:r.sys, min:r.min, gm:r.gm, price:r.p, qty:S.qty, total:r.p * S.qty, crates:null, commodity:j.commodity.n, code:j.commodity.c, from:j.from.n, at:Date.now() }; });
      if(!keys.length){
        // volé, aucun prix relevé : où aller quand même (lieux « sans questions », ton système d'abord)
        var np = isHot() && j.nqa && j.nqa.length ? dl(Object.keys(j.nqa.reduce(function(a, p){ (a[p.sys] = a[p.sys] || []).push(p.n); return a; }, {})).map(function(sy){ return [sy, esc(j.nqa.filter(function(p){ return p.sys === sy; }).map(function(p){ return p.n; }).join(' · '))]; })) : '';
        body.innerHTML = head + '<p class="ds-fn-msg">' + esc(isHot() ? t.noHot : t.noSell) + '</p>' + np + more(); return;
      }
      body.innerHTML = head + '<div class="ds-fn-res">' + keys.map(function(k, i){
        var r = R[k], here = r.min <= 2 && !r.gm;
        return card(i, r.place, r.both ? t.both : t.kinds[k], j.from.n, r.place, r.p * S.qty, [[t.dur, here ? t.here0 : '≈ ' + r.min + ' ' + t.min], [t.perScu, num(r.p)]], cur[i], t.goSell, detSell(r));
      }).join('') + '</div>' + more();
      F().count(body);
    }
    function more(){ var t = L(); return '<div class="ds-fn-more">' + (S.mode === 'sell' ? '' : '<button type="button" data-goto="ship">' + esc(t.otherShip) + '</button>') + '<button type="button" data-goto="from">' + esc(t.otherFrom) + '</button><button type="button" data-goto="what">' + esc(t.again) + '</button></div>'; }

    /* ----- interactions ----- */
    function pick(key, v){
      if(key === 'what'){ S.mode = v; save(); f.steps(stepsFor(v)); summary(); f.next(); return; }
      if(key === 'ship'){ S.ship = +v; S.rShip = bump(S.rShip, +v, 3); }
      else if(key === 'from'){ S.from = +v; S.rFrom = bump(S.rFrom, +v, 3); }
      else if(key === 'res'){ S.res = +v; S.rRes = bump(S.rRes, +v, 4); }
      S.q = ''; save(); summary();
      var b = el.querySelector('[data-fn-pick="' + v + '"]'); if(b){ b.classList.add('is-on'); b.setAttribute('aria-pressed', 'true'); }
      later(F().reduced() ? 0 : 320, function(){ f.next(); });
    }
    el.addEventListener('click', function(e){
      if(S.demo && e.isTrusted) stopDemo();
      var p = e.target.closest('[data-fn-pick]'); if(p && el.contains(p)){ pick(f.at(), p.getAttribute('data-fn-pick')); return; }
      if(e.target.closest('[data-hot-sw]')){ if(window.CUSell) window.CUSell.setHot(!isHot()); return; }
      var c = e.target.closest('[data-chip]'); if(c){ S.qty = +c.getAttribute('data-chip'); save(); summary(); f.repaint(); return; }
      if(e.target.closest('[data-go]')){ if(S.qty > 0) f.next(); return; }
      var g = e.target.closest('[data-goto]'); if(g){ var k = g.getAttribute('data-goto'); if(k === 'what'){ S.mode = ''; save(); f.steps(stepsFor('')); } f.go(k); return; }
      if(e.target.closest('[data-retry]')){ f.repaint(); return; }
      var db = e.target.closest('[data-det]'); if(db){ var rc = db.closest('.ds-fn-rc'), op = !rc.classList.contains('is-open'); rc.classList.toggle('is-open', op); db.setAttribute('aria-expanded', op); db.textContent = op ? L().detX : L().det; return; }
      var tk = e.target.closest('[data-take]'); if(tk && window.CUSell && !S.demo){ var info = cur[+tk.getAttribute('data-take')]; if(!info) return; takeRoute(info); return; }
      var es = e.target.closest('[data-escort]'); if(es && opts.onEscort && !S.demo){ var x = cur[+es.getAttribute('data-escort')]; if(x) opts.onEscort(x); return; }
      var dn = e.target.closest('[data-sell="done"]'); if(dn && window.CUSell) window.CUSell.clear();
    });
    el.addEventListener('input', function(e){
      var tg = e.target;
      if(tg.hasAttribute('data-fn-q')){ S.q = tg.value; var body = tg.closest('.ds-fn-step'), k = f.at(); if(k === 'ship') paintShips(body); else if(k === 'from') paintPlaces(body); else if(k === 'res') paintRes(body); }
      else if(tg.hasAttribute('data-qty')){ S.qty = Math.max(0, Math.min(100000, parseInt(tg.value, 10) || 0)); save(); f.set('qty', S.qty ? num(S.qty) + ' SCU' : ''); var go = el.querySelector('[data-go]'); if(go) go.disabled = !(S.qty > 0); el.querySelectorAll('[data-chip]').forEach(function(b){ b.classList.toggle('on', +b.getAttribute('data-chip') === S.qty); }); }
      else if(tg.hasAttribute('data-budget')){
        var v = tg.value.replace(/[^\d]/g, '').slice(0, 11); S.budget = +v || 0; save();
        clearTimeout(tg.__t); tg.__t = setTimeout(function(){ var j = trades[S.from]; if(j && f.at() === 'routes'){ var body = tg.closest('.ds-fn-step'); var hc = hopsC[S.from]; if(hc && !j.j.hop) j.j.hop = hc.j; paintTrade(body, j.j); var nb = body.querySelector('[data-budget]'); if(nb){ nb.focus(); nb.setSelectionRange(nb.value.length, nb.value.length); } } }, 500);
      }
    });
    el.addEventListener('keydown', function(e){
      if(e.key !== 'Enter') return;
      if(e.target.hasAttribute('data-qty') && S.qty > 0){ e.preventDefault(); f.next(); }
      else if(e.target.hasAttribute('data-fn-q')){ var first = el.querySelector('.ds-fn-step [data-fn-pick]'); if(first){ e.preventDefault(); first.click(); } }
    });
    var onRoute = function(){ paintNow(); if(rv) rv.refresh(); el.querySelectorAll('[data-take]').forEach(function(b){ var info = cur[+b.getAttribute('data-take')], on = isOn(info), t = L(); b.className = on ? 'btn-secondary is-on' : +b.getAttribute('data-take') === 0 ? 'btn-primary' : 'btn-secondary'; b.setAttribute('aria-pressed', on); b.textContent = on ? t.on : (S.mode === 'sell' ? t.goSell : t.go1); var c = b.closest('.ds-fn-rc'); if(c) c.classList.toggle('is-on', on); }); };
    window.addEventListener('cu-sell-route', onRoute);
    var onHot = function(){ if(!el.isConnected) return; paintHot(); if(f && S.mode === 'sell'){ summary(); f.set('qty', f.sum.qty); if(f.at() === 'routes') f.repaint(); } };
    window.addEventListener('cu-hot', onHot);

    /* ----- démarrage ----- */
    function start(){
      clearTimers();
      var mode = S.demo ? '' : (opts.start || '');
      if(mode){ S.mode = mode; }
      f = F().create(host, { lang:lang, steps:stepsFor(mode ? S.mode : ''), render:render, pts:{ res:'ingot', qty:'crate' } });
      if(mode){ summary(); f.go(1); }
      paintNow();
    }
    host.innerHTML = F().scan('');
    Promise.all([loadShips().catch(function(){ return []; }), window.CUSell.loadPlaces(), window.CUSell.loadList()]).then(function(a){
      places = a[1]; comms = a[2];
      if(S.ship && !shipBy(S.ship)) S.ship = 0;
      if(demoOn) setDemo(true); else start();
    }).catch(function(){ if(demoOn) setDemo(true); else host.innerHTML = '<p class="ds-fn-msg is-err">' + esc(L().err) + '</p>'; });

    /* ----- exemple joué ----- */
    var real = null;
    function hov(sel, on){ var b = el.querySelector(sel); if(b) b.classList.toggle('is-hov', on); return b; }
    // exemple joué : chaque clic est montré par le curseur du design system (CUKit.tap), puis fait pour de vrai
    var demoRun = 0;
    function playDemo(){
      clearTimers(); var run = ++demoRun;
      var tapK = function(sel){ var b = el.querySelector(sel), K = window.CUKit; return run !== demoRun ? Promise.reject() : K && K.tap && b ? K.tap(b).then(function(){ if(run !== demoRun) throw 0; return b; }) : Promise.resolve(b); };
      var wait = function(ms){ return new Promise(function(r){ later(ms, r); }); };
      wait(1000).then(function(){ return tapK('[data-fn-pick="trade"]'); }).then(function(){ pick('what', 'trade'); return wait(1300); })
        .then(function(){ return tapK('[data-fn-pick="41"]'); }).then(function(){ pick('ship', '41'); return wait(1300); })
        .then(function(){ return tapK('[data-fn-pick="-1"]'); }).then(function(){ pick('from', '-1'); return wait(7200); })
        // routes multi-arrêts : on ouvre la route C (le voyage vers Pyro), sa carte s'anime
        .then(function(){ return tapK('.cu-rt-rc[data-rt="2"]'); }).then(function(b){ if(b) b.click(); })
        .catch(function(){});
    }
    function stopDemo(){ clearTimers(); demoRun++; }
    function setDemo(on){
      if(on && !real){ real = S; S = { mode:'', ship:0, from:0, budget:0, res:0, qty:0, rShip:[], rFrom:[], rRes:[], q:'', demo:true }; start(); playDemo(); }
      else if(!on && real){ clearTimers(); demoRun++; S = real; real = null; start(); }
    }
    insts.push(setDemo);
    return { destroy:function(){ clearTimers(); window.removeEventListener('cu-sell-route', onRoute); window.removeEventListener('cu-hot', onHot); insts = insts.filter(function(x){ return x !== setDemo; }); el.innerHTML = ''; }, go:function(k){ if(f) f.go(k); } };
  }

  /* ---------- page « Commerce » du site ---------- */
  function page(n){
    if(!window.CU || !window.CU.register || !d.getElementById('view-client-dash')){ if((n || 0) < 150) setTimeout(function(){ page((n || 0) + 1); }, 80); return; }
    var el = d.createElement('div'); el.id = 'cuTradePage'; el.className = 'cu-page cu-trade-page'; el.hidden = true;
    var anchor = d.getElementById('view-client-dash'); anchor.parentNode.insertBefore(el, anchor);
    var ui = null, lang = null, want = '';
    function build(){
      if(ui) ui.destroy();
      lang = window.CU.lang();
      ui = mount(el, { lang:function(){ return window.CU.lang(); }, start:want, onEscort:function(x){ try{ window.requestEscort(x); }catch(e){} } });
      want = '';
    }
    window.CU.register('trade', {
      el:function(){ return el; },
      onShow:function(){ if(!ui || lang !== window.CU.lang() || want) build(); }
    });
    // ouvrir directement un parcours (« Où vendre ? » du dashboard)
    window.CUTrade.open = function(mode){ want = mode || ''; if(window.CU.current() === 'trade') build(); else window.CU.go('trade'); };
    // lien depuis une page publique /sell/<ressource> (?sell=<id UEX>) : le parcours « Où vendre ? » s'ouvre avec la ressource choisie
    var link = +new URLSearchParams(location.search).get('sell') || 0;
    if(link > 0){ ls(KEY, Object.assign(ls(KEY) || {}, { res:link, mode:'sell' })); setTimeout(function(){ window.CUTrade.open('sell'); }, 400); }
  }

  /* dashboard : la meilleure route pour le vaisseau et le lieu que le joueur a choisis ici (rien ne vient du jeu) */
  async function best(){
    var st = ls(KEY) || {}; if(!st.ship || !st.from) return null;
    var sh = (await loadShips()).filter(function(x){ return x.id === +st.ship; })[0], R = window.CURoute; if(!sh) return null;
    var en = window.CU && window.CU.lang() === 'en', G = R ? await R.load(st.from).catch(function(){ return null; }) : null, p = G ? R.plan(G, { scu:sh.scu, budget:st.budget || 0 }) : [];
    if(p[0]) return { ship:sh.n, info:R.info(p[0], sh.scu, en) };
    var j = await loadTrade(st.from), x = rankTrade(j.routes || [], sh.scu, st.budget || 0)[0]; if(!x) return null; var r = x.r;
    return { ship:sh.n, info:{ kind:'trade', tid:r.tid, terminal:r.t, place:r.to, loc:r.loc, sys:r.sys, min:x.mins, gm:r.gm, price:r.pd, buy:r.po, qty:x.qty, total:x.gain, crates:null, commodity:r.c, code:r.code, from:j.from.n, via:null, at:Date.now() } };
  }
  // départ guidé : quelques vaisseaux connus, ou ceux dont le nom ressemble à la recherche
  function shipNames(q){
    var l = ships || [], by = function(n){ return l.filter(function(s){ return s.n === n; })[0] || (l.length ? null : { n:n }); };
    return (q ? filter(l, q, function(s){ return s.n + ' ' + s.m; }, 5) : ['Avenger Titan', 'Cutlass Black', 'Freelancer', 'C2 Hercules Starlifter'].map(by)).filter(Boolean);
  }
  function setShip(id){ var st = ls(KEY) || {}; st.ship = id; st.rShip = [id].concat((st.rShip || []).filter(function(x){ return x !== id; })).slice(0, 5); ls(KEY, st); }
  window.CUTrade = { mount:mount, demo:demo, rank:rankTrade, best:best, ships:shipNames, setShip:setShip, loadShips:loadShips };
  if(!/overlay/.test(location.pathname)) page(0);   // le site (l'overlay monte CUTrade dans son propre panneau)
})();
