/* =====================================================================
   COURIERS UNITED · Shell « Companion » (navigation principale)
   Une seule navigation : Marché · Commandes · Coursier · Mon shop · Gestion.
   - Ordinateur / second écran : rail vertical à gauche.
   - Téléphone : barre d'onglets en bas.
   Ce fichier ne fait qu'appeler les fonctions existantes d'index.html
   (routeApp, setClientTab, setAdminView, needLogin) : aucune logique métier ici.
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var $ = function(id){ return d.getElementById(id); };

  var ICONS = {
    market:'<path d="M4 9.5 5.2 4h13.6L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 11.6V20h13v-8.4"/><path d="M10 20v-5h4v5"/>',
    orders:'<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="m3.5 7.5 8.5 4.5 8.5-4.5"/><path d="M12 12v9"/>',
    courier:'<path d="M12 3 19 20l-7-3.8L5 20z"/>',
    seller:'<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.4 1.4 0 0 1 0 2l-6.2 6.2a1.4 1.4 0 0 1-2 0z"/><circle cx="8" cy="8" r="1.4"/>',
    admin:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'
  };
  var ITEMS = ['market','orders','courier','seller','admin'];
  var LABELS = {
    fr:{ market:'Marché', orders:'Commandes', courier:'Coursier', seller:'Mon shop', admin:'Gestion' },
    en:{ market:'Market', orders:'Orders', courier:'Courier', seller:'My shop', admin:'Manage' }
  };
  function lang(){ try{ return (typeof LANG !== 'undefined' && LANG === 'en') ? 'en' : 'fr'; }catch(e){ return 'fr'; } }

  function build(){
    var app = $('app'); if(!app || $('cuNav')) return;
    var nav = d.createElement('nav');
    nav.id = 'cuNav'; nav.className = 'cu-nav'; nav.setAttribute('aria-label', 'Navigation');
    var html = '<button type="button" class="cu-nav-logo" data-k="home" aria-label="Couriers United"><img src="/cu-logo.png" alt="" width="54" height="32"></button>';
    ITEMS.forEach(function(k){
      html += '<button type="button" class="cu-nav-btn" data-k="' + k + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[k] + '</svg>' +
        '<span class="cu-nav-l"></span><i class="cu-dot"></i></button>';
    });
    html += '<div class="cu-nav-sp"></div>';
    nav.innerHTML = html;
    app.insertBefore(nav, app.firstChild);
    nav.addEventListener('click', function(e){
      var b = e.target.closest('button'); if(!b) return;
      go(b.getAttribute('data-k'));
    });
    // le titre de section rejoint la barre du haut (à gauche des actions)
    var bar = d.querySelector('.app-topbar'), title = $('pageTitle');
    if(bar && title){
      var actions = bar.querySelector('.topbar-actions');
      bar.insertBefore(title, actions || null);
    }
    labels();
  }

  function labels(){
    var L = LABELS[lang()];
    d.querySelectorAll('#cuNav .cu-nav-btn').forEach(function(b){
      var k = b.getAttribute('data-k');
      b.querySelector('.cu-nav-l').textContent = L[k];
      b.setAttribute('aria-label', L[k]);
    });
  }

  function views(){
    try{ return availableViews(); }catch(e){ return ['client']; }
  }
  function isGuest(){ try{ return !session; }catch(e){ return true; } }

  function go(k){
    try{ if($('settingsPanel')) $('settingsPanel').hidden = true; }catch(e){}
    if(k === 'home'){ try{ goHome(); }catch(e){} top(); return; }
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
  function top(){ try{ window.scrollTo({ top:0, behavior:'auto' }); }catch(e){ window.scrollTo(0,0); } }

  // Section active : déduite de l'état existant (currentView / clientTab / vue affichée)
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
      var show = k === 'market' || k === 'orders' ||
        (guest ? (k === 'courier' || k === 'seller') : vs.indexOf(k) !== -1);
      b.hidden = !show;
      var isOn = k === on;
      b.classList.toggle('on', isOn);
      if(isOn) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    d.body.classList.toggle('cu-sec-orders', on === 'orders');
    dots();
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

  // Branche le rail sur les fonctions de navigation existantes (sans les modifier)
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
    ['routeApp','setClientTab','enterGuest','setAdminView','goHome','openSellerShop','openOwnSellerShop','hideAllViews'].forEach(function(n){ after(n, sync); });
    after('toggleDot', dots);
    after('setLang', function(){ labels(); sync(); });
    sync();
  }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
