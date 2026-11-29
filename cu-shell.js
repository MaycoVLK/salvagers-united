/* =====================================================================
   COURIERS UNITED · Shell « Terminal » (navigation + en-tête du dashboard)
   Une seule navigation : Marché · Commandes · Coursier · Mon shop · Gestion.
   - Grand écran / second écran : onglets façon Pip-Boy dans la barre du haut.
   - Téléphone : barre d'onglets en bas.
   Ce fichier ne fait qu'appeler les fonctions existantes d'index.html
   (routeApp, setClientTab, setAdminView, needLogin, openCreateOrder...).
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var $ = function(id){ return d.getElementById(id); };

  var ICONS = {
    market:'<path d="M4 9.5 5.2 4h13.6L20 9.5"/><path d="M4 9.5h16"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
    orders:'<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="m3.5 7.5 8.5 4.5 8.5-4.5"/><path d="M12 12v9"/>',
    courier:'<path d="M12 3 19 20l-7-3.8L5 20z"/>',
    seller:'<path d="M3.5 12.2V3.5h8.7l8.3 8.3-8.7 8.7z"/><path d="M8 8h.01"/>',
    admin:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><path d="M13 4v4M7 10v4M15 16v4"/>'
  };
  var ITEMS = ['market','orders','courier','seller','admin'];
  var TXT = {
    fr:{ market:'Marché', orders:'Commandes', courier:'Coursier', seller:'Mon shop', admin:'Gestion',
         hello:['Bonne nuit','Bonjour','Bon après-midi','Bonsoir'], online:'Terminal client · en ligne',
         newOrder:'Nouvelle commande', wanted:'Chercher un objet',
         none:'Aucune commande en cours. Le marché t\'attend.', one:'<b>1 commande</b> en cours', many:'<b>{n} commandes</b> en cours',
         transit:' · {n} en route vers toi' },
    en:{ market:'Market', orders:'Orders', courier:'Courier', seller:'My shop', admin:'Manage',
         hello:['Good night','Good morning','Good afternoon','Good evening'], online:'Client terminal · online',
         newOrder:'New order', wanted:'Find an item',
         none:'No order in progress. The market is waiting.', one:'<b>1 order</b> in progress', many:'<b>{n} orders</b> in progress',
         transit:' · {n} on the way to you' }
  };
  function lang(){ try{ return (typeof LANG !== 'undefined' && LANG === 'en') ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function L(){ return TXT[lang()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }

  /* ---------------- navigation ---------------- */
  function build(){
    var app = $('app'); if(!app || $('cuNav')) return;
    var nav = d.createElement('nav');
    nav.id = 'cuNav'; nav.className = 'cu-nav'; nav.setAttribute('aria-label', 'Navigation');
    var html = '';
    ITEMS.forEach(function(k){
      html += '<button type="button" class="cu-nav-btn" data-k="' + k + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[k] + '</svg>' +
        '<span class="cu-nav-l"></span><i class="cu-dot"></i></button>';
    });
    nav.innerHTML = html;
    nav.addEventListener('click', function(e){
      var b = e.target.closest('button'); if(!b) return;
      go(b.getAttribute('data-k'));
    });
    // les onglets vivent dans la barre du haut, entre le logo et les actions
    var bar = d.querySelector('.app-topbar');
    if(bar){
      var actions = bar.querySelector('.topbar-actions');
      bar.insertBefore(nav, actions || null);
      var title = $('pageTitle');
      if(title) bar.insertBefore(title, nav);
    } else {
      app.insertBefore(nav, app.firstChild);
    }
    labels();
  }

  function labels(){
    var t = L();
    d.querySelectorAll('#cuNav .cu-nav-btn').forEach(function(b){
      var k = b.getAttribute('data-k');
      b.querySelector('.cu-nav-l').textContent = t[k];
      b.setAttribute('aria-label', t[k]);
    });
  }

  function views(){ try{ return availableViews(); }catch(e){ return ['client']; } }
  function isGuest(){ try{ return !session; }catch(e){ return true; } }
  function top(){ try{ window.scrollTo({ top:0, behavior:'auto' }); }catch(e){ window.scrollTo(0,0); } }

  function go(k){
    try{ if($('settingsPanel')) $('settingsPanel').hidden = true; }catch(e){}
    if(isGuest()){
      if(k === 'market'){
        try{ if(clientTab === 'deliveries') clientTab = 'marketplace'; routeApp(); }catch(e){}
        top(); return;
      }
      try{ needLogin(k === 'seller' ? 'sell' : 'generic'); }catch(e){}
      return;
    }
    try{
      if(typeof viewingProfileId !== 'undefined') viewingProfileId = null;
      if(k === 'market'){ currentView = 'client'; if(clientTab === 'deliveries') clientTab = 'marketplace'; routeApp(); }
      else if(k === 'orders'){ currentView = 'client'; clientTab = 'deliveries'; routeApp(); }
      else { setAdminView(k); }
    }catch(e){ console.error(e); }
    top();
  }

  function activeKey(){
    var v; try{ v = currentView; }catch(e){ v = 'client'; }
    if(isGuest()) v = 'client';
    var shopOpen = $('view-seller-shop') && !$('view-seller-shop').hidden;
    if(v === 'client'){
      var ct; try{ ct = clientTab; }catch(e){ ct = 'marketplace'; }
      if(shopOpen) return 'market';
      return ct === 'deliveries' ? 'orders' : 'market';
    }
    return v;
  }

  function sync(){
    var nav = $('cuNav'); if(!nav) return;
    var guest = isGuest(), vs = views(), on = activeKey();
    nav.querySelectorAll('.cu-nav-btn').forEach(function(b){
      var k = b.getAttribute('data-k');
      var show = k === 'market' || k === 'orders' || (guest ? (k === 'courier' || k === 'seller') : vs.indexOf(k) !== -1);
      b.hidden = !show;
      var isOn = k === on;
      b.classList.toggle('on', isOn);
      if(isOn) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    d.body.classList.toggle('cu-sec-orders', on === 'orders');
    dots();
    homeHead();
  }

  function dotOn(id){ var el = $(id); return !!(el && el.classList.contains('show')); }
  function dots(){
    var map = {
      market: dotOn('dotTabMarketplace') || dotOn('dotTabResources') || dotOn('dotTabBlueprints'),
      orders: dotOn('dotTabDeliveries'),
      courier: dotOn('dotTabPending'),
      seller: dotOn('dotNavSeller'),
      admin: dotOn('dotNavAdmin')
    };
    d.querySelectorAll('#cuNav .cu-nav-btn').forEach(function(b){
      b.classList.toggle('has-dot', !!map[b.getAttribute('data-k')]);
    });
  }

  /* ---------------- en-tête du dashboard client ---------------- */
  function homeHead(){
    var box = $('clientTabDeliveries'); if(!box || isGuest()) return;
    var h = $('cuHomeHead');
    if(!h){
      h = d.createElement('header'); h.id = 'cuHomeHead'; h.className = 'cu-home-head';
      box.insertBefore(h, box.firstChild);
    }
    var t = L(), p = null;
    try{ p = profile; }catch(e){}
    var name = p ? (p.rsi_handle || p.discord_username || '') : '';
    var orders = []; try{ orders = clientOrdersCache || []; }catch(e){}
    var active = orders.filter(function(o){ return ['delivered','cancelled'].indexOf(o.status) === -1; });
    var moving = active.filter(function(o){ return o.status === 'in_transit'; }).length;
    var sum = !active.length ? t.none : (active.length === 1 ? t.one : t.many.replace('{n}', active.length));
    if(active.length && moving) sum += t.transit.replace('{n}', moving);
    var hr = new Date().getHours();
    var hello = t.hello[hr < 5 ? 0 : hr < 12 ? 1 : hr < 18 ? 2 : 3];
    var html =
      '<div class="cu-hh-l">' +
        '<div class="cu-kicker"><i></i>' + esc(t.online) + '</div>' +
        '<h1 class="cu-hh-t">' + esc(hello) + (name ? ', ' + esc(name) : '') + '</h1>' +
        '<p class="cu-hh-s">' + sum + '</p>' +
      '</div>' +
      '<div class="cu-hh-a">' +
        '<button type="button" class="btn-primary" data-a="order">+ ' + esc(t.newOrder) + '</button>' +
        '<button type="button" class="btn-secondary" data-a="wanted">' + esc(t.wanted) + '</button>' +
      '</div>';
    if(h.__html !== html){ h.innerHTML = html; h.__html = html; }
    if(!h.__bound){
      h.__bound = true;
      h.addEventListener('click', function(e){
        var b = e.target.closest('button[data-a]'); if(!b) return;
        try{
          if(b.getAttribute('data-a') === 'order') openCreateOrder();
          else openSellerCreateOption('resource');
        }catch(err){ console.error(err); }
      });
    }
  }

  /* ---------------- branchement sur les fonctions existantes ---------------- */
  function after(name, fn){
    var orig = window[name];
    if(typeof orig !== 'function') return;
    window[name] = function(){
      var r = orig.apply(this, arguments);
      if(r && typeof r.then === 'function'){ r.then(fn, fn); } else { try{ fn(); }catch(e){} }
      return r;
    };
  }

  function init(){
    d.body.classList.add('cu-shell');
    build();
    ['routeApp','setClientTab','enterGuest','setAdminView','goHome','openSellerShop','openOwnSellerShop','hideAllViews','loadClientDashboard'].forEach(function(n){ after(n, sync); });
    after('toggleDot', dots);
    after('setLang', function(){ labels(); sync(); });
    sync();
  }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
