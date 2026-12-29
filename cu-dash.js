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
      career:'Carrière', careerGo:'Ma boutique ›', kinds:{ jobber:'Jobber', courier:'Coursier', seller:'Vendeur' }, units:{ jobber:'missions', courier:'livraisons', seller:'ventes' }, unit1:{ jobber:'mission', courier:'livraison', seller:'vente' }, toNext:'{n} pour {r}', max:'Rang maximum',
      quick:'Actions rapides', qa:[['crew','Me rendre dispo','Rejoins un équipage'],['where','Commerce','Achat-revente · Où vendre'],['refinery','Raffinerie','Un timer par minerai déposé']],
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
      career:'Career', careerGo:'My shop ›', kinds:{ jobber:'Jobber', courier:'Courier', seller:'Seller' }, units:{ jobber:'missions', courier:'deliveries', seller:'sales' }, unit1:{ jobber:'mission', courier:'delivery', seller:'sale' }, toNext:'{n} to {r}', max:'Top rank',
      quick:'Quick actions', qa:[['crew','Go available','Join a crew'],['where','Trade','Trading · Where to sell'],['refinery','Refinery','A timer for each ore you drop off']],
      market:'New on the market', marketGo:'Whole market ›', mEmpty:'No listing yet today.'
    }
  };
  function T(){ return TXT[L()]; }

  var C = { market:null, shops:{}, marketAt:0, career:null, careerAt:0, loading:false };
  var deck = null, shownSig = '', tick = null;

  /* ------------------------------------------------------------------ données */
  function jobsS(){ try{ return window.CUJobs && window.CUJobs.state ? window.CUJobs.state() : null; }catch(e){ return null; } }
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
  // nouveau rang : la médaille en points, une fois (la première lecture sur cet appareil sert de repère). L'overlay a ses propres alertes.
  function rankUp(uid, o){
    if(!window.CUCareer || document.documentElement.classList.contains('cu-ovengine')) return;
    var n = { jobber:o.jobs, courier:o.deliveries, seller:o.sales, explorer:o.places || 0 }, k = 'cu-ranks:' + uid, old = null, now = {}, up = null; Object.keys(n).forEach(function(c){ now[c] = window.CUCareer.of(c, n[c]).tier; });
    try{ old = JSON.parse(localStorage.getItem(k)); }catch(e){} var save = function(){ try{ localStorage.setItem(k, JSON.stringify(now)); }catch(e){} };
    if(!old){ save(); return; } Object.keys(now).forEach(function(c){ if(now[c] > (old[c] || 1)) up = c; }); if(!up){ save(); return; }
    var P = window.CUPts; if(!P || P.busy() || document.hidden || (window.CUStart && window.CUStart.due()) || document.querySelector('.cu-tv, .cu-jmodal, .cu-rs, .cu-dlg, .modal-overlay:not([hidden])')){ C.careerAt = Date.now() - 270000; return; }   // pas le moment : on réessaie bientôt
    save(); var en = L() === 'en', T = window.CUCareer.TXT[en ? 'en' : 'fr'], r = window.CUCareer.label(window.CUCareer.of(up, n[up]).key, en ? 'en' : 'fr');
    P.play({ obj:'medal', long:1, t:en ? 'New rank' : 'Nouveau rang', s:(en ? 'You are now ' : 'Tu passes ') + T[up] + ' ' + r, land:['.spx.sp-nav [data-go="company"]', '.sp-main .hz-holo'] });
  }
  async function loadCareer(){   // mêmes chiffres que « Ma boutique » (cu-company.js)
    var uid = me(); if(!uid) return;
    var p = prof() || {}, st = null, out = { shop:false, jobs:0, jobsEarned:0, deliveries:0, delivEarned:0, sales:0, sellEarned:0, courier:!!(p.is_courier || p.role === 'admin') };
    try{ var js = jobsS(); st = js && js.stats; if(!st){ var r = await (window.CUKit && window.CUKit.jobStats ? window.CUKit.jobStats(uid) : sb.rpc('job_stats', { p_user:uid })); st = r && r.data; } }catch(e){}
    if(st){ out.jobs = (st.validated || 0) + (st.completed || 0); out.jobsEarned = st.earned || 0; }
    if(out.courier){ try{ var c = await fetchCourierCareerStats(uid); if(c){ out.deliveries = c.deliveries || 0; out.delivEarned = c.totalEarned || 0; } }catch(e){} }
    try{ var sh = await sb.from('marketplace_shops').select('id').eq('id', uid).maybeSingle(); if(sh && sh.data){ out.shop = true; var ss = await fetchSellerShopStats(uid); if(ss){ out.sales = ss.salesCount || 0; out.sellEarned = ss.totalEarned || 0; } } }catch(e){}
    try{ out.places = await window.CUKit.explorer(uid); }catch(e){ out.places = 0; }
    C.career = out; C.careerAt = Date.now(); rankUp(uid, out);
  }
  async function refreshData(force){
    if(C.loading || !me()) return;
    if(window.CU && window.CU.quiet && window.CU.quiet()) return;
    var now = Date.now(), jobs = [];
    // marché et carrière bougent peu : 5 min suffisent (chaque requête = une ligne de log Supabase)
    if(force || !C.market || now - C.marketAt > 300000) jobs.push(loadMarket());
    if(force || !C.career || now - C.careerAt > 300000) jobs.push(loadCareer());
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

  function prioItems(){
    var t = T(), out = [], js = jobsS();
    try{
      var items = window.CUJobs && window.CUJobs.mine ? window.CUJobs.mine() : [];
      items.filter(function(i){ return i.state === 'todo'; }).forEach(function(i){
        out.push({ k:'job', id:i.j.id, ic:'jobs', w:3, t:i.j.title, s:i.pend ? t.pr.review.replace('{n}', i.pend).replace(/\(s\)/g, i.pend > 1 ? 's' : '') : i.act === 'resend' ? t.pr.resend : t.pr.send, hot:true });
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
    // raffinerie (cu-refinery.js) : prêt = en tête, en vert ; en cours = compte à rebours
    if(window.CURefinery) window.CURefinery.prio(L()).forEach(function(r){ out.push({ k:'rf', id:r.id, ic:'rf', w:r.w, t:r.t, s:r.loc, rf:r }); });
    return out.sort(function(a, b){ return b.w - a.w; }).slice(0, 6);
  }
  function prioHtml(){
    var t = T(), items = prioItems();
    var body = items.length ? '<ol class="cu-dk-pl">' + items.map(function(it, i){
      // raffinerie : en cours → compte à rebours (ouvre la page) ; prêt → « ✓ Récupéré » : un clic ici la retire (sur téléphone, c'est le seul endroit)
      if(it.rf){ var rt = window.CURefinery.text(L()); return '<li style="--i:' + i + '"><button type="button" class="cu-dk-pi is-rf' + (it.rf.ready ? ' is-rf-ok' : '') + '" data-dk="' + (it.rf.ready ? 'rfAck' : 'rf') + '" data-id="' + esc(it.id) + '"' + (it.rf.ready ? ' title="' + esc(rt.ackT) + '"' : '') + '>' +
        '<span class="ic">' + RF_IC() + '</span><span class="tx"><b>' + esc(it.t) + '</b><small>' + esc(it.s) + '</small></span>' +
        (it.rf.ready ? '<span class="cu-rf-got">✓ ' + esc(rt.got) + '</span>' : window.CURefinery.cd(it.rf.job) + '<span class="go">›</span>' + window.CURefinery.bar(it.rf.job).replace(/ style="--p:[^"]*"/, '')) + '</button></li>'; }
      return '<li style="--i:' + i + '"><button type="button" class="cu-dk-pi' + (it.hot ? ' hot' : '') + '" data-dk="' + it.k + '" data-id="' + esc(it.id) + '">' +
        '<span class="ic">' + svg(it.ic === 'event' ? 'jobs' : it.ic) + '</span><span class="tx"><b>' + esc(it.t) + '</b><small>' + esc(it.s) + '</small></span><span class="go">›</span></button></li>'; }).join('') + '</ol>' :
      '<div class="cu-dk-calm"><div class="cu-dk-radar" aria-hidden="true"><i></i><i></i><i></i><span></span></div><b>' + esc(t.calm) + '</b><p>' + esc(t.calmS) + '</p></div>';
    return '<section class="cu-dk-t cu-dk-prio" style="--i:1"><header><h3>' + esc(t.prio) + (items.length ? ' <em>' + items.length + '</em>' : '') + '</h3></header><p class="cu-dk-sub">' + esc(t.prioS) + '</p>' + body + '</section>';
  }

  function quietHtml(){
    var t = T();
    return '<section class="cu-dk-t cu-dk-quiet" style="--i:1">' +
      '<div class="cu-dk-qs"><span class="cu-dk-qr" aria-hidden="true"><i></i></span><span class="tx"><small>' + esc(t.prio) + '</small><b>' + esc(t.calm) + '</b><em>' + esc(t.calmS) + '</em></span></div>' +
      '<div class="cu-dk-qs"><span class="cu-dk-qo" aria-hidden="true"><i></i></span><span class="tx"><small>' + esc(t.next) + '</small><b>' + esc(t.noEv) + '</b><em>' + esc(t.noEvS) + '</em></span>' +
        '<button type="button" class="btn-secondary btn-sm" data-dk="newEvent">' + esc(t.newEv) + '</button></div></section>';
  }
  function nextEvent(){   // même règle que l'overlay (CUKit.nextEvent) : le plus proche où je suis inscrit ou organisateur
    var js = jobsS(); if(!js || !window.CUKit || !window.CUKit.nextEvent) return null;
    return window.CUKit.nextEvent(js.jobs, js.myTakes, me());
  }
  function eventHtml(){
    var t = T(), j = nextEvent();
    if(!j) return '<section class="cu-dk-t cu-dk-ev is-empty" style="--i:2"><header><h3>' + esc(t.next) + '</h3></header>' +
      '<div class="cu-dk-ev-empty"><div class="cu-dk-orbit" aria-hidden="true"><i></i></div><b>' + esc(t.noEv) + '</b><p>' + esc(t.noEvS) + '</p><button type="button" class="btn-secondary" data-dk="newEvent">' + esc(t.newEv) + '</button></div></section>';
    var total = 7 * 86400000, ms = Math.max(0, new Date(j.starts_at).getTime() - Date.now());
    var pct = Math.max(0, Math.min(1, 1 - ms / total)), R = 54, Cc = 2 * Math.PI * R;
    var ships = Array.isArray(j.ships) ? j.ships : [];
    var whenTxt = ''; try{ whenTxt = new Intl.DateTimeFormat(L() === 'fr' ? 'fr-FR' : 'en-GB', { weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }).format(new Date(j.starts_at)); }catch(e){}
    var man = window.CUKit ? window.CUKit.manifest(ships, { slots:j.slots, taken:j.taken }, L(), { max:4 }) : '';
    return '<section class="cu-dk-t cu-dk-ev" style="--i:2"><header><h3>' + esc(t.next) + '</h3><small>' + esc(j.system && j.system !== 'Any' ? j.system : '') + '</small></header>' +
      '<div class="cu-dk-ev-b"><div class="cu-dk-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="' + R + '" class="bg"/><circle cx="60" cy="60" r="' + R + '" class="fg" style="--c:' + Cc.toFixed(1) + ';--o:' + (Cc * (1 - pct)).toFixed(1) + '"/></svg>' +
        '<div class="cu-dk-cd" data-cdr="' + esc(j.starts_at) + '"><!--cd-->' + (window.CUKit ? window.CUKit.cd(j.starts_at, L()) : '') + '<!--/cd--></div></div>' +
      '<div class="cu-dk-ev-i"><b class="ttl">' + esc(j.title) + '</b>' + (whenTxt ? '<span class="cu-dk-when">' + esc(whenTxt) + '</span>' : '') + '</div></div>' +
      man +
      '<div class="cu-dk-ev-f"><button type="button" class="btn-primary btn-sm" data-dk="job" data-id="' + esc(j.id) + '">' + esc(t.open) + ' ›</button></div></section>';
  }

  function careerHtml(){
    var t = T(), c = C.career;
    var cards = c && window.CUCareer ? window.CUCareer.html({
      seller:{ on:c.shop, n:c.sales, earned:c.sellEarned },
      courier:{ on:c.courier, n:c.deliveries, earned:c.delivEarned },
      jobber:{ on:true, n:c.jobs, earned:c.jobsEarned },
      explorer:{ on:c.places > 0, n:c.places }
    }, { own:true, lang:L(), fmt:fmt, cta:'data-dk' }) : '';
    return '<section class="cu-dk-t cu-dk-car" style="--i:3"><header><h3>' + esc(t.career) + '</h3><button type="button" class="mk-link" data-dk="company">' + esc(t.careerGo) + '</button></header>' +
      (cards ? '<div class="cu-ph-careers">' + cards + '</div>' : '<p class="cu-dk-sub">…</p>') + '</section>';
  }
  function quickHtml(){
    var t = T();
    return '<section class="cu-dk-t cu-dk-qa" style="--i:4"><header><h3>' + esc(t.quick) + '</h3></header><div class="cu-dk-qg">' +
      t.qa.map(function(q, i){ return '<button type="button" class="cu-dk-q' + (q[0] === 'where' ? ' is-where' : '') + '" data-dk="q-' + q[0] + '" style="--i:' + i + '"' + '><span class="ic">' + (q[0] === 'where' ? WHERE_IC : q[0] === 'refinery' ? RF_IC() : svg(q[0])) + '</span><b>' + esc(q[1]) + '</b><small>' + esc(q[2]) + '</small><span class="ar">↗</span></button>'; }).join('') +
      '</div></section>';
  }

  /* Commerce (cu-trade.js) : l'action rapide ouvre la page Commerce ; la route choisie s'affiche ici en bandeau (CUSell.now) */
  var WHERE_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h13l-3-3"/><path d="M20 17H7l3 3"/></svg>';
  function RF_IC(){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (window.CURefinery ? window.CURefinery.icon : '') + '</svg>'; }
  // route multi-arrêts en cours : sa carte et ses étapes (CURoute, même vue que la page Commerce) sous le bandeau, en tête du dashboard
  // jusqu'à « Terminer » ; tout le reste glisse en dessous
  function sellPanelHtml(){ return '<section class="cu-dk-sellp" id="cuSellP" style="--i:0"><div class="cu-sell-now cu-dk-sell-now" hidden></div><div class="cu-dk-route" hidden></div></section>'; }
  var routeView = null, routeSig = '';
  function syncSell(){
    var p = $('cuSellP'); if(!p) return;
    var nb = p.querySelector('.cu-dk-sell-now'), html = window.CUSell ? window.CUSell.now(LANG, true) : '';
    if(nb.getAttribute('data-h') !== html){ nb.setAttribute('data-h', html); nb.innerHTML = html; }   // pas de ré-animation à chaque passage
    nb.hidden = !html; p.classList.toggle('has-now', !!html);
    var a = window.CUSell && window.CUSell.active(), box = p.querySelector('.cu-dk-route');
    var r = a && a.plan && window.CURoute && window.CURoute.restore ? window.CURoute.restore(a.plan) : null, sig = r ? r.sig + '|' + L() : '';
    if(sig === routeSig && routeView && box.isConnected && box.childNodes.length) return;
    if(routeView){ routeView.destroy(); routeView = null; }
    routeSig = sig; box.hidden = !r; p.classList.toggle('has-route', !!r);
    box.innerHTML = '';
    if(r){ var host = d.createElement('div'); box.appendChild(host); routeView = window.CURoute.view(host, { plans:[r], single:true, lang:function(){ return L(); }, ship:{ scu:a.plan.scu || r.peak || 1 } }); }
  }
  window.addEventListener('cu-sell-route', function(){ syncSell(); });
  window.addEventListener('load', function(){ syncSell(); });   // cu-route.js est chargé après ce fichier

  function marketHtml(){
    var t = T(), list = (C.market || []).slice(0, 6), cards = '';
    try{ cards = list.map(function(l){ return mktCardHtml(l, C.shops); }).join(''); }catch(e){ cards = ''; }
    return '<section class="cu-dk-t cu-dk-mk" style="--i:6"><header><h3>' + esc(t.market) + '</h3><button type="button" class="mk-link" data-dk="market">' + esc(t.marketGo) + '</button></header>' +
      (cards ? '<div class="cu-dk-rail">' + cards + '</div>' : '<p class="cu-dk-sub">' + esc(C.market ? t.mEmpty : '…') + '</p>') + '</section>';
  }

  // activité de la semaine : même composant que l'accueil visiteur (cu-activity.js remplit l'emplacement)
  function actHtml(){ return '<div class="cu-dk-act" style="--i:5"><div class="cu-act-slot" data-act="deck"></div></div>'; }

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
    // tuile par tuile : seule une tuile qui a changé est redessinée (pas d'animation rejouée ailleurs)
    // rien d'urgent et aucun event : une seule ligne d'état au lieu de deux grands encarts vides
    var calm = !prioItems().length && !nextEvent();
    var parts = [sellPanelHtml()].concat(calm ? [quietHtml()] : [prioHtml(), eventHtml()]).concat([careerHtml(), quickHtml(), actHtml(), marketHtml()]);
    var sigs = parts.map(function(h){ return h.replace(/<!--cd-->[\s\S]*?<!--\/cd-->/g, '').replace(/<b class="cu-dk-n" data-to="(\d+)">[^<]*</g, 'N$1'); });
    var first = !shownSig;
    if(first){ deck.innerHTML = parts.join(''); }
    else {
      var old = shownSig.split('\u0001');
      sigs.forEach(function(sg, i){ if(sg !== old[i]){ var cur = deck.children[i]; var tmp = d.createElement('div'); tmp.innerHTML = parts[i]; var nu = tmp.firstElementChild; if(cur) deck.replaceChild(nu, cur); else deck.appendChild(nu); } });
    }
    var joined = sigs.join('\u0001'); if(joined === shownSig) return;
    shownSig = joined;
    if(first && !reduce){ deck.classList.add('enter'); setTimeout(function(){ deck.classList.remove('enter'); }, 1600); }
    countAll(first || animate);
    syncSell();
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
    var dn = e.target.closest('.cu-dk-sell-now [data-sell="done"]'); if(dn){ if(window.CUSell) window.CUSell.clear(); return; }
    var b = e.target.closest('[data-dk]'); if(!b) return;
    var a = b.getAttribute('data-dk'), id = b.getAttribute('data-id');
    try{
      if(a === 'job'){ if(window.CUJobs) window.CUJobs.link(id); }
      else if(a === 'order'){ var c = d.querySelector('#clientCurrentOrders [data-order-id="' + id + '"], #clientCurrentOrders [data-id="' + id + '"]') || $('cuD-cur'); if(c) c.scrollIntoView({ behavior:'smooth', block:'start' }); }
      else if(a === 'newEvent'){ if(window.CUJobs) window.CUJobs.form('event'); }
      else if(a === 'company') window.CU.go('company');
      else if(a === 'cta'){ var k = b.getAttribute('data-v'); if(k === 'courier'){ window.CU.go('jobs'); setTimeout(function(){ try{ window.CUJobs.setTab('courier'); }catch(err){} }, 300); } else if(k === 'jobber') window.CU.go('jobs'); else if(k === 'explorer'){ window.CU.go('org'); if(window.CUOrg) window.CUOrg.open('map'); } else window.CU.go('company'); }
      else if(a === 'market') window.CU.go('market');
      else if(a === 'rfAck'){ if(window.CURefinery) window.CURefinery.ack(b.getAttribute('data-id')); }
      else if(a === 'rf' || a === 'q-refinery'){ if(window.CURefinery) window.CURefinery.open(); }
      else if(a === 'q-where'){ if(window.CUTrade && window.CUTrade.open) window.CUTrade.open(); else window.CU.go('trade'); }
      else if(a === 'q-crew') goAvailable();
    }catch(err){ console.error(err); }
  }

  // « Me rendre dispo » : le formulaire de dispo (cu-crew.js) s'ouvre sur place, rempli avec la dispo en cours s'il y en a une
  function goAvailable(){
    var k = window.CUCrew;
    if(k && k.openForm){ var st = k.state ? k.state() : null; Promise.resolve(st && st.ready ? 0 : k.load && k.load()).then(function(){ k.openForm(); }, function(){ k.openForm(); }); return; }
    window.CU.go('jobs'); setTimeout(function(){ try{ window.CUJobs.setTab('board'); var c = $('cuCrew'); if(c){ c.scrollIntoView({ behavior:'smooth', block:'center' }); var btn = c.querySelector('button'); if(btn) btn.click(); } }catch(err){} }, 350);
  }
  window.goAvailable = goAvailable;

  /* ------------------------------------------------------------------ cycle */
  function visible(){ var v = $('view-client-dash'), t = $('clientTabDeliveries'); return !!(v && !v.hidden && t && !t.hidden && me()); }
  function loop(){
    if(!visible()) return;
    render(false);
    syncSell();
    refreshData(false);
    if(deck && window.CUKit) [].forEach.call(deck.querySelectorAll('[data-cdr]'), function(el){ el.innerHTML = '<!--cd-->' + window.CUKit.cd(el.getAttribute('data-cdr'), L()) + '<!--/cd-->'; });
  }
  function ready(fn){ if(window.CU && window.CU.register && typeof sb !== 'undefined' && $('clientTabDeliveries')) fn(); else setTimeout(function(){ ready(fn); }, 80); }
  // lien depuis une page publique /sell/<ressource> (?sell=<id UEX>) : le parcours « Où vendre ? » s'ouvre avec la ressource choisie
  var sellLink = 0;
  try{
    sellLink = +new URLSearchParams(location.search).get('sell') || 0;
    if(sellLink > 0){ var st = JSON.parse(localStorage.getItem('cu-trade') || '{}') || {}; st.res = sellLink; st.mode = 'sell'; localStorage.setItem('cu-trade', JSON.stringify(st)); }
  }catch(e){}
  ready(function(){
    tick = setInterval(loop, 1000);
    // mini lecteur flottant : visible partout sur le site quand la radio tourne et que le lecteur du dashboard n'est pas à l'écran
    if(window.CUMusic) window.CUMusic.pill(d.body, { lang:function(){ return LANG; }, onOpen:function(){ window.CUMusic.panel(true, { lang:function(){ return LANG; } }); } });
    d.addEventListener('cu:jobs', function(){ if(visible()) render(true); });
    window.addEventListener('cu-refinery', function(){ if(visible()) render(false); });
    var oSL = window.setLang;
    if(typeof oSL === 'function') window.setLang = function(){ var r = oSL.apply(this, arguments); shownSig = ''; if(visible()) render(true); return r; };
    window.CUDeck = { refresh:function(){ shownSig = ''; refreshData(true); } };
    if(sellLink > 0) setTimeout(function(){ if(window.CUTrade && window.CUTrade.open) window.CUTrade.open('sell'); }, 400);
  });
})();
