/* =====================================================================
   COURIERS UNITED · Dashboard « Command Deck »
   Sous l'en-tête animé du dashboard : une grille vivante (bento) qui résume tout ce qui compte maintenant.
     - Pouls de l'univers : jobs ouverts, places d'équipage, joueurs dispo, en ligne + arrivées du marché en défilement
     - Priorités : ce qui attend une action (preuves, commandes, event imminent)
     - Prochain event : compte à rebours en direct
     - Carrière : anneaux de progression jobber / coursier / vendeur
     - Actions rapides, nouveautés du marché
   Données : ce que les autres modules ont déjà chargé (jobs, équipage, commandes) + 2 petites requêtes
   (marché, statistiques de carrière), rafraîchies au plus toutes les 3 minutes et jamais en arrière-plan.
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  function $(id){ return d.getElementById(id); }
  function esc(s){ return window.CU ? window.CU.esc(s) : String(s == null ? '' : s); }
  function me(){ try{ return session ? session.user.id : null; }catch(e){ return null; } }
  function prof(){ try{ return profile || null; }catch(e){ return null; } }
  function L(){ return window.CU && window.CU.lang() === 'en' ? 'en' : 'fr'; }
  function fmt(n){ try{ return fmtNum(n || 0); }catch(e){ return String(n || 0); } }
  var reduce = false; try{ reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}

  var TXT = {
    fr:{
      pulse:'Pouls de l\'univers', live:'en direct',
      pk:{ jobs:'jobs ouverts', seats:'places d\'équipage', crew:'joueurs dispo', online:'en ligne' },
      arrivals:'Arrivées marché',
      prio:'Priorités', prioS:'Ce qui t\'attend, du plus urgent au moins urgent.', calm:'Tout est calme', calmS:'Rien n\'attend ton action. Profites-en pour lancer quelque chose.',
      pr:{ review:'{n} preuve(s) à vérifier', send:'Envoie ta preuve', resend:'Preuve refusée : renvoie-la', order:'Commande', evSoon:'Event dans {t}', host:'Tu organises' },
      ost:{ pending:'en attente d\'un coursier', accepted:'coursier en route vers l\'achat', purchased:'achetée, livraison à venir', in_transit:'en transit vers toi', ready:'prête à être remise' },
      next:'Prochain event', noEv:'Aucun event prévu', noEvS:'Rassemble un équipage : publie le premier.', newEv:'+ Créer un event', open:'Voir l\'event', crewOn:'à bord', started:'En cours',
      career:'Carrière', careerGo:'Mon entreprise ›', kinds:{ jobber:'Jobber', courier:'Coursier', seller:'Vendeur' }, units:{ jobber:'missions', courier:'livraisons', seller:'ventes' }, unit1:{ jobber:'mission', courier:'livraison', seller:'vente' }, toNext:'{n} pour {r}', max:'Rang maximum',
      quick:'Actions rapides', qa:[['buy','Commander','Un coursier achète et livre'],['jobs','Publier un job','Prime, équipage, escorte…'],['sell','Vendre','Mets un objet en vente'],['crew','Me rendre dispo','Rejoins un équipage']],
      market:'Nouveautés du marché', marketGo:'Tout le marché ›', mEmpty:'Pas encore d\'annonce aujourd\'hui.'
    },
    en:{
      pulse:'Universe pulse', live:'live',
      pk:{ jobs:'open jobs', seats:'crew seats', crew:'players available', online:'online' },
      arrivals:'Market arrivals',
      prio:'Priorities', prioS:'What\'s waiting for you, most urgent first.', calm:'All quiet', calmS:'Nothing needs your action. A good time to start something.',
      pr:{ review:'{n} proof(s) to review', send:'Send your proof', resend:'Proof rejected: send it again', order:'Order', evSoon:'Event in {t}', host:'You\'re hosting' },
      ost:{ pending:'waiting for a courier', accepted:'courier heading to buy', purchased:'bought, delivery coming', in_transit:'in transit to you', ready:'ready for handover' },
      next:'Next event', noEv:'No event planned', noEvS:'Gather a crew: post the first one.', newEv:'+ Create an event', open:'View event', crewOn:'aboard', started:'Live now',
      career:'Career', careerGo:'My company ›', kinds:{ jobber:'Jobber', courier:'Courier', seller:'Seller' }, units:{ jobber:'missions', courier:'deliveries', seller:'sales' }, unit1:{ jobber:'mission', courier:'delivery', seller:'sale' }, toNext:'{n} to {r}', max:'Top rank',
      quick:'Quick actions', qa:[['buy','Order','A courier buys and delivers'],['jobs','Post a job','Bounty, crew, escort…'],['sell','Sell','List an item'],['crew','Go available','Join a crew']],
      market:'New on the market', marketGo:'Whole market ›', mEmpty:'No listing yet today.'
    }
  };
  function T(){ return TXT[L()]; }

  var C = { market:null, shops:{}, marketAt:0, career:null, careerAt:0, loading:false };
  var deck = null, shownSig = '', tick = null;

  /* ------------------------------------------------------------------ données */
  function jobsS(){ try{ return window.CUJobs && window.CUJobs.state ? window.CUJobs.state() : null; }catch(e){ return null; } }
  function crewS(){ try{ return window.CUCrew && window.CUCrew.state ? window.CUCrew.state() : null; }catch(e){ return null; } }
  function online(){ try{ return onlineUserIds.size; }catch(e){ return 0; } }
  function orders(){ try{ return clientOrdersCache || []; }catch(e){ return []; } }
  function activeOrders(){ return orders().filter(function(o){ return ['delivered','cancelled'].indexOf(o.status) === -1; }); }

  async function loadMarket(){
    try{
      var r = await sb.from('marketplace_listings').select('*').eq('is_deleted', false).order('created_at', { ascending:false }).limit(8);
      var list = (r && r.data) || [];
      var ids = list.map(function(l){ return l.seller_id; }).filter(function(id, i, a){ return id && a.indexOf(id) === i && !C.shops[id]; });
      if(ids.length){ var s = await sb.from('marketplace_shops').select('id,shop_name').in('id', ids); ((s && s.data) || []).forEach(function(x){ C.shops[x.id] = { shop_name:x.shop_name }; }); }
      C.market = list;
    }catch(e){ C.market = C.market || []; }
    C.marketAt = Date.now();
  }
  async function loadCareer(){
    var uid = me(); if(!uid) return;
    var p = prof() || {}, out = { jobber:0, courier:null, seller:null };
    try{ var js = jobsS(); var st = js && js.stats; if(!st){ var r = await sb.rpc('job_stats', { p_user:uid }); st = r && r.data; } out.jobber = st ? (st.validated || 0) + (st.completed || 0) : 0; }catch(e){}
    if(p.is_courier || p.role === 'admin'){ try{ var c = await fetchCourierCareerStats(uid); out.courier = c ? c.deliveries || 0 : 0; }catch(e){ out.courier = 0; } }
    try{ var sh = await sb.from('marketplace_shops').select('id').eq('id', uid).maybeSingle(); if(sh && sh.data){ var ss = await fetchSellerShopStats(uid); out.seller = ss ? ss.salesCount || 0 : 0; } }catch(e){}
    C.career = out; C.careerAt = Date.now();
  }
  async function refreshData(force){
    if(C.loading || !me()) return;
    if(window.CU && window.CU.quiet && window.CU.quiet()) return;
    var now = Date.now(), jobs = [];
    if(force || !C.market || now - C.marketAt > 180000) jobs.push(loadMarket());
    if(force || !C.career || now - C.careerAt > 180000) jobs.push(loadCareer());
    if(!jobs.length) return;
    C.loading = true;
    try{ await Promise.all(jobs); }finally{ C.loading = false; }
    render(true);
  }

  /* ------------------------------------------------------------------ rendu */
  function svg(k){ try{ return window.CU.svg(k); }catch(e){ return ''; } }
  function countUp(n){ return '<b class="cu-dk-n" data-to="' + (+n || 0) + '">' + (reduce ? fmt(n) : '0') + '</b>'; }
  function until(iso){
    var ms = new Date(iso).getTime() - Date.now(); if(ms <= 0) return null;
    var s = Math.floor(ms / 1000), dd = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    function p(x){ return (x < 10 ? '0' : '') + x; }
    return dd ? dd + 'j ' + p(h) + ':' + p(m) + ':' + p(ss) : p(h) + ':' + p(m) + ':' + p(ss);
  }
  function short(iso){ var ms = new Date(iso).getTime() - Date.now(); var h = Math.floor(ms / 3600000), m = Math.max(1, Math.round(ms % 3600000 / 60000)); return h ? h + ' h ' + (m < 10 ? '0' : '') + m : m + ' min'; }

  function pulseHtml(){
    var t = T(), js = jobsS(), cs = crewS(), jobs = js ? js.jobs || [] : [];
    var open = jobs.filter(function(j){ return j.status === 'open'; });
    var seats = open.reduce(function(a, j){ return a + Math.max(0, (j.slots || 1) - (j.taken || 0)); }, 0);
    var crew = cs && cs.list ? cs.list.length : 0;
    var cells = [['jobs', open.length], ['seats', seats], ['crew', crew], ['online', online()]];
    var arr = (C.market || []).slice(0, 8).map(function(l){ return '<span><i></i>' + esc(l.item_name || '') + ' <em>' + fmt(l.price) + ' aUEC</em></span>'; }).join('');
    return '<section class="cu-dk-t cu-dk-pulse" style="--i:0">' +
      '<header><h3><i class="cu-dk-live"></i>' + esc(t.pulse) + '</h3><small>' + esc(t.live) + '</small></header>' +
      '<div class="cu-dk-pk">' + cells.map(function(c, i){ return '<div style="--i:' + i + '">' + countUp(c[1]) + '<span>' + esc(t.pk[c[0]]) + '</span><svg class="cu-dk-spark" viewBox="0 0 60 16" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12 L8 10 L14 13 L22 6 L30 9 L38 4 L46 8 L54 3 L60 6"/></svg></div>'; }).join('') + '</div>' +
      (arr ? '<div class="cu-dk-tick" aria-label="' + esc(t.arrivals) + '"><b>' + esc(t.arrivals) + '</b><div class="cu-dk-tick-v"><div class="cu-dk-tick-r">' + arr + arr + '</div></div></div>' : '') +
      '</section>';
  }

  function prioItems(){
    var t = T(), out = [], js = jobsS();
    try{
      var items = window.CUJobs && window.CUJobs.mine ? window.CUJobs.mine() : [];
      items.filter(function(i){ return i.state === 'todo'; }).forEach(function(i){
        out.push({ k:'job', id:i.j.id, ic:'jobs', w:3, t:i.j.title, s:i.pend ? t.pr.review.replace('{n}', i.pend) : i.act === 'resend' ? t.pr.resend : t.pr.send, hot:true });
      });
    }catch(e){}
    activeOrders().forEach(function(o){
      var names = (o.items || []).map(function(it){ return it.name; }).slice(0, 2).join(', ');
      out.push({ k:'order', id:o.id, ic:'orders', w:o.status === 'in_transit' ? 2 : 1, t:t.pr.order + ' · ' + (names || '—'), s:t.ost[o.status] || o.status, hot:o.status === 'in_transit' });
    });
    if(js){
      var uid = me(), soon = Date.now() + 24 * 3600000;
      (js.jobs || []).filter(function(j){ return j.starts_at && (j.status === 'open' || j.status === 'full') && new Date(j.starts_at).getTime() > Date.now() && new Date(j.starts_at).getTime() < soon &&
        (j.poster_id === uid || j.cohost_id === uid || (js.myTakes && js.myTakes[j.id] && js.myTakes[j.id].status !== 'abandoned')); })
        .forEach(function(j){ out.push({ k:'job', id:j.id, ic:'event', w:2, t:j.title, s:t.pr.evSoon.replace('{t}', short(j.starts_at)) + (j.poster_id === uid ? ' · ' + t.pr.host : '') }); });
    }
    return out.sort(function(a, b){ return b.w - a.w; }).slice(0, 5);
  }
  function prioHtml(){
    var t = T(), items = prioItems();
    var body = items.length ? '<ol class="cu-dk-pl">' + items.map(function(it, i){
      return '<li style="--i:' + i + '"><button type="button" class="cu-dk-pi' + (it.hot ? ' hot' : '') + '" data-dk="' + it.k + '" data-id="' + esc(it.id) + '">' +
        '<span class="ic">' + svg(it.ic === 'event' ? 'jobs' : it.ic) + '</span><span class="tx"><b>' + esc(it.t) + '</b><small>' + esc(it.s) + '</small></span><span class="go">›</span></button></li>'; }).join('') + '</ol>' :
      '<div class="cu-dk-calm"><div class="cu-dk-radar" aria-hidden="true"><i></i><i></i><i></i><span></span></div><b>' + esc(t.calm) + '</b><p>' + esc(t.calmS) + '</p></div>';
    return '<section class="cu-dk-t cu-dk-prio" style="--i:1"><header><h3>' + esc(t.prio) + (items.length ? ' <em>' + items.length + '</em>' : '') + '</h3></header><p class="cu-dk-sub">' + esc(t.prioS) + '</p>' + body + '</section>';
  }

  function nextEvent(){
    var js = jobsS(); if(!js) return null;
    var from = Date.now() - 3 * 3600000;
    return (js.jobs || []).filter(function(j){ return j.category === 'event' && (j.status === 'open' || j.status === 'full') && j.starts_at && new Date(j.starts_at).getTime() >= from; })
      .sort(function(a, b){ return new Date(a.starts_at) - new Date(b.starts_at); })[0] || null;
  }
  function eventHtml(){
    var t = T(), j = nextEvent();
    if(!j) return '<section class="cu-dk-t cu-dk-ev is-empty" style="--i:2"><header><h3>' + esc(t.next) + '</h3></header>' +
      '<div class="cu-dk-ev-empty"><div class="cu-dk-orbit" aria-hidden="true"><i></i></div><b>' + esc(t.noEv) + '</b><p>' + esc(t.noEvS) + '</p><button type="button" class="btn-secondary" data-dk="newEvent">' + esc(t.newEv) + '</button></div></section>';
    var left = until(j.starts_at), total = 7 * 86400000, ms = Math.max(0, new Date(j.starts_at).getTime() - Date.now());
    var pct = Math.max(0, Math.min(1, 1 - ms / total)), R = 54, Cc = 2 * Math.PI * R;
    var ships = Array.isArray(j.ships) ? j.ships : [];
    return '<section class="cu-dk-t cu-dk-ev" style="--i:2"><header><h3>' + esc(t.next) + '</h3><small>' + esc(j.system && j.system !== 'Any' ? j.system : '') + '</small></header>' +
      '<div class="cu-dk-ev-b"><div class="cu-dk-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="' + R + '" class="bg"/><circle cx="60" cy="60" r="' + R + '" class="fg" style="--c:' + Cc.toFixed(1) + ';--o:' + (Cc * (1 - pct)).toFixed(1) + '"/></svg>' +
        '<div class="cu-dk-cd"><small>T-</small><b data-cd="' + esc(j.starts_at) + '">' + esc(left || t.started) + '</b></div></div>' +
      '<div class="cu-dk-ev-i"><b class="ttl">' + esc(j.title) + '</b>' +
        (ships.length ? '<div class="cu-dk-ships">' + ships.slice(0, 3).map(function(s){ var f = Math.min(1, (s.taken || 0) / (s.slots || 1)); return '<div><span>' + esc(s.name) + '</span><i style="--f:' + f.toFixed(2) + '"></i><em>' + (s.taken || 0) + '/' + s.slots + '</em></div>'; }).join('') + '</div>' :
          '<div class="cu-dk-ships"><div><span>' + esc(t.crewOn) + '</span><i style="--f:' + Math.min(1, (j.taken || 0) / (j.slots || 1)).toFixed(2) + '"></i><em>' + (j.taken || 0) + '/' + (j.slots || 1) + '</em></div></div>') +
        '<button type="button" class="btn-primary btn-sm" data-dk="job" data-id="' + esc(j.id) + '">' + esc(t.open) + ' ›</button></div></div></section>';
  }

  function careerHtml(){
    var t = T(), c = C.career || { jobber:0, courier:null, seller:null };
    var kinds = ['jobber', 'courier', 'seller'].filter(function(k){ return c[k] !== null && c[k] !== undefined; });
    var R = 30, Cc = 2 * Math.PI * R;
    return '<section class="cu-dk-t cu-dk-car" style="--i:3"><header><h3>' + esc(t.career) + '</h3><button type="button" class="mk-link" data-dk="company">' + esc(t.careerGo) + '</button></header><div class="cu-dk-rings">' +
      kinds.map(function(k, i){
        var n = c[k] || 0, r = window.CURanks ? window.CURanks.of(k, n) : { pct:0, key:'', next:null, nextAt:null, tier:1 };
        var lbl = window.CURanks ? window.CURanks.label(r.key) : r.key, nl = r.next && window.CURanks ? window.CURanks.label(r.next) : '';
        var ic = window.CURanks ? window.CURanks.svg(k, r.tier) : '';
        return '<div class="cu-dk-rg k-' + k + '" style="--i:' + i + '"><div class="ring"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="' + R + '" class="bg"/><circle cx="36" cy="36" r="' + R + '" class="fg" style="--c:' + Cc.toFixed(1) + ';--o:' + (Cc * (1 - r.pct / 100)).toFixed(1) + '"/></svg><span class="ic">' + ic + '</span></div>' +
          '<div class="tx"><small>' + esc(t.kinds[k]) + '</small><b>' + esc(lbl) + '</b><span>' + countUp(n) + ' ' + esc(n > 1 ? t.units[k] : t.unit1[k]) + '</span><em>' + esc(r.nextAt != null ? t.toNext.replace('{n}', r.nextAt - n).replace('{r}', nl) : t.max) + '</em></div></div>';
      }).join('') + '</div></section>';
  }

  function quickHtml(){
    var t = T();
    return '<section class="cu-dk-t cu-dk-qa" style="--i:4"><header><h3>' + esc(t.quick) + '</h3></header><div class="cu-dk-qg">' +
      t.qa.map(function(q, i){ return '<button type="button" class="cu-dk-q" data-dk="q-' + q[0] + '" style="--i:' + i + '"><span class="ic">' + svg(q[0]) + '</span><b>' + esc(q[1]) + '</b><small>' + esc(q[2]) + '</small><span class="ar">↗</span></button>'; }).join('') +
      '</div></section>';
  }

  function marketHtml(){
    var t = T(), list = (C.market || []).slice(0, 6), cards = '';
    try{ cards = list.map(function(l){ return mktCardHtml(l, C.shops); }).join(''); }catch(e){ cards = ''; }
    return '<section class="cu-dk-t cu-dk-mk" style="--i:5"><header><h3>' + esc(t.market) + '</h3><button type="button" class="mk-link" data-dk="market">' + esc(t.marketGo) + '</button></header>' +
      (cards ? '<div class="cu-dk-rail">' + cards + '</div>' : '<p class="cu-dk-sub">' + esc(C.market ? t.mEmpty : '…') + '</p>') + '</section>';
  }

  function render(animate){
    var host = $('clientTabDeliveries'); if(!host || !me()) return;
    if(!deck){
      deck = d.createElement('div'); deck.id = 'cuDeck'; deck.className = 'cu-deck';
      deck.addEventListener('click', onClick);
      deck.addEventListener('pointermove', onMove);
    }
    var head = $('cuHomeHead');
    var anchor = head ? head.nextSibling : host.firstChild;
    if(deck.parentNode !== host || (head && deck.previousSibling !== head)) host.insertBefore(deck, anchor);
    var html = pulseHtml() + prioHtml() + eventHtml() + careerHtml() + quickHtml() + marketHtml();
    var sig = html.replace(/data-cd="[^"]*">[^<]*</g, '').replace(/<b class="cu-dk-n" data-to="(\d+)">[^<]*</g, 'N$1');
    if(sig === shownSig) return;
    var first = !shownSig;
    shownSig = sig; deck.innerHTML = html;
    deck.classList.toggle('in', true);
    if(first && !reduce){ deck.classList.add('enter'); setTimeout(function(){ deck.classList.remove('enter'); }, 1600); }
    countAll(first || animate);
    d.body.classList.add('cu-deck-on');
    d.body.classList.toggle('cu-deck-noact', !activeOrders().length);
  }
  function countAll(anim){
    [].forEach.call(deck.querySelectorAll('.cu-dk-n'), function(el){
      var to = +el.getAttribute('data-to') || 0;
      if(!anim || reduce || to === 0){ el.textContent = fmt(to); return; }
      var t0 = performance.now(), dur = 900 + Math.min(600, to * 8);
      (function step(now){ var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(Math.round(to * e)); if(p < 1) requestAnimationFrame(step); })(t0);
    });
  }
  function onMove(e){   // lueur qui suit le curseur sur la tuile survolée
    var tile = e.target.closest && e.target.closest('.cu-dk-t'); if(!tile) return;
    var r = tile.getBoundingClientRect(); tile.style.setProperty('--mx', (e.clientX - r.left) + 'px'); tile.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }
  function onClick(e){
    var b = e.target.closest('[data-dk]'); if(!b) return;
    var a = b.getAttribute('data-dk'), id = b.getAttribute('data-id');
    try{
      if(a === 'job'){ if(window.CUJobs) window.CUJobs.link(id); }
      else if(a === 'order'){ var c = d.querySelector('#clientCurrentOrders [data-order-id="' + id + '"], #clientCurrentOrders [data-id="' + id + '"]') || $('cuD-cur'); if(c) c.scrollIntoView({ behavior:'smooth', block:'start' }); }
      else if(a === 'newEvent'){ if(window.CUJobs) window.CUJobs.form('event'); }
      else if(a === 'company') window.CU.go('company');
      else if(a === 'market') window.CU.go('market');
      else if(a === 'q-buy') openCreateOrder();
      else if(a === 'q-jobs'){ if(window.CUJobs) window.CUJobs.form(); }
      else if(a === 'q-sell') openSellerCreateOption('listing');
      else if(a === 'q-crew'){ window.CU.go('jobs'); setTimeout(function(){ try{ window.CUJobs.setTab('board'); var c = $('cuCrew'); if(c){ c.scrollIntoView({ behavior:'smooth', block:'center' }); var btn = c.querySelector('button'); if(btn) btn.click(); } }catch(err){} }, 350); }
    }catch(err){ console.error(err); }
  }

  /* ------------------------------------------------------------------ cycle */
  function visible(){ var v = $('view-client-dash'), t = $('clientTabDeliveries'); return !!(v && !v.hidden && t && !t.hidden && me()); }
  function loop(){
    if(!visible()) return;
    render(false);
    refreshData(false);
    if(deck) [].forEach.call(deck.querySelectorAll('[data-cd]'), function(el){ var v = until(el.getAttribute('data-cd')); el.textContent = v || T().started; });
  }
  function ready(fn){ if(window.CU && window.CU.register && typeof sb !== 'undefined' && $('clientTabDeliveries')) fn(); else setTimeout(function(){ ready(fn); }, 80); }
  ready(function(){
    tick = setInterval(loop, 1000);
    d.addEventListener('cu:jobs', function(){ if(visible()) render(true); });
    var oSL = window.setLang;
    if(typeof oSL === 'function') window.setLang = function(){ var r = oSL.apply(this, arguments); shownSig = ''; if(visible()) render(true); return r; };
    window.CUDeck = { refresh:function(){ shownSig = ''; refreshData(true); } };
  });
})();
