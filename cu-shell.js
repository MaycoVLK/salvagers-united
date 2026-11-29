/* =====================================================================
   COURIERS UNITED · Shell « Terminal »
   - Navigation unique : Accueil (visiteurs) · Marché · Commandes · Coursier · Mon shop · Gestion
     PC : rail vertical à gauche (grand logo, statut en bas) · Téléphone : barre d'onglets en bas.
   - Page d'accueil pour les nouveaux visiteurs (#cuLanding).
   - En-tête du dashboard client (#cuHomeHead).
   Ce fichier n'appelle que des fonctions existantes d'index.html
   (routeApp, setClientTab, setAdminView, needLogin, loginDiscord, openCreateOrder,
   openListingDetail, mktCardHtml...). Aucune écriture en base.
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var $ = function(id){ return d.getElementById(id); };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------ textes */
  var TXT = {
    fr:{
      nav:{ landing:'Accueil', market:'Marché', orders:'Commandes', courier:'Coursier', seller:'Mon shop', admin:'Gestion' },
      navSec:'Navigation', online:'en ligne', local:'heure locale', login:'Se connecter',
      hello:['Bonne nuit','Bonjour','Bon après-midi','Bonsoir'], term:'Terminal client · en ligne',
      newOrder:'Nouvelle commande', wanted:'Chercher un objet',
      none:'Aucune commande en cours. Le marché t\'attend.', one:'<b>1 commande</b> en cours', many:'<b>{n} commandes</b> en cours',
      transit:' · {n} en route vers toi',
      L:{
        kicker:'Réseau d\'échange entre joueurs · Stanton · Pyro · Nyx',
        h1a:'Le marché des joueurs', h1b:'du \'verse',
        lead:'Achète du matériel crafté, des composants et des blueprints à d\'autres joueurs de Star Citizen. Récupère-les en jeu, ou fais-les livrer par un coursier là où tu te trouves.',
        explore:'Explorer le marché', openShop:'Ouvrir mon shop',
        fine:'Gratuit · connexion Discord · paiements en aUEC, dans le jeu',
        st:['annonces en ligne','shops actifs','systèmes desservis'],
        mapCap:'Réseau Couriers United',
        waysK:'01', waysT:'Trois façons de jouer', waysS:'Choisis ton rôle, ou les trois.',
        roles:[
          { k:'buy', t:'Acheter', h:'Trouve l\'objet qui te manque', s:['Parcours les annonces et les blueprints','Envoie ta demande ou ton offre au vendeur','Retrouve-le en jeu, ou fais-toi livrer'], c:'Voir le marché' },
          { k:'sell', t:'Vendre', h:'Ouvre ton shop en 2 minutes', s:['Liste tes objets et tes blueprints','Partage le lien de ton shop','Grimpe au classement de la semaine'], c:'Ouvrir mon shop' },
          { k:'deliver', t:'Livrer', h:'Deviens coursier', s:['Accepte des commandes près de toi','Achète et transporte la marchandise','Touche ta commission et monte en rang'], c:'Devenir coursier' }
        ],
        freshK:'02', freshT:'Derniers arrivages', freshS:'Mis en vente par des joueurs, en ce moment.', freshAll:'Tout le marché',
        rankK:'03', rankT:'Progresse, débloque, affiche-le', rankS:'Chaque livraison et chaque vente compte. Les rangs débloquent des cadres animés pour ton shop.',
        trackC:'Carrière coursier', trackS:'Carrière vendeur', unitC:'livraisons', unitS:'ventes',
        faqK:'04', faqT:'Questions fréquentes',
        faq:[
          ['C\'est gratuit ?','Oui. Tu te connectes avec Discord, sans rien payer. Tous les échanges se règlent en aUEC, dans le jeu.'],
          ['Comment se passe un échange ?','Tu envoies ta demande au vendeur et vous discutez par messagerie. Vous vous retrouvez en jeu pour l\'échange, ou un coursier s\'en charge. Le paiement se fait à la remise.'],
          ['À quoi sert un coursier ?','Si tu ne veux pas traverser le \'verse, un coursier achète ou récupère l\'objet et te l\'apporte. Le prix, commission comprise, est affiché avant que tu confirmes.'],
          ['Qu\'est-ce que vous voyez de mon compte Discord ?','Seulement ton pseudo et ton avatar. Jamais ton mot de passe ni tes messages.'],
          ['C\'est un site officiel ?','Non. C\'est un projet communautaire, non affilié à Cloud Imperium Games.']
        ],
        endT:'Prêt à décoller ?', endS:'Crée ton compte en un clic, ou jette d\'abord un œil au marché.', endBtn:'Se connecter avec Discord'
      }
    },
    en:{
      nav:{ landing:'Home', market:'Market', orders:'Orders', courier:'Courier', seller:'My shop', admin:'Manage' },
      navSec:'Navigation', online:'online', local:'local time', login:'Sign in',
      hello:['Good night','Good morning','Good afternoon','Good evening'], term:'Client terminal · online',
      newOrder:'New order', wanted:'Find an item',
      none:'No order in progress. The market is waiting.', one:'<b>1 order</b> in progress', many:'<b>{n} orders</b> in progress',
      transit:' · {n} on the way to you',
      L:{
        kicker:'Player trade network · Stanton · Pyro · Nyx',
        h1a:'The players\' market', h1b:'of the \'verse',
        lead:'Buy crafted gear, components and blueprints from other Star Citizen players. Pick them up in game, or have a courier deliver them wherever you are.',
        explore:'Explore the market', openShop:'Open my shop',
        fine:'Free · Discord sign-in · paid in aUEC, in game',
        st:['live listings','active shops','systems served'],
        mapCap:'Couriers United network',
        waysK:'01', waysT:'Three ways to play', waysS:'Pick your role, or all three.',
        roles:[
          { k:'buy', t:'Buy', h:'Find the item you\'re missing', s:['Browse listings and blueprints','Send your request or offer to the seller','Meet in game, or get it delivered'], c:'Browse the market' },
          { k:'sell', t:'Sell', h:'Open your shop in 2 minutes', s:['List your items and blueprints','Share your shop link','Climb the weekly leaderboard'], c:'Open my shop' },
          { k:'deliver', t:'Deliver', h:'Become a courier', s:['Accept orders near you','Buy and haul the cargo','Earn your commission and rank up'], c:'Become a courier' }
        ],
        freshK:'02', freshT:'Just landed', freshS:'Listed by players, right now.', freshAll:'Whole market',
        rankK:'03', rankT:'Progress, unlock, show it off', rankS:'Every delivery and every sale counts. Ranks unlock animated frames for your shop.',
        trackC:'Courier career', trackS:'Seller career', unitC:'deliveries', unitS:'sales',
        faqK:'04', faqT:'FAQ',
        faq:[
          ['Is it free?','Yes. You sign in with Discord and pay nothing. Every trade is settled in aUEC, in game.'],
          ['How does a trade work?','Send your request to the seller and chat in the messenger. You meet in game for the trade, or a courier handles it. Payment happens on hand-over.'],
          ['What is a courier for?','If you don\'t want to cross the \'verse, a courier buys or picks up the item and brings it to you. The price, commission included, is shown before you confirm.'],
          ['What do you see from my Discord account?','Only your username and avatar. Never your password or your messages.'],
          ['Is this an official site?','No. It\'s a community project, not affiliated with Cloud Imperium Games.']
        ],
        endT:'Ready for launch?', endS:'Create your account in one click, or take a look at the market first.', endBtn:'Sign in with Discord'
      }
    }
  };
  function lang(){ try{ return (typeof LANG !== 'undefined' && LANG === 'en') ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function T(){ return TXT[lang()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function isGuest(){ try{ return !session; }catch(e){ return true; } }
  function views(){ try{ return availableViews(); }catch(e){ return ['client']; } }
  function top(){ try{ window.scrollTo({ top:0, behavior:'auto' }); }catch(e){ window.scrollTo(0,0); } }

  /* ------------------------------------------------------------------ icônes */
  var ICONS = {
    landing:'<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-6h4v6"/>',
    market:'<path d="M4 9.5 5.2 4h13.6L20 9.5"/><path d="M4 9.5h16"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
    orders:'<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="m3.5 7.5 8.5 4.5 8.5-4.5"/><path d="M12 12v9"/>',
    courier:'<path d="M12 3 19 20l-7-3.8L5 20z"/>',
    seller:'<path d="M3.5 12.2V3.5h8.7l8.3 8.3-8.7 8.7z"/><path d="M8 8h.01"/>',
    admin:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><path d="M13 4v4M7 10v4M15 16v4"/>',
    buy:'<path d="M4 6h2l2 10h10l2-7H7"/><circle cx="9.5" cy="19.5" r="1"/><circle cx="17" cy="19.5" r="1"/>',
    sell:'<path d="M3.5 12.2V3.5h8.7l8.3 8.3-8.7 8.7z"/><path d="M8 8h.01"/>',
    deliver:'<path d="M12 3 19 20l-7-3.8L5 20z"/>'
  };
  var ITEMS = ['landing','market','orders','courier','seller','admin'];
  function svg(k){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[k] + '</svg>'; }

  /* ------------------------------------------------------------------ état */
  // La page d'accueil s'affiche pour un visiteur qui arrive sur la racine du site, sans lien profond.
  var landingOn = (function(){
    try{
      if(sessionStorage.getItem('cu_pending_shop')) return false;
      var q = location.search;
      if(/[?&](tab|item|shop|listing|bp)=/.test(q)) return false;
      return location.pathname === '/' || location.pathname === '';
    }catch(e){ return true; }
  })();

  /* ------------------------------------------------------------------ navigation */
  function build(){
    var app = $('app'); if(!app || $('cuNav')) return;
    var nav = d.createElement('nav');
    nav.id = 'cuNav'; nav.className = 'cu-nav'; nav.setAttribute('aria-label', 'Navigation');
    var html =
      '<button type="button" class="cu-rail-brand" data-k="home" aria-label="Couriers United">' +
        '<img src="/cu-logo.png" alt="" width="148" height="88">' +
        '<span class="cu-wm"><b>COURIERS</b><small>UNITED</small></span>' +
      '</button>' +
      '<div class="cu-rail-sec" data-t="navSec"></div>';
    ITEMS.forEach(function(k){
      html += '<button type="button" class="cu-nav-btn" data-k="' + k + '">' +
        '<span class="cu-ic">' + svg(k) + '</span><span class="cu-nav-l"></span><i class="cu-lock" aria-hidden="true"></i><i class="cu-dot"></i></button>';
    });
    html += '<div class="cu-nav-sp"></div>' +
      '<div class="cu-rail-foot">' +
        '<div class="cu-st"><i></i><b id="cuOnline">0</b><span data-t="online"></span></div>' +
        '<div class="cu-st cu-clock"><span id="cuClock">--:--</span><span data-t="local"></span></div>' +
        '<button type="button" class="btn-primary cu-rail-login" data-k="login" hidden></button>' +
      '</div>';
    nav.innerHTML = html;
    nav.addEventListener('click', function(e){
      var b = e.target.closest('button[data-k]'); if(!b) return;
      go(b.getAttribute('data-k'));
    });
    app.insertBefore(nav, app.firstChild);
    // titre de section dans la barre du haut, à gauche des actions
    var bar = d.querySelector('.app-topbar'), title = $('pageTitle');
    if(bar){
      var st = d.createElement('div'); st.id = 'cuSecTitle'; st.className = 'cu-sec-title';
      bar.insertBefore(st, bar.querySelector('.topbar-actions') || null);
      if(title){ title.classList.add('cu-src-title'); try{ new MutationObserver(secTitle).observe(title, { childList:true, characterData:true, subtree:true, attributes:true, attributeFilter:['hidden'] }); }catch(e){} }
    }
    labels();
    clock(); setInterval(clock, 20000);
    mirrorOnline();
  }

  function labels(){
    var t = T();
    d.querySelectorAll('#cuNav .cu-nav-btn').forEach(function(b){
      var k = b.getAttribute('data-k');
      b.querySelector('.cu-nav-l').textContent = t.nav[k];
      b.setAttribute('aria-label', t.nav[k]);
    });
    d.querySelectorAll('#cuNav [data-t]').forEach(function(el){ el.textContent = ' ' + t[el.getAttribute('data-t')]; });
    var lg = d.querySelector('#cuNav .cu-rail-login'); if(lg) lg.textContent = t.login;
  }
  function clock(){
    var c = $('cuClock'); if(!c) return;
    var n = new Date();
    c.textContent = ('0' + n.getHours()).slice(-2) + ':' + ('0' + n.getMinutes()).slice(-2);
  }
  function mirrorOnline(){
    var src = $('onlineCountLabel'), dst = $('cuOnline'); if(!src || !dst) return;
    var upd = function(){ dst.textContent = src.textContent || '0'; };
    upd();
    try{ new MutationObserver(upd).observe(src, { childList:true, characterData:true, subtree:true }); }catch(e){}
  }

  function go(k){
    try{ if($('settingsPanel')) $('settingsPanel').hidden = true; }catch(e){}
    if(k === 'login'){ try{ loginDiscord(); }catch(e){} return; }
    if(k === 'home'){ k = isGuest() ? 'landing' : 'orders'; }
    if(k === 'landing'){ showLanding(); return; }
    landingOn = false;
    if(isGuest()){
      if(k === 'market'){
        try{ if(clientTab === 'deliveries') clientTab = 'marketplace'; routeApp(); }catch(e){}
        top(); return;
      }
      try{ needLogin(k === 'seller' ? 'sell' : 'generic'); }catch(e){}
      sync(); return;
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
    if(isGuest() && landingOn) return 'landing';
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
      var show = k === 'landing' ? guest : (k === 'market' || k === 'orders' || (guest ? (k === 'courier' || k === 'seller') : vs.indexOf(k) !== -1));
      b.hidden = !show;
      b.classList.toggle('locked', guest && (k === 'orders' || k === 'courier' || k === 'seller'));
      var isOn = k === on;
      b.classList.toggle('on', isOn);
      if(isOn) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    var lg = nav.querySelector('.cu-rail-login'); if(lg) lg.hidden = !guest;
    d.body.classList.toggle('cu-sec-orders', on === 'orders');
    d.body.classList.toggle('cu-on-landing', on === 'landing');
    dots();
    homeHead();
    applyLanding();
    secTitle();
  }
  // titre de la barre du haut : celui de l'écran s'il existe, sinon le nom de la section
  function secTitle(){
    var st = $('cuSecTitle'); if(!st) return;
    var title = $('pageTitle'), on = activeKey(), t = T();
    var txt = (title && !title.hidden && title.textContent && title.textContent.trim() !== '—') ? title.textContent.trim() : (t.nav[on] || '');
    if(isGuest() && on === 'landing') txt = '';
    st.textContent = txt;
    st.hidden = !txt;
  }

  function dotOn(id){ var el = $(id); return !!(el && el.classList.contains('show')); }
  function dots(){
    var map = {
      market: dotOn('dotTabMarketplace') || dotOn('dotTabResources') || dotOn('dotTabBlueprints'),
      orders: dotOn('dotTabDeliveries'), courier: dotOn('dotTabPending'),
      seller: dotOn('dotNavSeller'), admin: dotOn('dotNavAdmin')
    };
    d.querySelectorAll('#cuNav .cu-nav-btn').forEach(function(b){ b.classList.toggle('has-dot', !!map[b.getAttribute('data-k')]); });
  }

  /* ------------------------------------------------------------------ dashboard : en-tête */
  function homeHead(){
    var box = $('clientTabDeliveries'); if(!box || isGuest()) return;
    var h = $('cuHomeHead');
    if(!h){ h = d.createElement('header'); h.id = 'cuHomeHead'; h.className = 'cu-home-head'; box.insertBefore(h, box.firstChild); }
    var t = T(), p = null; try{ p = profile; }catch(e){}
    var name = p ? (p.rsi_handle || p.discord_username || '') : '';
    var orders = []; try{ orders = clientOrdersCache || []; }catch(e){}
    var active = orders.filter(function(o){ return ['delivered','cancelled'].indexOf(o.status) === -1; });
    var moving = active.filter(function(o){ return o.status === 'in_transit'; }).length;
    var sum = !active.length ? t.none : (active.length === 1 ? t.one : t.many.replace('{n}', active.length));
    if(active.length && moving) sum += t.transit.replace('{n}', moving);
    var hr = new Date().getHours();
    var hello = t.hello[hr < 5 ? 0 : hr < 12 ? 1 : hr < 18 ? 2 : 3];
    var html =
      '<div class="cu-hh-l"><div class="cu-kicker"><i></i>' + esc(t.term) + '</div>' +
      '<h1 class="cu-hh-t">' + esc(hello) + (name ? ', <span>' + esc(name) + '</span>' : '') + '</h1>' +
      '<p class="cu-hh-s">' + sum + '</p></div>' +
      '<div class="cu-hh-a"><button type="button" class="btn-primary" data-a="order">+ ' + esc(t.newOrder) + '</button>' +
      '<button type="button" class="btn-secondary" data-a="wanted">' + esc(t.wanted) + '</button></div>';
    if(h.__html !== html){ h.innerHTML = html; h.__html = html; }
    if(!h.__bound){
      h.__bound = true;
      h.addEventListener('click', function(e){
        var b = e.target.closest('button[data-a]'); if(!b) return;
        try{ if(b.getAttribute('data-a') === 'order') openCreateOrder(); else openSellerCreateOption('resource'); }catch(err){ console.error(err); }
      });
    }
  }

  /* ------------------------------------------------------------------ page d'accueil visiteurs */
  function mapSvg(){
    // Carte schématique (pas à l'échelle) : trois systèmes, routes de saut, un cargo en transit.
    var anim = reduced ? '' :
      '<circle r="3.2" class="cu-ship"><animateMotion dur="9s" repeatCount="indefinite" rotate="auto" path="M120 250 Q260 150 400 110 Q520 80 600 230"/></circle>' +
      '<circle r="2.4" class="cu-ship b"><animateMotion dur="13s" begin="-4s" repeatCount="indefinite" path="M600 230 Q470 330 300 345"/></circle>';
    function sys(x, y, name, c, r){
      return '<g class="cu-sys" style="--s:' + c + '" transform="translate(' + x + ' ' + y + ')">' +
        '<circle class="o3" r="' + (r + 46) + '"/><circle class="o2" r="' + (r + 28) + '"/><circle class="o1" r="' + (r + 14) + '"/>' +
        '<circle class="star" r="' + r + '"/>' +
        '<text y="' + (r + 66) + '">' + name + '</text></g>';
    }
    return '<svg class="cu-map" viewBox="0 0 720 420" role="img" aria-label="Stanton, Pyro, Nyx">' +
      '<defs><pattern id="cuGrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" class="g"/></pattern>' +
      '<radialGradient id="cuFade"><stop offset="55%" stop-color="#fff"/><stop offset="100%" stop-color="#000"/></radialGradient>' +
      '<mask id="cuMask"><rect width="720" height="420" fill="url(#cuFade)"/></mask></defs>' +
      '<rect width="720" height="420" fill="url(#cuGrid)" mask="url(#cuMask)"/>' +
      '<g class="cu-axes"><path d="M360 18V402M18 210H702"/><circle cx="360" cy="210" r="170"/><circle cx="360" cy="210" r="96"/></g>' +
      (reduced ? '' : '<g class="cu-sweep"><path d="M360 210 L360 40 A170 170 0 0 1 507 125 Z"/></g>') +
      '<path class="cu-route" d="M120 250 Q260 150 400 110 Q520 80 600 230"/>' +
      '<path class="cu-route b" d="M600 230 Q470 330 300 345"/>' +
      sys(120, 250, 'STANTON', 'var(--sys-stanton)', 9) +
      sys(600, 230, 'PYRO', 'var(--sys-pyro)', 8) +
      sys(300, 345, 'NYX', 'var(--sys-nyx)', 7) +
      anim +
      '<g class="cu-hud-t"><text x="22" y="34">NAV // SYS-MAP</text><text x="698" y="34" text-anchor="end">3 SYS</text><text x="22" y="404">LAT 00.00</text><text x="698" y="404" text-anchor="end">ROUTES OK</text></g>' +
      '</svg>';
  }
  function trackHtml(title, unit, ranks){
    var th = [0, 5, 15, 25];
    return '<div class="cu-track"><div class="cu-track-h"><span>' + esc(title) + '</span><em>' + esc(unit) + '</em></div><ol>' +
      ranks.map(function(r, i){
        return '<li style="--i:' + i + '"><i></i><b>' + esc(r) + '</b><span>' + th[i] + (i === 3 ? '+' : '') + '</span></li>';
      }).join('') + '</ol></div>';
  }
  function landingHtml(){
    var t = T(), L = t.L;
    return '' +
    '<section class="cu-l-hero">' +
      '<div class="cu-l-copy">' +
        '<div class="cu-kicker"><i></i>' + esc(L.kicker) + '</div>' +
        '<h1 class="cu-l-h1">' + esc(L.h1a) + '<br><span>' + esc(L.h1b) + '</span></h1>' +
        '<p class="cu-l-lead">' + esc(L.lead) + '</p>' +
        '<div class="cu-l-cta"><button type="button" class="btn-primary" data-l="market">' + esc(L.explore) + ' ›</button>' +
        '<button type="button" class="btn-secondary" data-l="sell">' + esc(L.openShop) + '</button></div>' +
        '<p class="cu-l-fine">' + esc(L.fine) + '</p>' +
        '<dl class="cu-l-stats"><div><dt id="cuStL">—</dt><dd>' + esc(L.st[0]) + '</dd></div><div><dt id="cuStS">—</dt><dd>' + esc(L.st[1]) + '</dd></div><div><dt>3</dt><dd>' + esc(L.st[2]) + '</dd></div></dl>' +
      '</div>' +
      '<figure class="cu-l-map">' + mapSvg() + '<figcaption>' + esc(L.mapCap) + '</figcaption></figure>' +
    '</section>' +

    '<section class="cu-l-sec">' + secHead(L.waysK, L.waysT, L.waysS) +
      '<div class="cu-roles">' + L.roles.map(function(r){
        return '<article class="cu-role" data-r="' + r.k + '"><div class="cu-role-top"><span class="cu-role-ic">' + svg(r.k) + '</span><span class="cu-role-t">' + esc(r.t) + '</span></div>' +
          '<h3>' + esc(r.h) + '</h3><ol>' + r.s.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
          '<button type="button" class="btn-secondary" data-l="' + r.k + '">' + esc(r.c) + ' ›</button></article>';
      }).join('') + '</div></section>' +

    '<section class="cu-l-sec">' + secHead(L.freshK, L.freshT, L.freshS, '<button type="button" class="mk-link" data-l="market">' + esc(L.freshAll) + ' ›</button>') +
      '<div class="marketplace-grid cu-l-fresh" id="cuLFresh"></div></section>' +

    '<section class="cu-l-sec">' + secHead(L.rankK, L.rankT, L.rankS) +
      '<div class="cu-tracks">' + trackHtml(L.trackC, L.unitC, ['Rookie','Junior','Senior','Master']) + trackHtml(L.trackS, L.unitS, ['Novice','Trader','Merchant','Tycoon']) + '</div></section>' +

    '<section class="cu-l-sec cu-l-faq">' + secHead(L.faqK, L.faqT, '') +
      '<div class="cu-faq">' + L.faq.map(function(q){ return '<details><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>'; }).join('') + '</div></section>' +

    '<section class="cu-l-end"><div><h2>' + esc(L.endT) + '</h2><p>' + esc(L.endS) + '</p></div>' +
      '<div class="cu-l-cta"><button type="button" class="btn-primary" data-l="login">' + esc(L.endBtn) + '</button>' +
      '<button type="button" class="btn-secondary" data-l="market">' + esc(L.explore) + '</button></div></section>';
  }
  function secHead(k, title, sub, extra){
    return '<header class="cu-sec-h"><span class="cu-sec-k">' + esc(k) + '</span><div class="cu-sec-tt"><h2>' + esc(title) + '</h2>' +
      (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>' + (extra || '') + '</header>';
  }

  var landingLang = null, landingData = false;
  function ensureLanding(){
    var el = $('cuLanding');
    if(!el){
      el = d.createElement('div'); el.id = 'cuLanding'; el.className = 'cu-landing'; el.hidden = true;
      var anchor = $('view-client-dash'); if(!anchor) return null;
      anchor.parentNode.insertBefore(el, anchor);
      el.addEventListener('click', function(e){
        var b = e.target.closest('[data-l]'); if(!b) return;
        var a = b.getAttribute('data-l');
        if(a === 'market' || a === 'buy') go('market');
        else if(a === 'sell'){ try{ needLogin('sell'); }catch(err){} }
        else if(a === 'deliver' || a === 'login'){ try{ loginDiscord(); }catch(err){} }
      });
    }
    if(landingLang !== lang()){ el.innerHTML = landingHtml(); landingLang = lang(); landingData = false; }
    if(!landingData){ landingData = true; loadLandingData(); }
    return el;
  }
  async function loadLandingData(){
    try{
      if(typeof sb === 'undefined') return;
      var r = await Promise.all([
        sb.from('marketplace_listings').select('id', { count:'exact', head:true }).eq('is_deleted', false),
        sb.from('marketplace_shops').select('id', { count:'exact', head:true }),
        sb.from('marketplace_listings').select('*').eq('is_deleted', false).order('created_at', { ascending:false }).limit(6)
      ]);
      var fmtN = function(n){ try{ return fmtNum(n); }catch(e){ return String(n); } };
      if(r[0] && typeof r[0].count === 'number' && $('cuStL')) $('cuStL').textContent = fmtN(r[0].count);
      if(r[1] && typeof r[1].count === 'number' && $('cuStS')) $('cuStS').textContent = fmtN(r[1].count);
      var listings = (r[2] && r[2].data) || [];
      var box = $('cuLFresh'); if(!box) return;
      if(!listings.length){ box.closest('.cu-l-sec').hidden = true; return; }
      var ids = listings.map(function(l){ return l.seller_id; }).filter(function(v, i, a){ return a.indexOf(v) === i; });
      var sh = await sb.from('marketplace_shops').select('id,shop_name,theme_color,location_system').in('id', ids);
      var map = {}; ((sh && sh.data) || []).forEach(function(s){ map[s.id] = s; });
      box.innerHTML = listings.map(function(l){ return mktCardHtml(l, map); }).join('');
    }catch(e){ console.warn('landing', e); }
  }
  function showLanding(){
    landingOn = true;
    try{ hideAllViews(); }catch(e){}
    var dash = $('view-client-dash'); if(dash) dash.hidden = true;
    sync(); top();
  }
  function applyLanding(){
    var el = $('cuLanding');
    var want = isGuest() && landingOn;
    if(want){
      el = ensureLanding(); if(!el) return;
      ['view-client-dash','view-listing-detail','view-seller-shop'].forEach(function(id){ var v = $(id); if(v) v.hidden = true; });
      el.hidden = false;
    } else if(el){ el.hidden = true; }
  }

  /* ------------------------------------------------------------------ branchements */
  function after(name, fn){
    var orig = window[name];
    if(typeof orig !== 'function') return;
    window[name] = function(){
      var r = orig.apply(this, arguments);
      if(r && typeof r.then === 'function'){ r.then(fn, fn); } else { try{ fn(); }catch(e){} }
      return r;
    };
  }
  function before(name, fn){
    var orig = window[name];
    if(typeof orig !== 'function') return;
    window[name] = function(){ try{ fn(); }catch(e){} return orig.apply(this, arguments); };
  }

  function init(){
    d.body.classList.add('cu-shell');
    build();
    // ouvrir une fiche, un shop ou un autre écran quitte la page d'accueil
    ['openListingDetail','openSellerShop','openShopsDirectory','openPublicProfile','openCreateOrder'].forEach(function(n){ before(n, function(){ landingOn = false; }); });
    ['routeApp','setClientTab','enterGuest','setAdminView','goHome','openSellerShop','openOwnSellerShop','openListingDetail','loadClientDashboard'].forEach(function(n){ after(n, sync); });
    after('toggleDot', dots);
    after('setLang', function(){ labels(); landingLang = null; sync(); });
    sync();
  }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
