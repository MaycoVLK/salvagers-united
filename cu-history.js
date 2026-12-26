/* =====================================================================
   COURIERS UNITED · Bouton « Page précédente » du navigateur
   Le site affiche tous ses écrans dans une seule page : sans aide, le bouton Retour du
   navigateur quitte le site. Ici, chaque écran visité est inscrit dans l'historique
   (history.pushState) et Retour / Suivant rouvrent l'écran correspondant
   (marché, shop d'un joueur, fiche d'un objet, Jobs, Ma boutique, etc.).
   L'adresse affichée ne change pas : seuls les écrans sont mémorisés.
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var $ = function(id){ return d.getElementById(id); };
  function vis(id){ var el = $(id); return !!(el && !el.hidden); }
  function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function cur(){ try{ return window.CU ? window.CU.current() : null; }catch(e){ return null; } }

  var lastListing = null, lastCreate = null;

  /* ------------------------------------------------------------------ l'écran affiché, sous forme d'état */
  function capture(){
    var k = cur();
    if(k === 'landing' || k === 'jobs' || k === 'faq'){
      var s = { t:k };
      if(k === 'jobs' && window.CUJobs && window.CUJobs.tab) s.tab = window.CUJobs.tab();
      return s;
    }
    if(vis('view-listing-detail')) return lastListing ? { t:'listing', id:lastListing } : null;
    var all = ['listings','blueprints','resources'].find(function(w){ return vis('view-shop-all-' + w); });
    if(all){ var sid0 = null; try{ sid0 = shopViewingSellerId; }catch(e){} return { t:'shopall', w:all, id:sid0 }; }
    if(vis('view-seller-shop-edit')) return { t:'edit' };
    var sc = ['listing','blueprint','resource'].find(function(w){ return vis('view-seller-create-' + w); });
    if(sc) return { t:'sellcreate', w:sc };
    if(vis('view-create')) return { t:'create' };
    if(vis('view-seller-shop')){
      var sid = null; try{ sid = shopViewingSellerId; }catch(e){}
      if(vis('sellerBlocked') || sid === me()) return { t:'company' };
      return sid ? { t:'shop', id:sid } : null;
    }
    if(vis('view-shops-directory')) return { t:'dir' };
    if(vis('view-profile')) return { t:'settings' };
    if(vis('view-public-profile')){ var pid = null; try{ pid = viewingProfileId; }catch(e){} return pid ? { t:'pubprofile', id:pid } : null; }
    if(vis('view-messages-mobile')) return { t:'msg' };
    if(vis('view-admin-dash')) return window.CUAdmin ? window.CUAdmin.state() : { t:'admin' };
    if(vis('view-client-dash')){
      var ct = 'marketplace'; try{ ct = clientTab; }catch(e){}
      return ct === 'deliveries' ? { t:'orders' } : { t:'market', tab:ct };
    }
    return null;
  }
  function sig(s){ return s ? JSON.stringify(s) : ''; }

  /* ------------------------------------------------------------------ rouvrir un écran */
  var restoring = 0;
  function restore(s){
    restoring = Date.now();
    try{ closeMessagesPanel(); }catch(e){}
    try{ if($('settingsPanel')) $('settingsPanel').hidden = true; }catch(e){}
    var guest = !me();
    try{
      switch(s && s.t){
        case 'landing': window.CU.go(guest ? 'landing' : 'orders'); break;
        case 'faq': window.CU.go('faq'); break;
        case 'jobs': window.CU.go('jobs'); if(s.tab && window.CUJobs && window.CUJobs.setTab) window.CUJobs.setTab(s.tab); break;
        case 'orders': window.CU.go(guest ? 'landing' : 'orders'); break;
        case 'market':
          window.CU.go('market');
          if(s.tab && s.tab !== 'deliveries'){ try{ setClientTab(s.tab); }catch(e){} }
          break;
        case 'admin':
          // déjà sur la page (fiche refermée) : rien ne se recharge, la prochaine fiche ouverte a droit à son entrée
          if(vis('view-admin-dash')) restoring = 0; else window.CU.go('admin');
          if(window.CUAdmin) window.CUAdmin.set(s); return;
        case 'company': window.CU.go('company'); break;
        case 'shop': openSellerShop(s.id); break;
        case 'pubprofile': openPublicProfile(s.id); break;
        case 'listing': openListingDetail(s.id); break;
        case 'dir': openShopsDirectory(); break;
        case 'settings': if(window.CUProfile) window.CUProfile.settings(); else openProfile(); break;
        case 'edit': openSellerShopEdit(); break;
        case 'create': openCreateOrder(); break;
        case 'sellcreate': openSellerCreateOption(s.w); break;
        case 'msg': openMobileMessages(); break;
        case 'shopall':
          var go = function(){ ({ listings:openShopAllListings, blueprints:openShopAllBlueprints, resources:openShopAllResources })[s.w](); };
          var sid = null; try{ sid = shopViewingSellerId; }catch(e){}
          if(s.id && sid !== s.id){ Promise.resolve(openSellerShop(s.id)).then(go, go); } else go();
          break;
        default: window.CU.go(guest ? 'landing' : 'orders');
      }
    }catch(e){ console.warn('history', e); }
    try{ window.scrollTo({ top:0, behavior:'auto' }); }catch(e){}
  }

  /* ------------------------------------------------------------------ inscrire chaque nouvel écran */
  var timer = 0, ready = false;
  function schedule(){
    if(!ready) return;
    clearTimeout(timer);
    timer = setTimeout(record, 250);
  }
  function record(){
    var s = capture(); if(!s) return;
    var st = history.state && history.state.cu;
    if(sig(st) === sig(s)) return;
    // pendant un retour en arrière, on ne crée pas de nouvelle entrée : on met juste l'état à jour
    if(restoring && Date.now() - restoring < 2000){ history.replaceState({ cu:s }, ''); return; }
    history.pushState({ cu:s }, '');
  }
  window.addEventListener('popstate', function(e){
    var s = e.state && e.state.cu;
    clearTimeout(timer);
    restore(s || { t:'landing' });
  });

  function after(name, fn){
    var orig = window[name]; if(typeof orig !== 'function') return;
    window[name] = function(){ var a = arguments, r = orig.apply(this, a); try{ fn(a); }catch(e){} if(r && typeof r.then === 'function') r.then(schedule, schedule); else schedule(); return r; };
  }
  function init(){
    after('openListingDetail', function(a){ lastListing = a[0] || lastListing; });
    after('openSellerCreateOption', function(a){ lastCreate = a[0]; });
    ['routeApp','setClientTab','setAdminView','openSellerShop','openOwnSellerShop','openPublicProfile','openProfile','openShopsDirectory','openCreateOrder',
     'openSellerShopEdit','openShopAllListings','openShopAllBlueprints','openShopAllResources','openMobileMessages','switchProfileTab','goHome','closeSellerShop'].forEach(function(n){ after(n, function(){}); });
    // pages « maison » (accueil, Jobs, FAQ) et onglets internes de Jobs
    d.addEventListener('cu:nav', schedule);
    var nav = $('cuNav'); if(nav) nav.addEventListener('click', function(){ setTimeout(schedule, 0); });
    var mo = window.MutationObserver ? new MutationObserver(schedule) : null;
    if(mo){
      var ids = []; try{ ids = ALL_VIEWS.slice(); }catch(e){}
      ids.concat(['cuLanding','cuJobsPage','cuFaqPage']).forEach(function(id){ var el = $(id); if(el) mo.observe(el, { attributes:true, attributeFilter:['hidden'] }); });
    }
    // premier écran : il remplace l'entrée actuelle (pas de doublon)
    setTimeout(function(){
      ready = true;
      var s = capture();
      if(s) history.replaceState({ cu:s }, '');
      // pages maison créées après coup : on les observe aussi
      if(mo) ['cuLanding','cuJobsPage','cuFaqPage'].forEach(function(id){ var el = $(id); if(el) mo.observe(el, { attributes:true, attributeFilter:['hidden'] }); });
    }, 1500);
  }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
