/* =====================================================================
   COURIERS UNITED · « Ma boutique » : une seule page, sans sous-onglets
   Pour soi comme pour un visiteur, la fiche d'un joueur réunit tout :
     1. le profil : bannière (couleur, texture et cadre animé choisis dans l'éditeur), logo, nom,
        pseudo RSI, statut, bio, chiffres et actions. Un seul en-tête pour soi, les visiteurs,
        les réglages et l'aperçu de l'éditeur (cu-custom.js) ; en Quantum, cu-sp.js l'héberge et
        ajoute les onglets (Annonces, Blueprints, Recherchés, Carrière, Succès) ;
     2. le shop (annonces, blueprints, objets recherchés) ;
     3. tous les succès (vendeur + coursier).
   Les réglages du compte s'ouvrent depuis le bouton « Réglages » (page à part).
   Les missions de coursier sont désormais dans l'onglet Jobs (cu-jobs.js).
   Tout s'appuie sur la page shop existante d'index.html : sa logique est conservée.
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var $ = function(id){ return d.getElementById(id); };

  var TXT = {
    fr:{
      seller:'Vendeur', courier:'Coursier', jobber:'Jobber', explorer:'Explorateur',
      unit:{ seller:'ventes', courier:'livraisons', jobber:'missions' },
      earned:'aUEC gagnés', next:'encore {n} pour {r}', max:'Rang maximum',
      off:{ seller:'Pas encore de shop', courier:'Pas encore coursier', jobber:'Aucune mission' },
      cta:{ seller:'Ouvrir mon shop', courier:'Devenir coursier', jobber:'Voir les jobs' },
      contact:'Message', share:'Partager', copy:'Copier le pseudo RSI', copied:'Pseudo copié : ', stats:['ventes', 'livraisons', 'missions', 'succès'], on:'En ligne', edit:'Personnaliser', settings:'Réglages', admin:'Fiche admin',
      newL:'Annonce', shipE:'Changer mon vaisseau principal', shipA:'Ajouter mon vaisseau', since:'Membre depuis', back:'Retour', backCo:'Ma boutique',
      ach:'Succès', achS:'Ce que ce joueur a accompli sur Couriers United.', achSeller:'Vendeur', achCourier:'Coursier',
      careerT:'Carrières',
      tabs:{ listings:'Annonces', blueprints:'Blueprints', requests:'Recherchés' },
      add:{ listings:'Nouvelle annonce', blueprints:'Nouveau blueprint', requests:'Objet recherché' },
      seeAll:'Tout voir', shopT:'Shop',
      empty:{ listings:['Aucune annonce en ligne', 'Mets un objet en vente : il apparaît aussi sur le marché.'], blueprints:['Aucun blueprint', 'Propose un craft sur commande à partir de tes blueprints.'], requests:['Aucun objet recherché', 'Dis aux autres joueurs ce que tu cherches à acheter.'] },
      emptyV:{ listings:'Rien en vente pour le moment.', blueprints:'Aucun blueprint proposé.', requests:'Aucun objet recherché.' }
    },
    en:{
      seller:'Seller', courier:'Courier', jobber:'Jobber', explorer:'Explorer',
      unit:{ seller:'sales', courier:'deliveries', jobber:'missions' },
      earned:'aUEC earned', next:'{n} more for {r}', max:'Top rank',
      off:{ seller:'No shop yet', courier:'Not a courier yet', jobber:'No mission yet' },
      cta:{ seller:'Open my shop', courier:'Become a courier', jobber:'See jobs' },
      contact:'Message', share:'Share', copy:'Copy the RSI handle', copied:'Handle copied: ', stats:['sales', 'deliveries', 'missions', 'achievements'], on:'Online', edit:'Customize', settings:'Settings', admin:'Admin file',
      newL:'New listing', shipE:'Change my main ship', shipA:'Add my ship', since:'Member since', back:'Back', backCo:'My shop',
      ach:'Achievements', achS:'What this player has achieved on Couriers United.', achSeller:'Seller', achCourier:'Courier',
      careerT:'Careers',
      tabs:{ listings:'Listings', blueprints:'Blueprints', requests:'Wanted' },
      add:{ listings:'New listing', blueprints:'New blueprint', requests:'Wanted item' },
      seeAll:'See all', shopT:'Shop',
      empty:{ listings:['No listing online', 'Put an item up for sale: it also shows on the market.'], blueprints:['No blueprint', 'Offer crafting on demand from your blueprints.'], requests:['No wanted item', 'Tell other players what you want to buy.'] },
      emptyV:{ listings:'Nothing for sale right now.', blueprints:'No blueprint offered.', requests:'No wanted item.' }
    }
  };
  function L(){ return window.CU ? window.CU.lang() : 'fr'; }
  function T(){ return TXT[L()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function vis(id){ var el = $(id); return !!(el && !el.hidden); }
  function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function myProfile(){ try{ return profile || null; }catch(e){ return null; } }
  function fmt(n){ try{ return fmtNum(n || 0); }catch(e){ return String(n || 0); } }
  function views(){ try{ return availableViews(); }catch(e){ return ['client']; } }
  function isAdmin(){ var p = myProfile(); return !!(p && p.role === 'admin'); }

  /* ------------------------------------------------------------------ données (cache par joueur) */
  var C = {};
  function data(id){
    if(!id) return null;
    var c = C[id];
    if(c && id === me() && myProfile()) c.prof = myProfile();
    if(c && Date.now() - c.at < 60000 && c.own === (id === me())) return c;
    // données périmées : on garde l'ancien affichage pendant que les nouvelles arrivent
    var o = c && c.own === (id === me()) ? c : null;
    c = C[id] = { at:Date.now(), own:(id === me()), shop:o ? o.shop : undefined, prof:(id === me() ? myProfile() : null) || (o && o.prof), stats:o ? o.stats : {}, ach:o && o.ach, lists:o && o.lists };
    load(id, c);
    return c;
  }
  // les requêtes Supabase sont des « thenables » sans .catch : on les enveloppe
  function safe(fn){ try{ return Promise.resolve(fn()).catch(function(){ return null; }); }catch(e){ return Promise.resolve(null); } }
  function rows(r){ return (r && r.data) || []; }
  // la fiche d'un objet (tiroir du Market) lit cet index : on y ajoute ce que le Market n'a pas encore chargé
  function index(id, c){
    try{
      var sel = Object.assign({}, c.prof || {}, c.shop ? { shop_name:c.shop.shop_name, location_system:c.shop.location_system } : {});
      c.lists.listings.forEach(function(x){ if(!listingDetailIndex[x.id]) listingDetailIndex[x.id] = { type:'listing', data:x, seller:sel, isOwner:id === me() }; });
      c.lists.blueprints.forEach(function(x){ if(!listingDetailIndex[x.id]) listingDetailIndex[x.id] = { type:'blueprint', data:x, seller:sel, isOwner:id === me() }; });
    }catch(e){}
  }
  function changed(){ render(); if(window.CUSp) window.CUSp.render(); }
  async function load(id, c){
    try{
      var q = await Promise.all([
        sb.from('marketplace_shops').select('*').eq('id', id).maybeSingle(),
        id === me() ? Promise.resolve({ data: myProfile() }) : sb.from('profiles').select('id,rsi_handle,discord_username,avatar_url,is_courier,is_seller,role,created_at,ship_class,ship_name').eq('id', id).maybeSingle(),
        sb.from('marketplace_listings').select('*').eq('seller_id', id).eq('is_deleted', false).order('created_at', { ascending:false }).limit(60),
        sb.from('blueprints').select('*').eq('seller_id', id).eq('is_deleted', false).order('created_at', { ascending:false }).limit(60),
        sb.from('resource_requests').select('*').eq('seller_id', id).eq('status', 'open').order('created_at', { ascending:false }).limit(60),
        (window.CUKit && window.CUKit.jobStats ? window.CUKit.jobStats(id) : sb.rpc('job_stats', { p_user:id }))
      ]);
      c.shop = (q[0] && q[0].data) || null;
      c.prof = (q[1] && q[1].data) || c.prof || null;
      c.lists = { listings:rows(q[2]), blueprints:rows(q[3]), requests:rows(q[4]) };
      c.stats.listings = c.lists.listings.length; c.stats.bps = c.lists.blueprints.length; c.stats.req = c.lists.requests.length;
      index(id, c);
      var js = (q[5] && q[5].data) || {};
      c.stats.jobs = (js.validated || 0) + (js.completed || 0);
      c.stats.jobsEarned = js.earned || 0;
      changed();
      var isCourier = c.prof && (c.prof.is_courier || c.prof.role === 'admin');
      var extra = await Promise.all([
        safe(function(){ return c.shop ? fetchSellerShopStats(id) : null; }),
        safe(function(){ return isCourier ? fetchCourierCareerStats(id) : null; }),
        safe(function(){ return window.CUKit && window.CUKit.explorer ? window.CUKit.explorer(id) : 0; })
      ]);
      if(extra[0]){ c.stats.sales = extra[0].salesCount || 0; c.stats.sellEarned = extra[0].totalEarned || 0; }
      c.stats.deliveries = extra[1] ? (extra[1].deliveries || 0) : 0;
      c.stats.delivEarned = extra[1] ? (extra[1].totalEarned || 0) : 0;
      c.stats.places = extra[2] || 0;
      c.stats.ready = true;
      if(window.CUAch){
        c.ach = await window.CUAch.load(id, true); var n = 0;
        Object.keys(c.ach || {}).forEach(function(k){ var v = c.ach[k]; if(v && v.size != null) n += v.size; else if(Array.isArray(v)) n += v.length; });
        c.stats.ach = n;
      }
      changed();
    }catch(e){ console.warn('company', e); }
  }

  /* ------------------------------------------------------------------ contexte */
  var cur = null;
  function ctx(){
    if(vis('view-seller-shop')){
      var sid = null; try{ sid = shopViewingSellerId; }catch(e){}
      if(vis('sellerBlocked')) sid = me();
      return sid ? { view:'view-seller-shop', id:sid, mode:'page' } : null;
    }
    if(vis('view-profile') && me()) return { view:'view-profile', id:me(), mode:'settings' };
    if(vis('view-public-profile')){ var pid = null; try{ pid = viewingProfileId; }catch(e){} return pid ? { view:'view-public-profile', id:pid, mode:'admin' } : null; }
    return null;
  }

  /* ------------------------------------------------------------------ en-tête + carrières */
  var SHARE = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/></svg>';
  var GEAR = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/></svg>';
  function careers(id, c){   // rendu commun : cu-career.js (mêmes cartes sur le dashboard et dans l'overlay)
    var own = id === me(), p = c.prof || {}, s = c.stats || {};
    var data = {
      seller:{ on:!!c.shop, n:s.sales, earned:s.sellEarned },
      courier:{ on:!!(p.is_courier || p.role === 'admin'), n:s.deliveries, earned:s.delivEarned },
      jobber:{ on:(s.jobs || 0) > 0 || own || !!me(), n:s.jobs, earned:s.jobsEarned },
      explorer:{ on:(s.places || 0) > 0, n:s.places }
    };
    return window.CUCareer ? window.CUCareer.html(data, { own:own, lang:L(), fmt:fmt }) : '';
  }
  function ic(p){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; }
  // insignes de rang (à la Discord) : seulement les carrières commencées
  function badges(c){
    var K = window.CUCareer, s = c.stats || {}; if(!K || !s.ready) return '';
    var h = [['seller', s.sales], ['courier', s.deliveries], ['jobber', s.jobs], ['explorer', s.places]].filter(function(x){ return x[1] > 0; }).map(function(x){
      var r = K.of(x[0], x[1]), n = T()[x[0]] + ' · ' + K.label(r.key, L());
      return '<span class="cu-ph-bdg c-' + x[0] + '" role="img" title="' + esc(n) + '" aria-label="' + esc(n) + '">' + K.svg(x[0], r.tier) + '</span>';
    }).join('');
    return h && '<span class="cu-ph-bdgs">' + h + '</span>';
  }
  function online(id){ try{ return onlineUserIds.has(id); }catch(e){ return false; } }
  function headHtml(id, c, mode){
    var t = T(), own = id === me(), shop = c.shop || null, p = c.prof || null, s = c.stats || {}, set = mode === 'settings', sp = inSp();
    var pname = p ? (p.rsi_handle || p.discord_username || '') : '';
    var name = (shop && shop.shop_name) || pname || '—';
    var pic = (shop && shop.logo_url) || (p && p.avatar_url);
    var logo = pic ? '<img decoding="async" src="' + esc(pic) + '" alt="">' : '<span>' + esc((name || '?').charAt(0).toUpperCase()) + '</span>';
    var loc = shop && shop.location_system ? (shop.location_name ? shop.location_name + ' · ' : '') + shop.location_system : '';
    var since = '', created = (shop && shop.created_at) || (p && p.created_at);
    if(created){ try{ since = new Date(created).toLocaleDateString(L() === 'en' ? 'en-GB' : 'fr-FR', { month:'short', year:'numeric' }); }catch(e){} }
    var meta = [];
    if(loc) meta.push('<span>' + ic('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/>') + esc(loc) + '</span>');
    // le vaisseau principal : sur ma page, un clic le change (cu-start.js)
    var ship = p ? [p.ship_name, p.ship_class].filter(Boolean).join(' · ') : '', shipIc = ic('<path d="M12 3 19 20l-7-3.8L5 20z"/>');
    if(own && !set && window.CUStart) meta.push('<button type="button" class="cu-ph-ship" data-ph="ship" title="' + esc(t.shipE) + '">' + shipIc + esc(ship || t.shipA) + '</button>');
    else if(ship) meta.push('<span>' + shipIc + esc(ship) + '</span>');
    if(since) meta.push('<span>' + ic('<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/>') + esc(t.since) + ' ' + esc(since) + '</span>');
    var canSell = !!shop || (p && (p.is_seller || p.role === 'admin'));
    var share = shop ? '<button type="button" class="gear-btn" data-ph="share" title="' + esc(t.share) + '" aria-label="' + esc(t.share) + '">' + SHARE + '</button>' : '';
    var actions = set ? '' : own
      ? (canSell ? '<button type="button" class="btn-primary" data-ph="new">+ ' + esc(t.newL) + '</button><button type="button" class="btn-secondary" data-ph="edit">' + esc(t.edit) + '</button>' : '') +
        '<button type="button" class="gear-btn" data-ph="settings" title="' + esc(t.settings) + '" aria-label="' + esc(t.settings) + '">' + GEAR + '</button>' + share
      : (me() ? '<button type="button" class="btn-primary" data-ph="msg">' + esc(t.contact) + '</button>' : '') + '<span class="cu-ph-upv"></span>' + share +
        (isAdmin() && mode === 'page' ? '<button type="button" class="btn-secondary" data-ph="admin">' + esc(t.admin) + '</button>' : '') +
        (me() && window.CUSafety ? '<button type="button" class="gear-btn cu-sf-btn" data-safety="' + esc(id) + '" data-name="' + esc(pname || (shop && shop.shop_name) || '') + '" aria-haspopup="menu" title="' + esc(window.CUSafety.t().more) + '" aria-label="' + esc(window.CUSafety.t().more) + '"><span aria-hidden="true">⋯</span></button>' : '');
    var n = [s.sales, s.deliveries, s.jobs, s.ach], to = ['career', 'career', 'career', 'ach'], el = sp ? 'button type="button"' : 'div';
    var stats = set ? '' : '<div class="cu-ph-stats">' + n.map(function(v, i){
      var ok = i < 3 ? s.ready : v != null;
      return '<' + el + (sp ? ' data-ph="tab" data-v="' + to[i] + '"' : '') + '><b>' + (ok ? esc(fmt(v)) : '—') + '</b><span>' + esc(t.stats[i]) + '</span></' + el.split(' ')[0] + '>'; }).join('') + '</div>';
    var car = set || sp ? '' : careers(id, c);
    return '<div class="cu-ph-body">' +
        '<div class="cu-ph-logo"><div>' + logo + '</div>' + (!own && online(id) ? '<i class="cu-ph-on" title="' + esc(t.on) + '"></i>' : '') + '</div>' +
        '<div class="cu-ph-id">' +
          '<div class="cu-ph-nm"><h1 class="cu-ph-name">' + esc(name) + '</h1>' + badges(c) + '</div>' +
          '<div class="cu-ph-sub">' + (pname ? '<button type="button" class="cu-ph-handle" data-ph="copy" data-v="' + esc(pname) + '" title="' + esc(t.copy) + '">@' + esc(pname) + ic('<path d="M9 9h11v11H9zM5 15H4V4h11v1"/>') + '</button>' : '') + '</div>' +
          (shop && shop.description && !set ? '<p class="cu-ph-desc">' + esc(shop.description) + '</p>' : '') +
          (meta.length ? '<div class="cu-ph-meta">' + meta.join('') + '</div>' : '') +
        '</div>' + stats +
        (actions ? '<div class="cu-ph-act">' + actions + '</div>' : '') +
      '</div>' +
      (car ? '<div class="cu-ph-careers" aria-label="' + esc(t.careerT) + '">' + car + '</div>' : '');
  }
  function cornerHtml(id, mode){
    var t = T();
    return mode === 'settings' ? '<button type="button" class="cu-ph-back" data-ph="home">‹ ' + esc(t.backCo) + '</button>'
      : id === me() ? '' : '<button type="button" class="cu-ph-back" data-ph="back">‹ ' + esc(t.back) + '</button>';
  }
  /* bannière : couleur, texture et cadre animé de la personnalisation (partagé avec l'aperçu de l'éditeur, cu-custom.js).
     Le nœud n'est jamais recréé : les animations ne repartent pas de zéro à chaque mise à jour du profil.
     Un cadre se calcule sur la taille de la bannière : on attend qu'elle soit visible, et on le refait si sa largeur change. */
  function paintCover(cv, tex, frame){
    if(cv.__t !== tex){ cv.__t = tex; try{ setShopTextureLayerClass(cv.querySelector('.shop-texture-layer'), tex); }catch(e){} }
    cv.__f = frame || 'none';
    if(!cv.__ro && window.ResizeObserver){ cv.__ro = new ResizeObserver(function(){ clearTimeout(cv.__to); cv.__to = setTimeout(function(){ frameOn(cv); }, cv.__w ? 160 : 0); }); cv.__ro.observe(cv); }
    frameOn(cv);
  }
  function frameOn(cv){
    var W = cv.clientWidth; if(!W || (cv.__k === cv.__f && Math.abs(W - cv.__w) < 24)) return;
    var had = cv.__k; cv.__k = cv.__f; cv.__w = W;
    try{ if(had) applyShopFrame(cv, 'none'); applyShopFrame(cv, cv.__f); }catch(e){ console.warn(e); }
  }

  /* ------------------------------------------------------------------ corps de la page : shop (onglets) + vitrine de succès
     Le shop garde ses grilles d'origine (index.html) : on les range dans des onglets au lieu de trois
     longues sections empilées, et les succès des 4 carrières passent dans une colonne compacte. */
  var TABS = [['listings', 'sw-listings'], ['blueprints', 'sw-blueprints'], ['requests', 'sw-requests']];
  var tab = 'listings', tcCareer = 'all';
  try{ tab = localStorage.getItem('cu-co-tab') || 'listings'; }catch(e){}
  var co = null, parkAch = null;
  function ensureCo(host){
    if(!co){
      co = d.createElement('div'); co.id = 'cuCo'; co.className = 'cu-co';
      co.innerHTML = '<section class="cu-co-main" aria-label="Shop"><div class="cu-co-bar"><div class="cu-co-tabs" role="tablist"></div><div class="cu-co-acts"></div></div><div class="cu-co-empty" hidden></div><div class="cu-co-slot"></div></section>' +
        '<aside class="cu-co-side"><section class="cu-tc" id="cuTC"></section></aside>';
      co.addEventListener('click', function(e){
        var b = e.target.closest('[data-cot]'); if(b){ tab = b.getAttribute('data-cot'); try{ localStorage.setItem('cu-co-tab', tab); }catch(err){} render(); return; }
        b = e.target.closest('[data-coa]');
        if(b){ var a = b.getAttribute('data-coa');
          try{
            if(a === 'add') openSellerCreateOption(tab === 'listings' ? 'listing' : tab === 'blueprints' ? 'blueprint' : 'resource');
            else if(a === 'all'){ if(tab === 'listings') openShopAllListings(); else if(tab === 'blueprints') openShopAllBlueprints(); else openShopAllResources(); }
          }catch(err){ console.error(err); }
          return; }
        b = e.target.closest('[data-tc]'); if(b){ tcCareer = b.getAttribute('data-tc'); render(); return; }
        b = e.target.closest('.cu-tc-tile'); if(b && cur){ var cc = C[cur.id]; if(cc && cc.ach) window.CUAch.openDetail(cc.ach, b.getAttribute('data-c'), b.getAttribute('data-k')); return; }
        b = e.target.closest('[data-tc-all]'); if(b && cur){ var c2 = C[cur.id]; if(c2 && c2.ach) window.CUAch.openDetail(c2.ach, tcCareer); }
      });
    }
    var hdr = $('cuPH');
    if(co.parentNode !== host || co.previousElementSibling !== hdr) host.insertBefore(co, hdr ? hdr.nextSibling : host.firstChild);
    return co;
  }
  function body(id, c, host){
    var t = T(), own = id === me(), k = ctx();
    var el = ensureCo(host), main = el.querySelector('.cu-co-main');
    // le contenu d'origine du shop est rangé dans la colonne principale
    var smc = $('shopMainContent'), slot = el.querySelector('.cu-co-slot');
    if(smc && smc.parentNode !== slot) slot.appendChild(smc);
    // l'ancienne carte de succès vendeur reste vivante (elle sert à débloquer les succès), mais cachée
    var sa = $('shopAchvCard');
    if(sa){ if(!parkAch){ parkAch = d.createElement('div'); parkAch.hidden = true; d.body.appendChild(parkAch); } if(sa.parentNode !== parkAch) parkAch.appendChild(sa); }
    var old = $('cuCoAch'); if(old) old.remove();
    var hasShop = !!c.shop && vis('shopMainContent');
    main.hidden = !hasShop;
    el.classList.toggle('no-shop', !hasShop);
    if(hasShop){
      var s = c.stats || {}, n = { listings:s.listings, blueprints:s.bps, requests:s.req };
      if(!own && typeof n[tab] === 'number' && n[tab] === 0){ var f = TABS.filter(function(x){ return n[x[0]] > 0; })[0]; if(f) tab = f[0]; }
      var tabsH = TABS.map(function(x){
        var v = n[x[0]];
        return '<button type="button" role="tab" aria-selected="' + (tab === x[0]) + '" class="' + (tab === x[0] ? 'on' : '') + '" data-cot="' + x[0] + '">' + esc(t.tabs[x[0]]) + (typeof v === 'number' ? '<span>' + v + '</span>' : '') + '</button>';
      }).join('');
      var tb = el.querySelector('.cu-co-tabs'); if(tb.__h !== tabsH){ tb.innerHTML = tabsH; tb.__h = tabsH; }
      var cap = window.swCap ? window.swCap(tab) : 12, many = typeof n[tab] === 'number' && n[tab] > cap;
      var acts = (many ? '<button type="button" class="mk-link" data-coa="all">' + esc(t.seeAll) + ' (' + n[tab] + ') ›</button>' : '') +
        (own ? '<button type="button" class="btn-secondary btn-sm" data-coa="add">+ ' + esc(t.add[tab]) + '</button>' : '');
      var ac = el.querySelector('.cu-co-acts'); if(ac.__h !== acts){ ac.innerHTML = acts; ac.__h = acts; }
      main.setAttribute('data-tab', tab);
      TABS.forEach(function(x){ var w = $(x[1]); if(w){ var rw = w.closest('.rowwrap'); w.classList.remove('cu-co-hide'); if(rw) rw.classList.remove('cu-co-hide'); (rw || w).classList.toggle('cu-co-hide', x[0] !== tab); } });
      var em = el.querySelector('.cu-co-empty'), isEmpty = typeof n[tab] === 'number' && n[tab] === 0;
      em.hidden = !isEmpty;
      if(isEmpty){
        var eh = own ? '<b>' + esc(t.empty[tab][0]) + '</b><p>' + esc(t.empty[tab][1]) + '</p><button type="button" class="btn-secondary btn-sm" data-coa="add">+ ' + esc(t.add[tab]) + '</button>'
                     : '<p>' + esc(t.emptyV[tab]) + '</p>';
        if(em.__h !== eh){ em.innerHTML = eh; em.__h = eh; }
      }
      main.classList.toggle('is-empty', isEmpty);
    }
    // vitrine de succès
    var tc = $('cuTC');
    if(c.ach && window.CUAch){
      var html = window.CUAch.trophyHtml(c.ach, { career:tcCareer });
      if(tc.__h !== html){ tc.innerHTML = html; tc.__h = html; }
      tc.hidden = false;
    } else if(!tc.__h){ tc.innerHTML = '<div class="cu-tc-load"></div>'; }
  }
  

  /* ------------------------------------------------------------------ rendu */
  var head = null;
  function ensureHead(){
    if(head) return head;
    head = d.createElement('header'); head.id = 'cuPH'; head.className = 'cu-ph plate';
    head.innerHTML = '<div class="cu-ph-cover shop-texture-host"><div class="shop-texture-layer"></div><span class="cu-ph-corner"></span></div><div class="cu-ph-in"></div>';
    head.addEventListener('click', function(e){
      var b = e.target.closest('[data-ph]'); if(!b || !cur) return;
      var a = b.getAttribute('data-ph'), id = cur.id;
      if(a === 'ship'){ window.CUStart.edit(); return; }
      try{
        if(a === 'msg'){ e.stopPropagation(); openChat(id); }
        else if(a === 'tab'){ if(window.CUSp) window.CUSp.coTab(b.getAttribute('data-v')); }
        else if(a === 'copy'){ var v = b.getAttribute('data-v'); navigator.clipboard.writeText(v).then(function(){ toastShow(T().copied + v); }, function(){}); }
        else if(a === 'share') openShopCard(id);
        else if(a === 'edit') openSellerShopEdit();
        else if(a === 'new') openSellerCreateOption('listing');
        else if(a === 'settings') openSettings();
        else if(a === 'home') openHome();
        else if(a === 'admin'){ bypass = true; try{ openPublicProfile(id); } finally { bypass = false; } }
        else if(a === 'back'){ try{ viewingProfileId = null; }catch(err){} routeApp(); }
        else if(a === 'cta'){
          var k = b.getAttribute('data-v');
          if(k === 'jobber') window.CU.go('jobs'); else if(k === 'explorer'){ window.CU.go('org'); if(window.CUOrg) window.CUOrg.open('map'); } else if(k === 'seller') openSellerShopEdit(); else openSettings();
        }
      }catch(err){ console.error(err); }
    });
    return head;
  }
  // en Quantum, la page est dessinée par cu-sp.js : il prête l'emplacement de l'en-tête et fait le reste
  function inSp(){ return !!(window.CUSp && window.CUSp.coHost && window.CUSp.coHost()); }
  function render(){
    var k = ctx();
    d.body.classList.toggle('cu-prof', !!k);
    ['view-seller-shop','view-public-profile','view-profile'].forEach(function(v){ var el = $(v); if(el) el.classList.toggle('cu-prof-host', !!k && k.view === v); });
    if(!k){ if(head) head.hidden = true; if(co) co.hidden = true; cur = null; return; }
    var c = data(k.id); if(!c) return;
    cur = k;
    var h = ensureHead(), page = $(k.view), host = (k.mode === 'page' && inSp()) ? window.CUSp.coHost() : page;
    if(co) co.hidden = host !== page || k.view !== 'view-seller-shop';
    if(host.firstElementChild !== h) host.insertBefore(h, host.firstChild);
    h.classList.toggle('is-settings', k.mode === 'settings');
    h.hidden = false;
    var html = headHtml(k.id, c, k.mode), cn = cornerHtml(k.id, k.mode), box = h.querySelector('.cu-ph-in'), cor = h.querySelector('.cu-ph-corner');
    if(cor.__h !== cn){ cor.__h = cn; cor.innerHTML = cn; }
    if(h.__html !== html){ keepLive(h); box.innerHTML = html; h.__html = html; }
    var col = null; try{ col = c.shop ? normalizeShopColor(c.shop.theme_color) : null; }catch(e){}
    tint(h, col);
    var tex = 'dots'; try{ tex = (c.shop && c.shop.texture) || DEFAULT_SHOP_TEXTURE; }catch(e){}
    paintCover(h.querySelector('.cu-ph-cover'), tex, c.shop && c.shop.frame);
    placeLive(k, c);
    if(host === page && k.view === 'view-seller-shop'){
      page.classList.toggle('cu-noshop', c.shop === null);
      counts(c);
      body(k.id, c, page);
      if(co) tint(co, col);
    }
    if(k.mode === 'settings'){
      var ov = $('ppane-overview');
      if(ov && !ov.hidden){ try{ switchProfileTab('settings'); }catch(e){} }
    }
  }
  function tint(el, col){ if(col){ el.style.setProperty('--accent', col); el.style.setProperty('--accent-dim', col + '55'); } else { el.style.removeProperty('--accent'); el.style.removeProperty('--accent-dim'); } }
  function counts(c){
    var s = c.stats || {};
    [['shopListingsGrid', s.listings], ['shopBlueprintsGrid', s.bps], ['shopResourceRequestsGrid', s.req]].forEach(function(x){
      var g = $(x[0]); var h3 = g && g.parentNode && g.parentNode.querySelector('.shop-preview-head h3');
      if(h3){ if(typeof x[1] === 'number') h3.setAttribute('data-n', x[1]); else h3.removeAttribute('data-n'); }
    });
  }
  // bouton upvote : l'élément d'origine (son compteur, ses animations) est déplacé dans l'en-tête
  var park = null;
  function keepLive(h){
    if(!park){ park = d.createElement('div'); park.hidden = true; d.body.appendChild(park); }
    var el = $('shopUpvoteBtn'); if(el && h.contains(el)) park.appendChild(el);
  }
  function placeLive(k, c){
    var h = head, sid = null; try{ sid = shopViewingSellerId; }catch(e){}
    var fresh = k.mode === 'page' && sid === k.id && c.shop;
    var up = $('shopUpvoteBtn'), us = h.querySelector('.cu-ph-upv');
    if(up && us){ if(fresh) us.appendChild(up); else if(h.contains(up)) keepLive(h); }
  }

  /* ------------------------------------------------------------------ navigation */
  var bypass = false, wantSettings = false;
  function openHome(){
    if(views().indexOf('seller') !== -1) setAdminView('seller'); else openOwnSellerShop();
    try{ window.scrollTo({ top:0, behavior:'auto' }); }catch(e){}
  }
  function openSettings(){
    wantSettings = true;
    try{ openProfile(); switchProfileTab('settings'); } finally { wantSettings = false; }
    try{ window.scrollTo({ top:0, behavior:'auto' }); }catch(e){}
    render();
  }

  /* ------------------------------------------------------------------ plus de widgets : la même mise en page pour tous */
  function noWidgets(){
    if(typeof window.swDefault === 'function'){
      var def = null;
      window.swEff = function(){ if(!def) def = window.swDefault(); return def; };
    }
    window.swCap = function(kind){
      var mob = window.matchMedia && window.matchMedia('(max-width:640px)').matches;
      if(kind === 'requests') return mob ? 6 : 12;
      return mob ? 6 : 12;
    };
  }

  /* ------------------------------------------------------------------ branchements */
  function after(name, fn){
    var orig = window[name]; if(typeof orig !== 'function') return;
    window[name] = function(){
      var r = orig.apply(this, arguments);
      if(r && typeof r.then === 'function') r.then(fn, fn); else { try{ fn(); }catch(e){} }
      return r;
    };
  }
  // Ouvre la messagerie directement sur la conversation avec ce joueur (aussi depuis la liste des joueurs en ligne).
  // On attend la fin du clic (sinon la messagerie se referme aussitôt) et le chargement des conversations
  // (sinon l'historique existant n'apparaît pas).
  var oChat = null;
  function openChat(id){
    if(!id) return;
    if(!me()){ try{ needLogin('generic'); }catch(e){} return; }
    if(id === me()) return;
    setTimeout(async function(){
      try{
        var mobile = false; try{ mobile = isMobileMsgUI(); }catch(e){}
        if(mobile) openMobileMessages(); else openMessagesPanel();
        try{ await loadMsgConversations(); }catch(e){}
        if(!msgConversationsCache[id]) msgConversationsCache[id] = { id:id, items:[], lastAt:new Date().toISOString(), unread:false };
        await openMsgThread(id);
        try{ var i = msgEl('msgComposeInput'); if(i && !mobile) i.focus(); }catch(e){}
      }catch(err){ console.error(err); if(oChat) oChat(id); }
    }, 0);
  }
  // liste des joueurs en ligne : un bouton « message » à côté de chaque pseudo
  function onlineChatButtons(){
    ['onlineMembersList','onlineCouriersList'].forEach(function(lid){
      var box = $(lid); if(!box) return;
      box.querySelectorAll('.online-member-name-link').forEach(function(a){
        var row = a.closest('.online-member-row') || a.parentNode; if(!row || row.querySelector('.cu-ol-msg, .ol-act')) return;
        var m = /openPublicProfile\('([0-9a-f-]{36})'\)/i.exec(a.getAttribute('onclick') || ''); if(!m || m[1] === me()) return;
        var b = d.createElement('button'); b.type = 'button'; b.className = 'cu-ol-msg';
        b.title = L() === 'en' ? 'Send a message' : 'Envoyer un message'; b.setAttribute('aria-label', b.title);
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/></svg>';
        b.addEventListener('click', function(e){ e.stopPropagation(); try{ $('onlinePanel').hidden = true; }catch(err){} openChat(m[1]); });
        row.appendChild(b);
      });
    });
  }
  function init(){
    oChat = window.openMsgThreadWithUser;
    if(typeof oChat === 'function') window.openMsgThreadWithUser = function(id){ openChat(id); return Promise.resolve(); };
    noWidgets();
    ['onlineMembersList','onlineCouriersList'].forEach(function(lid){ var bx = $(lid); if(bx && window.MutationObserver) new MutationObserver(onlineChatButtons).observe(bx, { childList:true }); });
    onlineChatButtons();
    // une fiche joueur = sa page entreprise (l'ancienne fiche « profil » reste accessible aux admins)
    var oPub = window.openPublicProfile;
    if(typeof oPub === 'function') window.openPublicProfile = function(id){
      if(bypass) return oPub.apply(this, arguments);
      if(!id) return;
      if(id === me()) return openHome();
      return window.openSellerShop(id);
    };
    // le menu de l'avatar « Profil » mène à « Ma boutique » ; les réglages passent par le bouton dédié
    var oProf = window.openProfile;
    if(typeof oProf === 'function') window.openProfile = function(){
      if(wantSettings) return oProf.apply(this, arguments);
      try{ $('settingsPanel').hidden = true; }catch(e){}
      return openHome();
    };
    // on ouvre une page : ses données sont relues (l'ancien affichage reste en attendant)
    var oShop = window.openSellerShop;
    if(typeof oShop === 'function') window.openSellerShop = function(id){ if(C[id] && Date.now() - C[id].at > 5000) stale(id); return oShop.apply(this, arguments); };
    ['routeApp','openSellerShop','openOwnSellerShop','openProfile','openPublicProfile','switchProfileTab','setAdminView','hideAllViews','loadShopUpvotes','renderSellerAchievements','renderOnlineBadge'].forEach(function(n){ after(n, render); });
    after('setLang', function(){ if(head) head.__html = null; if(co){ ['.cu-co-tabs','.cu-co-acts','.cu-co-empty'].forEach(function(q){ var x = co.querySelector(q); if(x) x.__h = null; }); } var g = $('cuTC'); if(g) g.__h = null; render(); });
    ['saveShopSettings','saveShopEdit','saveSellerShop','saveProfile','toggleShopUpvote','saveShipInfo','saveRsiHandle'].forEach(function(n){ after(n, function(){ if(cur) stale(cur.id); render(); }); });
    render();
  }
  function stale(id){ if(C[id]) C[id].at = 0; }
  window.CUProfile = { render:render, data:data, cover:paintCover,
    page:function(){ var k = ctx(); return k && k.mode === 'page' ? k.id : null; },
    invalidate:function(id){ stale(id || me()); render(); }, home:openHome, settings:openSettings };
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
