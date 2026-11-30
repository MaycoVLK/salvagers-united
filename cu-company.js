/* =====================================================================
   COURIERS UNITED · « Mon entreprise » : une seule page, sans sous-onglets
   Pour soi comme pour un visiteur, la fiche d'un joueur réunit tout :
     1. en-tête (bannière personnalisée, logo, nom, actions) + les 3 carrières
        (Vendeur, Coursier, Jobber) avec leur rang et leur progression ;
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
      seller:'Vendeur', courier:'Coursier', jobber:'Jobber',
      unit:{ seller:'ventes', courier:'livraisons', jobber:'missions' },
      earned:'aUEC gagnés', next:'encore {n} pour {r}', max:'Rang maximum',
      off:{ seller:'Pas encore de shop', courier:'Pas encore coursier', jobber:'Aucune mission' },
      cta:{ seller:'Ouvrir mon shop', courier:'Devenir coursier', jobber:'Voir les jobs' },
      contact:'Envoyer un message', share:'Partager', edit:'Personnaliser', settings:'Réglages', admin:'Fiche admin',
      newL:'Nouvelle annonce', since:'Membre depuis', yours:'Ton entreprise', back:'Retour', backCo:'Mon entreprise',
      ach:'Succès', achS:'Ce que ce joueur a accompli sur Couriers United.', achSeller:'Vendeur', achCourier:'Coursier',
      careerT:'Carrières',
      tabs:{ listings:'Annonces', blueprints:'Blueprints', requests:'Recherchés' },
      add:{ listings:'Nouvelle annonce', blueprints:'Nouveau blueprint', requests:'Objet recherché' },
      seeAll:'Tout voir', shopT:'Shop',
      empty:{ listings:['Aucune annonce en ligne', 'Mets un objet en vente : il apparaît aussi sur le marché.'], blueprints:['Aucun blueprint', 'Propose un craft sur commande à partir de tes blueprints.'], requests:['Aucun objet recherché', 'Dis aux autres joueurs ce que tu cherches à acheter.'] },
      emptyV:{ listings:'Rien en vente pour le moment.', blueprints:'Aucun blueprint proposé.', requests:'Aucun objet recherché.' }
    },
    en:{
      seller:'Seller', courier:'Courier', jobber:'Jobber',
      unit:{ seller:'sales', courier:'deliveries', jobber:'missions' },
      earned:'aUEC earned', next:'{n} more for {r}', max:'Top rank',
      off:{ seller:'No shop yet', courier:'Not a courier yet', jobber:'No mission yet' },
      cta:{ seller:'Open my shop', courier:'Become a courier', jobber:'See jobs' },
      contact:'Send a message', share:'Share', edit:'Customize', settings:'Settings', admin:'Admin file',
      newL:'New listing', since:'Member since', yours:'Your company', back:'Back', backCo:'My company',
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
    c = C[id] = { at:Date.now(), own:(id === me()), shop:undefined, prof:(id === me() ? myProfile() : null), stats:{}, cach:null };
    load(id, c);
    return c;
  }
  // les requêtes Supabase sont des « thenables » sans .catch : on les enveloppe
  function safe(fn){ try{ return Promise.resolve(fn()).catch(function(){ return null; }); }catch(e){ return Promise.resolve(null); } }
  async function load(id, c){
    try{
      var q = await Promise.all([
        sb.from('marketplace_shops').select('*').eq('id', id).maybeSingle(),
        id === me() ? Promise.resolve({ data: myProfile() }) : sb.from('profiles').select('id,rsi_handle,discord_username,avatar_url,is_courier,is_seller,role,created_at,ship_class,ship_name').eq('id', id).maybeSingle(),
        sb.from('marketplace_listings').select('id', { count:'exact', head:true }).eq('seller_id', id).eq('is_deleted', false),
        sb.from('blueprints').select('id', { count:'exact', head:true }).eq('seller_id', id).eq('is_deleted', false),
        sb.from('resource_requests').select('id', { count:'exact', head:true }).eq('seller_id', id).eq('status', 'open'),
        sb.rpc('job_stats', { p_user:id })
      ]);
      c.shop = (q[0] && q[0].data) || null;
      c.prof = (q[1] && q[1].data) || c.prof || null;
      c.stats.listings = q[2] && q[2].count; c.stats.bps = q[3] && q[3].count; c.stats.req = q[4] && q[4].count;
      var js = (q[5] && q[5].data) || {};
      c.stats.jobs = (js.validated || 0) + (js.completed || 0);
      c.stats.jobsEarned = js.earned || 0;
      render();
      var isCourier = c.prof && (c.prof.is_courier || c.prof.role === 'admin');
      var extra = await Promise.all([
        safe(function(){ return c.shop ? fetchSellerShopStats(id) : null; }),
        safe(function(){ return isCourier ? fetchCourierCareerStats(id) : null; }),
        safe(function(){ return isCourier ? sb.from('courier_achievements').select('key').eq('courier_id', id) : null; })
      ]);
      if(extra[0]){ c.stats.sales = extra[0].salesCount || 0; c.stats.sellEarned = extra[0].totalEarned || 0; }
      c.stats.deliveries = extra[1] ? (extra[1].deliveries || 0) : 0;
      c.stats.delivEarned = extra[1] ? (extra[1].totalEarned || 0) : 0;
      c.cach = extra[2] && extra[2].data ? new Set(extra[2].data.map(function(r){ return r.key; })) : (isCourier ? new Set() : null);
      if(window.CUAch) c.ach = await window.CUAch.load(id, true);
      render();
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
  function careers(id, c){
    var own = id === me(), p = c.prof || {}, s = c.stats || {}, t = T();
    var on = {
      seller: !!c.shop,
      courier: !!(p.is_courier || p.role === 'admin'),
      jobber: (s.jobs || 0) > 0 || own || !!me()
    };
    var val = { seller:s.sales, courier:s.deliveries, jobber:s.jobs };
    var earn = { seller:s.sellEarned, courier:s.delivEarned, jobber:s.jobsEarned };
    var out = '';
    ['seller','courier','jobber'].forEach(function(k){
      if(!on[k] && !own) return;
      var n = val[k] || 0, R = window.CURanks ? window.CURanks.of(k, n) : { key:'', tier:1, pct:0 };
      var icon = window.CURanks ? window.CURanks.svg(k, on[k] ? R.tier : 1) : '';
      var lbl = window.CURanks ? window.CURanks.label(R.key) : R.key;
      var prog = R.next ? esc(t.next.replace('{n}', Math.max(0, R.nextAt - n)).replace('{r}', window.CURanks.label(R.next))) : esc(t.max);
      out += '<div class="cu-car c-' + k + (on[k] ? '' : ' is-off') + '">' +
        '<span class="cu-car-ic">' + icon + '</span>' +
        '<div class="cu-car-b"><div class="cu-car-k">' + esc(t[k]) + '</div>' +
          (on[k] ? '<div class="cu-car-r">' + esc(lbl) + '</div>' +
            '<div class="cu-car-n"><b>' + (typeof val[k] === 'number' ? fmt(n) : '—') + '</b> ' + esc(t.unit[k]) + (earn[k] ? ' · <span>' + fmt(earn[k]) + ' ' + esc(t.earned) + '</span>' : '') + '</div>' +
            '<div class="cu-car-bar"><i style="width:' + R.pct + '%"></i></div><div class="cu-car-p">' + prog + '</div>'
          : '<div class="cu-car-r off">' + esc(t.off[k]) + '</div>' + (own ? '<button type="button" class="mk-link" data-ph="cta" data-v="' + k + '">' + esc(t.cta[k]) + ' ›</button>' : '')) +
        '</div></div>';
    });
    return out;
  }
  function headHtml(id, c, mode){
    var t = T(), own = id === me(), shop = c.shop || null, p = c.prof || null;
    var pname = p ? (p.rsi_handle || p.discord_username || '') : '';
    var name = (shop && shop.shop_name) || pname || '—';
    var logo = shop && shop.logo_url ? '<img src="' + esc(shop.logo_url) + '" alt="">' :
      (p && p.avatar_url ? '<img src="' + esc(p.avatar_url) + '" alt="">' : '<span>' + esc((name || '?').charAt(0).toUpperCase()) + '</span>');
    var loc = shop && shop.location_system ? (shop.location_name ? shop.location_name + ' · ' : '') + shop.location_system : '';
    var since = '', created = (shop && shop.created_at) || (p && p.created_at);
    if(created){ try{ since = new Date(created).toLocaleDateString(L() === 'en' ? 'en-GB' : 'fr-FR', { month:'short', year:'numeric' }); }catch(e){} }
    var meta = [];
    if(pname && shop) meta.push('<span class="cu-ph-handle">@' + esc(pname) + '</span>');
    if(loc) meta.push('<span class="cu-ph-loc"><svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/></svg>' + esc(loc) + '</span>');
    if(p && (p.ship_name || p.ship_class)) meta.push('<span class="cu-ph-ship"><svg viewBox="0 0 24 24"><path d="M12 3 19 20l-7-3.8L5 20z"/></svg>' + esc([p.ship_name, p.ship_class].filter(Boolean).join(' · ')) + '</span>');
    if(since) meta.push('<span>' + esc(t.since) + ' ' + esc(since) + '</span>');
    var canSell = !!shop || (p && (p.is_seller || p.role === 'admin'));
    var share = shop ? '<button type="button" class="gear-btn" data-ph="share" title="' + esc(t.share) + '" aria-label="' + esc(t.share) + '">' + SHARE + '</button>' : '';
    var actions = mode === 'settings' ? '' : own
      ? (canSell ? '<button type="button" class="btn-primary" data-ph="new">+ ' + esc(t.newL) + '</button><button type="button" class="btn-secondary" data-ph="edit">' + esc(t.edit) + '</button>' : '') +
        '<button type="button" class="gear-btn" data-ph="settings" title="' + esc(t.settings) + '" aria-label="' + esc(t.settings) + '">' + GEAR + '</button>' + share
      : (me() ? '<button type="button" class="btn-primary" data-ph="msg">' + esc(t.contact) + '</button>' : '') + '<span class="cu-ph-upv"></span>' + share +
        (isAdmin() && mode === 'page' ? '<button type="button" class="btn-secondary" data-ph="admin">' + esc(t.admin) + '</button>' : '');
    var corner = mode === 'settings' ? '<button type="button" class="cu-ph-back" data-ph="home">‹ ' + esc(t.backCo) + '</button>'
      : own ? '<span class="cu-ph-own"><i></i>' + esc(t.yours) + '</span>' : '<button type="button" class="cu-ph-back" data-ph="back">‹ ' + esc(t.back) + '</button>';
    var car = mode === 'settings' ? '' : careers(id, c);
    return '' +
      '<div class="cu-ph-cover"><div class="shop-texture-layer"></div>' + corner + '</div>' +
      '<div class="cu-ph-body">' +
        '<div class="cu-ph-logo">' + logo + '</div>' +
        '<div class="cu-ph-id">' +
          '<h1 class="cu-ph-name">' + esc(name) + '</h1>' +
          (meta.length ? '<div class="cu-ph-meta">' + meta.join('<i class="sep"></i>') + '</div>' : '') +
          '<div class="cu-ph-status"></div>' +
          (shop && shop.description && mode !== 'settings' ? '<p class="cu-ph-desc">' + esc(shop.description) + '</p>' : '') +
        '</div>' +
        '<div class="cu-ph-act">' + actions + '</div>' +
      '</div>' +
      (car ? '<div class="cu-ph-careers" aria-label="' + esc(t.careerT) + '">' + car + '</div>' : '');
  }

  /* ------------------------------------------------------------------ corps de la page : shop (onglets) + vitrine de succès
     Le shop garde ses grilles d'origine (index.html) : on les range dans des onglets au lieu de trois
     longues sections empilées, et les succès des 3 carrières passent dans une colonne compacte. */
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
  // textes d'index.html (const T globale, masquée ici par la fonction T locale)
  function LANGX(){ try{ return LANG; }catch(e){ return 'fr'; } }
  function idxT(){ try{ return (0, eval)('T')[LANGX()] || {}; }catch(e){ return {}; } }

  /* ------------------------------------------------------------------ rendu */
  var head = null;
  function ensureHead(){
    if(head) return head;
    head = d.createElement('header'); head.id = 'cuPH'; head.className = 'cu-ph';
    head.addEventListener('click', function(e){
      var b = e.target.closest('[data-ph]'); if(!b || !cur) return;
      var a = b.getAttribute('data-ph'), id = cur.id;
      try{
        if(a === 'msg'){ e.stopPropagation(); openChat(id); }
        else if(a === 'share') openShopCard(id);
        else if(a === 'edit') openSellerShopEdit();
        else if(a === 'new') openSellerCreateOption('listing');
        else if(a === 'settings') openSettings();
        else if(a === 'home') openHome();
        else if(a === 'admin'){ bypass = true; try{ openPublicProfile(id); } finally { bypass = false; } }
        else if(a === 'back'){ try{ viewingProfileId = null; }catch(err){} routeApp(); }
        else if(a === 'cta'){
          var k = b.getAttribute('data-v');
          if(k === 'jobber') window.CU.go('jobs'); else openSettings();
        }
      }catch(err){ console.error(err); }
    });
    return head;
  }
  function render(){
    var k = ctx();
    d.body.classList.toggle('cu-prof', !!k);
    ['view-seller-shop','view-public-profile','view-profile'].forEach(function(v){ var el = $(v); if(el) el.classList.toggle('cu-prof-host', !!k && k.view === v); });
    if(!k){ if(head) head.hidden = true; if(co) co.hidden = true; cur = null; return; }
    if(co) co.hidden = k.view !== 'view-seller-shop';
    var c = data(k.id); if(!c) return;
    cur = k;
    var h = ensureHead(), host = $(k.view);
    if(host.firstElementChild !== h) host.insertBefore(h, host.firstChild);
    h.classList.toggle('is-settings', k.mode === 'settings');
    var html = headHtml(k.id, c, k.mode);
    if(h.__html !== html){
      keepLive(h);
      h.innerHTML = html; h.__html = html;
      try{ setShopTextureLayerClass(h.querySelector('.shop-texture-layer'), (c.shop && c.shop.texture) || DEFAULT_SHOP_TEXTURE); }catch(e){}
      h.__frame = null;
    }
    // cadre animé de la personnalisation, sur la bannière
    var fr = (c.shop && c.shop.frame) || 'none';
    if(h.__frame !== fr){ h.__frame = fr; try{ applyShopFrame(h.querySelector('.cu-ph-cover'), fr); }catch(e){} }
    var col = null; try{ col = c.shop ? normalizeShopColor(c.shop.theme_color) : null; }catch(e){}
    if(col){ h.style.setProperty('--accent', col); h.style.setProperty('--accent-dim', col + '55'); }
    else { h.style.removeProperty('--accent'); h.style.removeProperty('--accent-dim'); }
    h.hidden = false;
    placeLive(k, c);
    if(k.view === 'view-seller-shop'){
      host.classList.toggle('cu-noshop', c.shop === null);
      counts(c);
      body(k.id, c, host);
      if(co){ if(col){ co.style.setProperty('--accent', col); co.style.setProperty('--accent-dim', col + '55'); } else { co.style.removeProperty('--accent'); co.style.removeProperty('--accent-dim'); } }
    }
    if(k.mode === 'settings'){
      var ov = $('ppane-overview');
      if(ov && !ov.hidden){ try{ switchProfileTab('settings'); }catch(e){} }
    }
  }
  function counts(c){
    var s = c.stats || {};
    [['shopListingsGrid', s.listings], ['shopBlueprintsGrid', s.bps], ['shopResourceRequestsGrid', s.req]].forEach(function(x){
      var g = $(x[0]); var h3 = g && g.parentNode && g.parentNode.querySelector('.shop-preview-head h3');
      if(h3){ if(typeof x[1] === 'number') h3.setAttribute('data-n', x[1]); else h3.removeAttribute('data-n'); }
    });
  }
  // statut (modifiable par le propriétaire) et bouton upvote : les éléments d'origine sont déplacés dans l'en-tête
  var park = null;
  function keepLive(h){
    if(!park){ park = d.createElement('div'); park.hidden = true; d.body.appendChild(park); }
    ['shopStatusWrap','shopUpvoteBtn'].forEach(function(id){ var el = $(id); if(el && h.contains(el)) park.appendChild(el); });
  }
  function placeLive(k, c){
    var h = head, sid = null; try{ sid = shopViewingSellerId; }catch(e){}
    var fresh = k.mode === 'page' && sid === k.id && c.shop;
    var st = $('shopStatusWrap'), slot = h.querySelector('.cu-ph-status');
    if(st && slot){ if(fresh) slot.appendChild(st); else if(h.contains(st)) keepLive(h); }
    if(slot) slot.hidden = !(fresh && st && !st.hidden);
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
    // le menu de l'avatar « Profil » mène à « Mon entreprise » ; les réglages passent par le bouton dédié
    var oProf = window.openProfile;
    if(typeof oProf === 'function') window.openProfile = function(){
      if(wantSettings) return oProf.apply(this, arguments);
      try{ $('settingsPanel').hidden = true; }catch(e){}
      return openHome();
    };
    ['routeApp','openSellerShop','openOwnSellerShop','openProfile','openPublicProfile','switchProfileTab','setAdminView','hideAllViews','loadShopUpvotes','renderShopStatus','renderSellerAchievements'].forEach(function(n){ after(n, render); });
    after('setLang', function(){ if(head) head.__html = null; if(co){ ['.cu-co-tabs','.cu-co-acts','.cu-co-empty'].forEach(function(q){ var x = co.querySelector(q); if(x) x.__h = null; }); } var g = $('cuTC'); if(g) g.__h = null; render(); });
    ['saveShopSettings','saveShopEdit','saveSellerShop','saveProfile','saveStatus','clearStatus','toggleShopUpvote','saveShipInfo','saveRsiHandle'].forEach(function(n){ after(n, function(){ if(cur) delete C[cur.id]; render(); }); });
    render();
  }
  window.CUProfile = { render:render, invalidate:function(id){ delete C[id || me()]; render(); }, home:openHome, settings:openSettings };
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
