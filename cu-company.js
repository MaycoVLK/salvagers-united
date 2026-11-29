/* =====================================================================
   COURIERS UNITED · Profil d'entreprise unifié
   Une seule fiche pour un joueur : son shop, sa carrière de pilote, ses livraisons.
   - En-tête commun (couverture, logo, nom, rangs, chiffres clés, actions) + onglets.
   - Chaque onglet affiche la vue existante d'index.html (shop, profil, profil public,
     tableau coursier) : toute la logique existante est conservée, on retire seulement
     les en-têtes en double et la personnalisation par widgets (même mise en page pour tous).
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var $ = function(id){ return d.getElementById(id); };

  var TXT = {
    fr:{
      tabs:{ shop:'Boutique', pilot:'Pilote', deliveries:'Livraisons', settings:'Réglages' },
      st:{ sales:'Ventes', deliveries:'Livraisons', listings:'Annonces', bps:'Blueprints', upv:'Upvotes' },
      seller:'Vendeur', courier:'Coursier', player:'Pilote', contact:'Envoyer un message', share:'Partager', edit:'Personnaliser',
      newL:'Nouvelle annonce', since:'Membre depuis', yours:'Ton entreprise', online:'En ligne', back:'Retour',
      ranks:{ novice:'Novice', trader:'Trader', merchant:'Merchant', tycoon:'Tycoon', rookie:'Rookie', junior:'Junior', senior:'Senior', master:'Master' }
    },
    en:{
      tabs:{ shop:'Shop', pilot:'Pilot', deliveries:'Deliveries', settings:'Settings' },
      st:{ sales:'Sales', deliveries:'Deliveries', listings:'Listings', bps:'Blueprints', upv:'Upvotes' },
      seller:'Seller', courier:'Courier', player:'Pilot', contact:'Send a message', share:'Share', edit:'Customize',
      newL:'New listing', since:'Member since', yours:'Your company', online:'Online', back:'Back',
      ranks:{ novice:'Novice', trader:'Trader', merchant:'Merchant', tycoon:'Tycoon', rookie:'Rookie', junior:'Junior', senior:'Senior', master:'Master' }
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

  /* ------------------------------------------------------------------ données (cache par joueur) */
  var C = {};
  function data(id){
    if(!id) return null;
    var c = C[id];
    if(c && id === me() && myProfile()) c.prof = myProfile();
    if(c && Date.now() - c.at < 60000 && (c.own === (id === me()))) return c;
    c = C[id] = { at:Date.now(), own:(id === me()), shop:undefined, prof:(id === me() ? myProfile() : null), stats:{} };
    load(id, c);
    return c;
  }
  async function load(id, c){
    try{
      var q = await Promise.all([
        sb.from('marketplace_shops').select('*').eq('id', id).maybeSingle(),
        id === me() ? Promise.resolve({ data: myProfile() }) : sb.from('profiles').select('id,rsi_handle,discord_username,avatar_url,is_courier,is_seller,role,status_text,status_color,created_at').eq('id', id).maybeSingle(),
        sb.from('marketplace_listings').select('id', { count:'exact', head:true }).eq('seller_id', id).eq('is_deleted', false),
        sb.from('blueprints').select('id', { count:'exact', head:true }).eq('seller_id', id).eq('is_deleted', false),
        sb.from('shop_upvotes').select('*', { count:'exact', head:true }).eq('seller_id', id)
      ]);
      c.shop = (q[0] && q[0].data) || null;
      c.prof = (q[1] && q[1].data) || c.prof || null;
      c.stats.listings = q[2] && q[2].count; c.stats.bps = q[3] && q[3].count; c.stats.upv = q[4] && q[4].count;
      render();
      var extra = await Promise.all([
        (c.shop ? fetchSellerShopStats(id) : Promise.resolve(null)).catch(function(){ return null; }),
        (c.prof && (c.prof.is_courier || c.prof.role === 'admin') ? fetchCourierCareerStats(id) : Promise.resolve(null)).catch(function(){ return null; })
      ]);
      if(extra[0]){ c.stats.sales = extra[0].salesCount || 0; if(typeof extra[0].upvoteCount === 'number') c.stats.upv = extra[0].upvoteCount; }
      c.stats.deliveries = extra[1] ? (extra[1].deliveries || 0) : 0;
      render();
    }catch(e){ console.warn('company', e); }
  }

  /* ------------------------------------------------------------------ contexte : quelle vue, quel joueur, quel onglet */
  var cur = null;
  function ctx(){
    var m = me();
    if(vis('view-seller-shop')){
      var sid = null; try{ sid = shopViewingSellerId; }catch(e){}
      if(vis('sellerBlocked')) sid = m;
      return sid ? { view:'view-seller-shop', id:sid, tab:'shop' } : null;
    }
    if(vis('view-public-profile')){ var pid = null; try{ pid = viewingProfileId; }catch(e){} return pid ? { view:'view-public-profile', id:pid, tab:'pilot' } : null; }
    if(vis('view-profile') && m){
      var setT = ['settings','account'].some(function(k){ var b = $('ptab-' + k); return b && b.classList.contains('active'); });
      return { view:'view-profile', id:m, tab: setT ? 'settings' : 'pilot' };
    }
    if(vis('view-courier-dash') && m) return { view:'view-courier-dash', id:m, tab:'deliveries' };
    return null;
  }
  function tabsFor(id, c){
    var own = id === me(), p = (c && c.prof) || {}, out = [];
    var seller = !!(c && c.shop) || (own && (p.is_seller || p.role === 'admin'));
    if(seller || own) out.push('shop');
    if((!own && me()) || (own && (p.is_courier || p.is_seller || p.role === 'admin'))) out.push('pilot');   // les profils ne sont lisibles qu'une fois connecté
    if(own && views().indexOf('courier') !== -1) out.push('deliveries');
    if(own) out.push('settings');
    return out;
  }

  /* ------------------------------------------------------------------ en-tête */
  var head = null;
  function ensureHead(){
    if(head) return head;
    head = d.createElement('header'); head.id = 'cuPH'; head.className = 'cu-ph';
    head.addEventListener('click', function(e){
      var b = e.target.closest('[data-ph]'); if(!b || !cur) return;
      var a = b.getAttribute('data-ph'), id = cur.id;
      try{
        if(a === 'tab') goTab(b.getAttribute('data-v'));
        else if(a === 'msg') openMsgThreadWithUser(id);
        else if(a === 'share') openShopCard(id);
        else if(a === 'edit') openSellerShopEdit();
        else if(a === 'new') openSellerCreateOption('listing');
        else if(a === 'back'){ try{ viewingProfileId = null; }catch(err){} routeApp(); }
      }catch(err){ console.error(err); }
    });
    return head;
  }
  function rankChip(kind, n){
    var t = T(), r;
    try{ r = kind === 'seller' ? getSellerRank(n || 0) : getRank(n || 0); }catch(e){ return ''; }
    var icons = {}; try{ icons = kind === 'seller' ? SELLER_RANK_ICONS : RANK_ICONS; }catch(e){}
    return '<span class="cu-ph-rank r-' + kind + '"><i>' + (icons[r.key] || '') + '</i><span><small>' + esc(kind === 'seller' ? t.seller : t.courier) + '</small>' + esc(t.ranks[r.key] || r.key) + '</span></span>';
  }
  function headHtml(id, c, tab){
    var t = T(), own = id === me(), shop = c.shop || null, p = c.prof || null, s = c.stats || {};
    var pname = p ? (p.rsi_handle || p.discord_username || '') : '';
    var name = (shop && shop.shop_name) || pname || '—';
    var logo = shop && shop.logo_url ? '<img src="' + esc(shop.logo_url) + '" alt="">' :
      (p && p.avatar_url ? '<img src="' + esc(p.avatar_url) + '" alt="">' : '<span>' + esc((name || '?').charAt(0).toUpperCase()) + '</span>');
    var loc = shop && shop.location_system ? (shop.location_name ? shop.location_name + ' · ' : '') + shop.location_system : '';
    var since = '';
    var created = (shop && shop.created_at) || (p && p.created_at);
    if(created){ try{ since = new Date(created).toLocaleDateString(L() === 'en' ? 'en-GB' : 'fr-FR', { month:'short', year:'numeric' }); }catch(e){} }
    var isCourier = p && (p.is_courier || p.role === 'admin');
    var meta = [];
    if(pname && shop) meta.push('<span class="cu-ph-handle">@' + esc(pname) + '</span>');
    if(loc) meta.push('<span class="cu-ph-loc"><svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/></svg>' + esc(loc) + '</span>');
    if(since) meta.push('<span>' + esc(t.since) + ' ' + esc(since) + '</span>');
    var ranks = (shop ? rankChip('seller', s.sales) : '') + (isCourier ? rankChip('courier', s.deliveries) : '');
    var stats = [];
    if(shop){ stats.push(['sales', s.sales]); stats.push(['listings', s.listings]); stats.push(['bps', s.bps]); }
    if(isCourier) stats.push(['deliveries', s.deliveries]);
    if(shop) stats.push(['upv', s.upv]);
    var actions = own
      ? (shop || (p && (p.is_seller || p.role === 'admin')) ? '<button type="button" class="btn-primary" data-ph="new">+ ' + esc(t.newL) + '</button><button type="button" class="btn-secondary" data-ph="edit">' + esc(t.edit) + '</button>' : '') +
        (shop ? '<button type="button" class="gear-btn" data-ph="share" title="' + esc(t.share) + '" aria-label="' + esc(t.share) + '">' + SHARE + '</button>' : '')
      : (me() ? '<button type="button" class="btn-primary" data-ph="msg">' + esc(t.contact) + '</button>' : '') + '<span class="cu-ph-upv"></span>' +
        (shop ? '<button type="button" class="gear-btn" data-ph="share" title="' + esc(t.share) + '" aria-label="' + esc(t.share) + '">' + SHARE + '</button>' : '');
    var tabs = tabsFor(id, c);
    return '' +
      '<div class="cu-ph-cover"><div class="shop-texture-layer"></div>' + (window.CU ? window.CU.sceneHtml('orbit', '') : '') +
        (own ? '<span class="cu-ph-own"><i></i>' + esc(t.yours) + '</span>' : '<button type="button" class="cu-ph-back" data-ph="back">‹ ' + esc(t.back) + '</button>') + '</div>' +
      '<div class="cu-ph-body">' +
        '<div class="cu-ph-logo">' + logo + '</div>' +
        '<div class="cu-ph-id">' +
          '<h1 class="cu-ph-name">' + esc(name) + '</h1>' +
          (meta.length ? '<div class="cu-ph-meta">' + meta.join('<i class="sep"></i>') + '</div>' : '') +
          '<div class="cu-ph-status"></div>' +
          (shop && shop.description ? '<p class="cu-ph-desc">' + esc(shop.description) + '</p>' : '') +
        '</div>' +
        '<div class="cu-ph-act">' + actions + '</div>' +
      '</div>' +
      ((ranks || stats.length) ? '<div class="cu-ph-band">' + (ranks ? '<div class="cu-ph-ranks">' + ranks + '</div>' : '') +
        (stats.length ? '<dl class="cu-ph-stats">' + stats.map(function(x){ return '<div><dt>' + (typeof x[1] === 'number' ? fmt(x[1]) : '—') + '</dt><dd>' + esc(t.st[x[0]]) + '</dd></div>'; }).join('') + '</dl>' : '') + '</div>' : '') +
      (tabs.length > 1 ? '<nav class="cu-ph-tabs" aria-label="' + esc(name) + '">' + tabs.map(function(k){
        return '<button type="button" class="cu-ph-tab' + (k === tab ? ' on' : '') + '" data-ph="tab" data-v="' + k + '"' + (k === tab ? ' aria-current="page"' : '') + '>' + esc(t.tabs[k]) + '</button>';
      }).join('') + '</nav>' : '');
  }
  var SHARE = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/></svg>';

  function render(){
    var k = ctx();
    d.body.classList.toggle('cu-prof', !!k);
    ['view-seller-shop','view-public-profile','view-profile','view-courier-dash'].forEach(function(v){ var el = $(v); if(el) el.classList.toggle('cu-prof-host', !!k && k.view === v); });
    if(!k){ if(head) head.hidden = true; cur = null; return; }
    var c = data(k.id); if(!c) return;
    cur = k;
    var h = ensureHead();
    var host = $(k.view);
    if(h.parentNode !== host || host.firstElementChild !== h) host.insertBefore(h, host.firstChild);
    var html = headHtml(k.id, c, k.tab);
    if(h.__html !== html){
      // les éléments « vivants » du shop (statut, upvote) sont gardés de côté pendant le rendu
      keepLive(h);
      h.innerHTML = html; h.__html = html;
      var tex = h.querySelector('.shop-texture-layer');
      try{ setShopTextureLayerClass(tex, (c.shop && c.shop.texture) || DEFAULT_SHOP_TEXTURE); }catch(e){}
    }
    var col = null; try{ col = c.shop ? normalizeShopColor(c.shop.theme_color) : null; }catch(e){}
    if(col){ h.style.setProperty('--accent', col); h.style.setProperty('--accent-dim', col + '55'); }
    else { h.style.removeProperty('--accent'); h.style.removeProperty('--accent-dim'); }
    h.hidden = false;
    placeLive(k, c);
    hostTweaks(k);
  }
  // statut (modifiable par le propriétaire) et bouton upvote du shop : ce sont les éléments d'origine, déplacés ici
  var park = null;
  function keepLive(h){
    if(!park){ park = d.createElement('div'); park.hidden = true; d.body.appendChild(park); }
    ['shopStatusWrap','shopUpvoteBtn'].forEach(function(id){ var el = $(id); if(el && h.contains(el)) park.appendChild(el); });
  }
  function placeLive(k, c){
    var h = head, sid = null; try{ sid = shopViewingSellerId; }catch(e){}
    var fresh = sid === k.id && c.shop;
    var st = $('shopStatusWrap'), slot = h.querySelector('.cu-ph-status');
    if(st && slot){ if(fresh){ slot.appendChild(st); } else if(h.contains(st)) { keepLive(h); } }
    if(slot) slot.hidden = !(fresh && st && !st.hidden);
    var up = $('shopUpvoteBtn'), us = h.querySelector('.cu-ph-upv');
    if(up && us){ if(fresh) us.appendChild(up); else if(h.contains(up)) keepLive(h); }
  }
  function hostTweaks(k){
    if(k.view === 'view-public-profile'){ var m = $('pubMore'); if(m && !m.open) m.open = true; }
    if(k.view === 'view-profile'){
      var ov = $('ptab-overview');
      if(k.tab === 'pilot' && !vis('ppane-overview')){ try{ switchProfileTab('overview'); }catch(e){} }
      if(ov) ov.classList.toggle('cu-hide', true);
    }
  }

  /* ------------------------------------------------------------------ navigation entre onglets */
  function goTab(t){
    if(!cur) return;
    var id = cur.id, own = id === me();
    if(t === 'shop'){ if(own){ if(views().indexOf('seller') !== -1) setAdminView('seller'); else openOwnSellerShop(); } else openSellerShop(id); }
    else if(t === 'pilot'){ if(own){ openProfile(); switchProfileTab('overview'); } else openPublicProfile(id); }
    else if(t === 'deliveries'){ setAdminView('courier'); }
    else if(t === 'settings'){ openProfile(); switchProfileTab('settings'); }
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
      if(kind === 'requests') return mob ? 4 : 6;
      return mob ? 4 : 8;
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
  function init(){
    noWidgets();
    ['routeApp','openSellerShop','openOwnSellerShop','openProfile','openPublicProfile','switchProfileTab','setAdminView','hideAllViews','loadShopUpvotes','renderShopStatus','setLang'].forEach(function(n){ after(n, render); });
    after('setLang', function(){ if(head) head.__html = null; render(); });
    // les modifications du shop ou du profil rafraîchissent l'en-tête
    ['saveShopEdit','saveSellerShop','saveProfile','saveStatus','clearStatus','toggleShopUpvote'].forEach(function(n){ after(n, function(){ if(cur) delete C[cur.id]; render(); }); });
    render();
  }
  window.CUProfile = { render:render, invalidate:function(id){ delete C[id || me()]; render(); } };
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
