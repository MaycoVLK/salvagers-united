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
      nav:{ radio:'Radio', arcade:'Arcade', landing:'Accueil', market:'Market', orders:'Le pont', company:'Mon entreprise', courier:'Coursier', jobs:'Jobs', trade:'Trade', refinery:'Raffinerie', create:'Créer', seller:'Mon shop', admin:'Gestion', faq:'FAQ', ingame:'Overlay', rank:'Classement', more:'Plus' },
      co:{ k:'Mon entreprise', shop:'Shop', courier:'Livraisons', profile:'Profil', lead:'Ton shop, tes livraisons et ton dossier pilote, au même endroit.' },
      extra:{ profile:'Mon profil', pilot:'Profil pilote', shops:'Shops' },
      dash:{ cur:['Commandes en cours','Le suivi en direct de tes livraisons.'], again:['Commander à nouveau','Tes dernières livraisons, en un clic.'],
             fresh:['Nouveautés du marché','Les dernières annonces publiées par des joueurs.'], hist:['Historique','Toutes tes commandes livrées ou annulées.'],
             all:'Tout le marché', full:'Historique complet', show:'Afficher', hide:'Masquer',
             none:['Aucune commande en cours','Le prochain cargo n\'attend que toi.'] },
      navSec:'Navigation', online:'en ligne', local:'heure locale', off:'Hors service', radio:'Radio', arcade:'Arcade', radioOn:'À l\'antenne', arcadeS:'3 jeux', arcadeM:'Échecs', login:'Se connecter',
      hello:['Bonne nuit','Bonjour','Bon après-midi','Bonsoir'], term:'Terminal client · en ligne',
      newOrder:'Nouvelle commande', wanted:'Chercher un objet',
      none:'Aucune commande en cours. Le marché t\'attend.', one:'<b>1 commande</b> en cours', many:'<b>{n} commandes</b> en cours',
      transit:' · {n} en route vers toi',
      L:{
        kicker:'Communauté Star Citizen · Stanton · Pyro · Nyx',
        h1a:'Trouve ton crew.', h1b:'Fais carrière.',
        lead:'Des jobs entre joueurs (primes, escortes, taxi, events), des équipages qui se montent en direct et des coursiers qui livrent dans tout le \'verse. Chaque mission réussie te fait monter en rang.',
        explore:'Voir les jobs', live:'Voir ce qui se passe', login:'Rejoindre avec Discord',
        fine:'Gratuit · connexion Discord · récompenses en aUEC, réglées dans le jeu',
        st:['jobs ouverts','joueurs dispo maintenant','systèmes couverts'],
        mapCap:'Réseau Couriers United',
        waysK:'01', waysT:'Quatre façons de jouer ensemble', waysS:'Un métier, un équipage, une carrière : choisis ton rôle, ou cumule-les.',
        roles:[
          { k:'jobs', t:'Jobs', h:'Publie ou décroche un contrat', s:['Primes, escortes, taxi, minage, salvage, events','Accepte, joue : l\'organisateur valide ta mission','Récompense en aUEC, réglée en jeu'], c:'Voir le tableau' },
          { k:'crew', t:'Crew', h:'Monte ton équipage maintenant', s:['« Ma dispo » : crewman, coursier ou les deux','Tu apparais sur le site, l\'overlay et Discord','Ta dispo se coupe toute seule à la fin'], c:'Voir qui est dispo' },
          { k:'deliver', t:'Livraisons', h:'Deviens coursier', s:['Accepte des commandes près de toi','Achète et transporte la marchandise','Touche ta commission et monte en rang'], c:'Devenir coursier' },
          { k:'career', t:'Carrières', h:'Progresse et débloque', s:['Rangs jobber, coursier et vendeur','Succès vérifiés par le site, jamais déclarés à la main','Cadres animés à afficher sur ta bannière'], c:'Voir les carrières' }
        ],
        liveK:'02', liveT:'En ce moment dans le \'verse', liveS:'Les contrats ouverts et les joueurs prêts à embarquer, en direct.',
        jobsT:'Derniers jobs ouverts', jobsAll:'Tout le tableau', jobsNone:'Aucun job ouvert pour le moment. Sois le premier à en publier un.', reward:'aUEC', anySys:'Tous systèmes', seats:'places',
        crewT:'Joueurs dispo', crewN0:'Personne de dispo pour l\'instant', crewN1:'joueur prêt à embarquer', crewNN:'joueurs prêts à embarquer', crewCta:'Me mettre dispo',
        crewTx:'Coche « Ma dispo » (crewman, coursier ou les deux) : tu apparais ici, dans l\'overlay en jeu et dans le salon Discord.',
        cat:{ event:'Event', bounty:'Prime', crew:'Équipage', taxi:'Taxi', escort:'Escorte', cargo:'Ravitaillement', mining:'Minage', salvage:'Salvage', other:'Autre' }, pirate:'Pirate',
        roleN:{ pilot:'Pilote', gunner:'Tourelle', engineer:'Ingénieur', medic:'Médecin', fighter:'Chasseur', fps:'FPS', cargo:'Cargo', mining:'Minage', salvage:'Salvage' },
        rankK:'03', rankT:'Trois carrières, un seul profil', rankS:'Chaque mission, chaque livraison et chaque vente compte. Les rangs et les succès débloquent des cadres animés pour ta bannière.',
        trackC:'Carrière coursier', trackS:'Carrière vendeur', trackJ:'Carrière jobber', unitC:'livraisons', unitS:'ventes', unitJ:'missions',
        freshK:'04', freshT:'Et aussi : le marché', freshS:'Du matériel crafté et des blueprints vendus par des joueurs. Récupère-les en jeu, ou fais-les livrer par un coursier.', freshAll:'Voir le marché',
        faqK:'05', faqT:'Questions fréquentes',
        faq:[
          ['C\'est gratuit ?','Oui. Tu te connectes avec Discord, sans rien payer. Les récompenses et les achats se règlent en aUEC, dans le jeu.'],
          ['Comment marche un job ?','Un joueur publie un contrat (prime, escorte, taxi, event…). Tu l\'acceptes, vous jouez ensemble, puis l\'organisateur valide ta participation : la mission compte pour ta carrière jobber.'],
          ['C\'est quoi « Ma dispo » ?','Un interrupteur pour dire « je suis prêt » : comme crewman (pour rejoindre un équipage), comme coursier (pour livrer), ou les deux. Il dure 1 à 4 h et se coupe tout seul.'],
          ['À quoi sert un coursier ?','Un coursier achète ou récupère un objet et te l\'apporte là où tu es. Le prix, commission comprise, est affiché avant que tu confirmes.'],
          ['Qu\'est-ce que vous voyez de mon compte Discord ?','Seulement ton pseudo et ton avatar. Jamais ton mot de passe ni tes messages.'],
          ['C\'est un site officiel ?','Non. C\'est un projet communautaire, non affilié à Cloud Imperium Games.']
        ],
        endT:'Prêt à embarquer ?', endS:'Connecte-toi en un clic et rejoins le prochain crew.', endBtn:'Se connecter avec Discord'
      }
    },
    en:{
      nav:{ radio:'Radio', arcade:'Arcade', landing:'Home', market:'Market', orders:'Bridge', company:'My company', courier:'Courier', jobs:'Jobs', trade:'Trade', refinery:'Refinery', create:'Create', seller:'My shop', admin:'Manage', faq:'FAQ', ingame:'Overlay', rank:'Leaderboard', more:'More' },
      co:{ k:'My company', shop:'Shop', courier:'Deliveries', profile:'Profile', lead:'Your shop, your deliveries and your pilot file, in one place.' },
      extra:{ profile:'My profile', pilot:'Pilot profile', shops:'Shops' },
      dash:{ cur:['Orders in progress','Live tracking of your deliveries.'], again:['Order again','Your latest deliveries, one click away.'],
             fresh:['Fresh on the market','The latest listings posted by players.'], hist:['History','All your delivered or cancelled orders.'],
             all:'Whole market', full:'Full history', show:'Show', hide:'Hide',
             none:['No order in progress','The next cargo is waiting for you.'] },
      navSec:'Navigation', online:'online', local:'local time', off:'Off duty', radio:'Radio', arcade:'Arcade', radioOn:'On air', arcadeS:'3 games', arcadeM:'Chess', login:'Sign in',
      hello:['Good night','Good morning','Good afternoon','Good evening'], term:'Client terminal · online',
      newOrder:'New order', wanted:'Find an item',
      none:'No order in progress. The market is waiting.', one:'<b>1 order</b> in progress', many:'<b>{n} orders</b> in progress',
      transit:' · {n} on the way to you',
      L:{
        kicker:'Star Citizen community · Stanton · Pyro · Nyx',
        h1a:'Find your crew.', h1b:'Build a career.',
        lead:'Player-run jobs (bounties, escorts, taxi, events), crews that form live and couriers delivering across the \'verse. Every successful mission ranks you up.',
        explore:'See the jobs', live:'See what\'s happening', login:'Join with Discord',
        fine:'Free · Discord sign-in · rewards in aUEC, settled in game',
        st:['open jobs','players available now','systems covered'],
        mapCap:'Couriers United network',
        waysK:'01', waysT:'Four ways to play together', waysS:'A trade, a crew, a career: pick your role, or stack them.',
        roles:[
          { k:'jobs', t:'Jobs', h:'Post or take a contract', s:['Bounties, escorts, taxi, mining, salvage, events','Accept, play: the host approves your mission','Reward in aUEC, settled in game'], c:'Open the board' },
          { k:'crew', t:'Crew', h:'Build your crew right now', s:['“My availability”: crewman, courier or both','You show up on the site, the overlay and Discord','It turns itself off at the end'], c:'See who\'s available' },
          { k:'deliver', t:'Deliveries', h:'Become a courier', s:['Accept orders near you','Buy and haul the cargo','Earn your commission and rank up'], c:'Become a courier' },
          { k:'career', t:'Careers', h:'Progress and unlock', s:['Jobber, courier and seller ranks','Achievements checked by the site, never self-reported','Animated frames for your banner'], c:'See the careers' }
        ],
        liveK:'02', liveT:'Right now in the \'verse', liveS:'Open contracts and players ready to board, live.',
        jobsT:'Latest open jobs', jobsAll:'Whole board', jobsNone:'No open job right now. Be the first to post one.', reward:'aUEC', anySys:'Any system', seats:'seats',
        crewT:'Players available', crewN0:'Nobody available right now', crewN1:'player ready to board', crewNN:'players ready to board', crewCta:'Set me available',
        crewTx:'Hit “My availability” (crewman, courier or both): you show up here, in the in-game overlay and in the Discord channel.',
        cat:{ event:'Event', bounty:'Bounty', crew:'Crew', taxi:'Taxi', escort:'Escort', cargo:'Supply', mining:'Mining', salvage:'Salvage', other:'Other' }, pirate:'Pirate',
        roleN:{ pilot:'Pilot', gunner:'Gunner', engineer:'Engineer', medic:'Medic', fighter:'Fighter', fps:'FPS', cargo:'Cargo', mining:'Mining', salvage:'Salvage' },
        rankK:'03', rankT:'Three careers, one profile', rankS:'Every mission, delivery and sale counts. Ranks and achievements unlock animated frames for your banner.',
        trackC:'Courier career', trackS:'Seller career', trackJ:'Jobber career', unitC:'deliveries', unitS:'sales', unitJ:'missions',
        freshK:'04', freshT:'Also: the market', freshS:'Crafted gear and blueprints sold by players. Pick them up in game, or have a courier deliver them.', freshAll:'Open the market',
        faqK:'05', faqT:'FAQ',
        faq:[
          ['Is it free?','Yes. You sign in with Discord and pay nothing. Rewards and purchases are settled in aUEC, in game.'],
          ['How does a job work?','A player posts a contract (bounty, escort, taxi, event…). You accept it, you play together, then the host approves your participation: the mission counts for your jobber career.'],
          ['What is “My availability”?','A switch that says “I\'m ready”: as a crewman (to join a crew), as a courier (to deliver), or both. It lasts 1 to 4 h and turns itself off.'],
          ['What is a courier for?','A courier buys or picks up an item and brings it wherever you are. The price, commission included, is shown before you confirm.'],
          ['What do you see from my Discord account?','Only your username and avatar. Never your password or your messages.'],
          ['Is this an official site?','No. It\'s a community project, not affiliated with Cloud Imperium Games.']
        ],
        endT:'Ready to board?', endS:'Sign in with one click and join the next crew.', endBtn:'Sign in with Discord'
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
    jobs:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    rank:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3"/><path d="M12 13v3M9 20h6M10 16h4v4h-4z"/>',
    trade:'<path d="M4 7h13l-3-3"/><path d="M20 17H7l3 3"/>',
    ingame:'<rect x="2.5" y="4" width="19" height="13"/><path d="M8 21h8M12 17v4"/><path d="M5.5 7h5v4h-5z"/><path d="M14 8h4.5M14 11h3"/>',
    faq:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.4a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1.1.8-1.1 1.6V14"/><path d="M12 17.4v.2"/>',
    more:'<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
    market:'<path d="M4 9.5 5.2 4h13.6L20 9.5"/><path d="M4 9.5h16"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
    company:'<path d="M3 20h18"/><path d="M5 20V9l7-5 7 5v11"/><path d="M9 20v-6h6v6"/><path d="M9 10h.01M15 10h.01"/>',
    orders:'<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="m3.5 7.5 8.5 4.5 8.5-4.5"/><path d="M12 12v9"/>',
    courier:'<path d="M12 3 19 20l-7-3.8L5 20z"/>',
    seller:'<path d="M3.5 12.2V3.5h8.7l8.3 8.3-8.7 8.7z"/><path d="M8 8h.01"/>',
    admin:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><path d="M13 4v4M7 10v4M15 16v4"/>',
    buy:'<path d="M4 6h2l2 10h10l2-7H7"/><circle cx="9.5" cy="19.5" r="1"/><circle cx="17" cy="19.5" r="1"/>',
    sell:'<path d="M3.5 12.2V3.5h8.7l8.3 8.3-8.7 8.7z"/><path d="M8 8h.01"/>',
    deliver:'<path d="M12 3 19 20l-7-3.8L5 20z"/>',
    crew:'<circle cx="8" cy="8.5" r="2.8"/><circle cx="16.5" cy="9.5" r="2.3"/><path d="M3 19c.6-3.3 2.6-5 5-5s4.4 1.7 5 5"/><path d="M14 14.6c.8-.4 1.6-.6 2.5-.6 2 0 3.7 1.4 4.2 4.5"/>',
    career:'<path d="M4 20h4v-5H4zM10 20h4v-9h-4zM16 20h4V5h-4z"/><path d="M4 9 9 5l3 2 5-4"/>',
    profile:'<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/>',
    radio:'<rect x="3.5" y="8" width="17" height="11.5"/><path d="M7 8 16 3.5"/><circle cx="15.5" cy="13.75" r="2.6"/><path d="M7 12h3M7 15.5h3"/>',
    refinery:'<path d="M5 21V10l4 3V9l4 3V7l6 4v10z"/><path d="M15 4c0-1.2 1-2 2-2M19 5c0-1 .6-1.6 1.4-1.8"/><path d="M8 17h2M13 17h2"/>',
    arcade:'<path d="M7 9h10a4 4 0 0 1 4 4v1.5a3 3 0 0 1-5.4 1.8L14.5 15h-5l-1.1 1.3A3 3 0 0 1 3 14.5V13a4 4 0 0 1 4-4z"/><path d="M8 11.5v3M6.5 13h3"/><path d="M15.5 12.5h.01M17.5 14h.01"/>'
  };
  var ITEMS = ['landing','orders','market','jobs','trade','refinery','company','rank','admin','faq','ingame','more'];
  var MOBILE_MORE = ['trade','refinery','rank','admin','faq','ingame'];
  var coSub = null;   // sous-onglet de « Mon entreprise » : shop | courier | profile
  function svg(k){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[k] + '</svg>'; }

  /* ------------------------------------------------------------------ état */
  // La page d'accueil s'affiche pour un visiteur qui arrive sur la racine du site, sans lien profond.
  var CUSTOM = {};
  var extraDots = {};   // pages ajoutées par des modules (faq, jobs...) : key -> { el(), onShow() }
  var landingOn = (function(){
    try{
      if(sessionStorage.getItem('cu_pending_shop')) return false;
      var q = location.search;
      if(/[?&](tab|item|shop|listing|bp|job)=/.test(q)) return false;
      return location.pathname === '/' || location.pathname === '';
    }catch(e){ return true; }
  })();
  var custom = landingOn ? 'landing' : null;   // page « maison » affichée (landing, faq, jobs) ou null

  /* ------------------------------------------------------------------ navigation */
  function build(){
    var app = $('app'); if(!app || $('cuNav')) return;
    var nav = d.createElement('nav');
    nav.id = 'cuNav'; nav.className = 'cu-nav'; nav.setAttribute('aria-label', 'Navigation');
    var html =
      '<button type="button" class="cu-rail-brand" data-k="home" aria-label="Couriers United">' +
        '<span class="cu-logo"><img src="/cu-logo.webp" alt="" width="148" height="88"><i class="cu-logo-sh" aria-hidden="true"></i></span>' +
        '<span class="cu-wm"><b>COURIERS</b><small>UNITED</small></span>' +
      '</button>' +
      '<div class="cu-rail-sec" data-t="navSec"></div>';
    ITEMS.forEach(function(k){
      html += '<button type="button" class="cu-nav-btn" data-k="' + k + '">' +
        '<span class="cu-ic">' + svg(k) + '</span><span class="cu-nav-l"></span><i class="cu-lock" aria-hidden="true"></i><i class="cu-dot"></i></button>';
    });
    // « Hors service » : radio et arcade, en bas de la barre, sous leur propre titre de section — mêmes boutons que la navigation (.cu-nav-btn)
    html += '<div class="cu-nav-sp"></div>' +
      '<div class="cu-rail-sec cu-off-sec" data-t="off"></div>' +
      '<button type="button" class="cu-nav-btn cu-off-b" data-k="radio" data-mp-panel><span class="cu-ic">' + svg('radio') + '</span><span class="cu-nav-l"></span><span class="cu-off-eq" aria-hidden="true"><i></i><i></i><i></i></span></button>' +
      '<button type="button" class="cu-nav-btn cu-off-b" data-k="arcade"><span class="cu-ic">' + svg('arcade') + '</span><span class="cu-nav-l"></span><small class="cu-off-s" data-t="arcadeS"></small></button>' +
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
    // la radio joue : petit égaliseur sur le bouton (sans animation en boucle : il suit simplement l'état)
    window.addEventListener('cu-music', function(e){
      var b = nav.querySelector('.cu-off-b[data-k="radio"]'); if(!b) return;
      var on = !!(e.detail && e.detail.on); b.classList.toggle('is-on', on);
      var x = T(); b.setAttribute('aria-label', x.radio + (on ? ' · ' + x.radioOn : ''));
    });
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
    if(k === 'more'){ toggleMore(); return; }
    closeMore();
    if(k === 'radio'){ if(window.CUMusic) window.CUMusic.panel(undefined, { lang:lang }); return; }
    if(k === 'arcade' && !CUSTOM.arcade) return;
    if(k === 'home'){ k = isGuest() ? 'landing' : 'orders'; }
    if(k === 'company' && !isGuest()){ goCo('shop'); return; }
    // Jobs : réservé aux joueurs connectés avec Discord
    if(k === 'jobs' && isGuest()){ try{ needLogin('generic'); }catch(e){} sync(); return; }
    if(k === 'landing' || CUSTOM[k]){ showCustom(k); return; }
    custom = null; landingOn = false;
    if(isGuest()){
      if(k === 'market'){
        try{ if(clientTab === 'deliveries') clientTab = 'marketplace'; routeApp(); }catch(e){}
        top(); return;
      }
      try{ needLogin(k === 'seller' || k === 'company' ? 'sell' : 'generic'); }catch(e){}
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
    if(custom === 'landing' && isGuest()) return 'landing';
    if(custom && custom !== 'landing') return custom;
    var v; try{ v = currentView; }catch(e){ v = 'client'; }
    if(isGuest()) v = 'client';
    var shopOpen = $('view-seller-shop') && !$('view-seller-shop').hidden;
    if(!isGuest() && coCurrent()) return 'company';
    if(v === 'client'){
      var ct; try{ ct = clientTab; }catch(e){ ct = 'marketplace'; }
      if(shopOpen) return 'market';
      return ct === 'deliveries' ? 'orders' : 'market';
    }
    if(v === 'seller' || v === 'courier') return 'company';
    return v;
  }
  /* ------------------------------------------------------------------ « Mon entreprise » : shop + livraisons + profil */
  function vis(id){ var el = $(id); return !!(el && !el.hidden); }
  function myId(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function coCurrent(){
    if(vis('view-profile')) return 'profile';
    if(['view-seller-shop-edit','view-seller-create-listing','view-seller-create-blueprint','view-seller-create-resource'].some(vis)) return 'shop';
    var sid = null; try{ sid = shopViewingSellerId; }catch(e){}
    if(['view-seller-shop','view-shop-all-listings','view-shop-all-blueprints','view-shop-all-resources'].some(vis) && sid && sid === myId()) return 'shop';
    return null;
  }
  function coTabs(){
    var vs = views(), out = ['shop'];
    if(vs.indexOf('courier') !== -1) out.push('courier');
    out.push('profile');
    return out;
  }
  function goCo(sub){
    if(coTabs().indexOf(sub) === -1) sub = 'shop';
    coSub = sub; custom = null; landingOn = false;
    try{
      if(typeof viewingProfileId !== 'undefined') viewingProfileId = null;
      if(window.CUProfile) window.CUProfile.home();
      else if(views().indexOf('seller') !== -1) setAdminView('seller');
      else openOwnSellerShop();
    }catch(e){ console.error(e); }
    top();
  }
  function coBar(){
    var on = activeKey() === 'company', bar = $('cuCoBar');
    if(!on){ if(bar) bar.hidden = true; return; }
    if(!bar){
      var anchor = $('view-client-dash'); if(!anchor) return;
      bar = d.createElement('header'); bar.id = 'cuCoBar'; bar.className = 'cu-cobar';
      anchor.parentNode.insertBefore(bar, anchor);
      bar.addEventListener('click', function(e){ var b = e.target.closest('button[data-co]'); if(b) goCo(b.getAttribute('data-co')); });
    }
    var t = T().co, cur = coCurrent() || 'shop'; coSub = cur;
    var p = null; try{ p = profile; }catch(e){}
    var name = p ? (p.rsi_handle || p.discord_username || '') : '';
    var av = p && p.avatar_url ? '<img loading="lazy" decoding="async" src="' + esc(p.avatar_url) + '" alt="">' : '<span>' + esc((name || '?').charAt(0).toUpperCase()) + '</span>';
    var dotFor = { shop: dotOn('dotNavSeller'), courier: dotOn('dotTabPending'), profile:false };
    var html = '<div class="cu-cobar-id"><span class="cu-cobar-av">' + av + '</span><div class="cu-cobar-tt"><div class="cu-kicker"><i></i>' + esc(t.k) + '</div>' +
      '<h1>' + esc(name || t.k) + '</h1><p>' + esc(t.lead) + '</p></div></div>' +
      '<nav class="cu-cotabs" aria-label="' + esc(t.k) + '">' + coTabs().map(function(k){
        return '<button type="button" class="cu-cotab' + (k === cur ? ' on' : '') + (dotFor[k] ? ' has-dot' : '') + '" data-co="' + k + '"' + (k === cur ? ' aria-current="page"' : '') + '>' +
          '<span class="cu-ic">' + svg(k === 'shop' ? 'seller' : k === 'courier' ? 'courier' : 'profile') + '</span>' + esc(t[k]) + '<i class="cu-dot"></i></button>';
      }).join('') + '</nav>';
    if(bar.__h !== html){ bar.innerHTML = html; bar.__h = html; }
    bar.hidden = false;
    d.body.classList.toggle('cu-co-courier', cur === 'courier');
    d.body.classList.toggle('cu-co-profile', cur === 'profile');
  }

  function sync(){
    var nav = $('cuNav'); if(!nav) return;
    var guest = isGuest(), vs = views(), on = activeKey();
    nav.querySelectorAll('.cu-nav-btn:not(.cu-off-b)').forEach(function(b){
      var k = b.getAttribute('data-k');
      var show = k === 'landing' ? guest : (k === 'more' || k === 'jobs' || k === 'trade' || k === 'faq' || k === 'ingame' || k === 'rank' || k === 'market' || k === 'orders' || k === 'company' || (k === 'refinery' && !!CUSTOM.refinery) || (!guest && vs.indexOf(k) !== -1));
      b.classList.toggle('cu-m-more', MOBILE_MORE.indexOf(k) !== -1);
      b.hidden = !show;
      b.classList.toggle('locked', guest && (k === 'orders' || k === 'company' || k === 'jobs'));
      var isOn = k === on || (k === 'more' && (MOBILE_MORE.indexOf(on) !== -1 || on === 'arcade'));
      b.classList.toggle('on', isOn);
      if(isOn) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    nav.querySelectorAll('.cu-off-b').forEach(function(b){
      var k = b.getAttribute('data-k');
      if(k === 'arcade'){ b.hidden = !CUSTOM.arcade;   // les échecs se jouent aussi sur tablette
        b.classList.toggle('on', on === 'arcade'); if(on === 'arcade') b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
    });
    var lg = nav.querySelector('.cu-rail-login'); if(lg) lg.hidden = !guest;
    d.body.classList.toggle('cu-sec-orders', on === 'orders');
    d.body.classList.toggle('cu-on-landing', on === 'landing' || !!CUSTOM[on]);
    d.body.classList.toggle('cu-on-custom', !!CUSTOM[on]);
    d.body.classList.toggle('cu-sec-company', on === 'company');
    if(on !== 'company'){ d.body.classList.remove('cu-co-courier', 'cu-co-profile'); }
    dots();
    heroes();
    var ob = $('cuCoBar'); if(ob) ob.hidden = true;   // remplacé par l'en-tête de profil (cu-company.js)
    homeHead();
    dashSections();
    applyLanding();
    applyCustom();
    secTitle();
  }
  // titre de la barre du haut : celui de l'écran s'il existe, sinon le nom de la section
  function secTitle(){
    var st = $('cuSecTitle'); if(!st) return;
    var title = $('pageTitle'), on = activeKey(), t = T();
    var txt = (title && !title.hidden && title.textContent && title.textContent.trim() !== '—') ? title.textContent.trim() : (t.nav[on] || '');
    if(on === 'company' || on === 'orders' || on === 'market' || on === 'trade') txt = t.nav[on];
    else if(vis('view-profile')) txt = t.extra.profile;
    else if(vis('view-public-profile')) txt = t.extra.pilot;
    else if(vis('view-shops-directory')) txt = t.extra.shops;
    if(CUSTOM[on]) txt = t.nav[on] || '';
    var fp = d.querySelector('section.ds-fn-page[data-fn-fr]:not([hidden])');   // parcours (annonce, commande…) : son titre
    if(fp && fp.offsetParent) txt = fp.getAttribute('data-fn-' + lang()) || txt;
    if(isGuest() && on === 'landing') txt = '';
    st.textContent = txt;
    st.hidden = !txt;
  }

  function dotOn(id){ var el = $(id); return !!(el && el.classList.contains('show')); }
  function dots(){
    var map = {
      market: dotOn('dotTabMarketplace') || dotOn('dotTabResources') || dotOn('dotTabBlueprints'),
      orders: dotOn('dotTabDeliveries'), jobs: dotOn('dotTabPending'),
      /* demandes d'achat et offres : elles s'ouvrent dans la messagerie, c'est l'enveloppe qui les signale (plus « Mon entreprise », où il n'y avait rien à lire) */
      admin: dotOn('dotNavAdmin')
    };
    d.querySelectorAll('#cuNav .cu-nav-btn').forEach(function(b){ var k = b.getAttribute('data-k'); b.classList.toggle('has-dot', !!(map[k] || extraDots[k])); });
  }

  /* ------------------------------------------------------------------ scènes HUD animées */
  // Petites scènes SVG (même famille que la carte de l'accueil) pour donner vie aux en-têtes de section.
  // Tout est dessiné avec currentColor / var(--accent) : elles suivent la couleur de thème et celle des shops.
  function hudText(a, b){
    return '<g class="cs-t"><text x="14" y="22">' + a + '</text><text x="466" y="22" text-anchor="end">' + b + '</text></g>';
  }
  function frameDefs(id){
    return '<defs><pattern id="' + id + '" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" class="cs-g"/></pattern></defs>' +
      '<rect width="480" height="200" fill="url(#' + id + ')" class="cs-grid"/>';
  }
  var SCENES = {
    // Commandes : une route de livraison vers « toi », un cargo qui avance
    route:function(){
      var path = 'M44 140 C140 60 220 160 300 100 S420 60 440 84';
      return frameDefs('cgR') + hudText('DELIVERY ROUTE', 'ETA --:--') +
        '<path class="cs-route-bg" d="' + path + '"/><path class="cs-route" d="' + path + '"/>' +
        '<g class="cs-node" transform="translate(44 140)"><circle r="16" class="ring"/><circle r="5" class="dot"/><text y="34">SHOP</text></g>' +
        '<g class="cs-node me" transform="translate(440 84)"><circle r="20" class="ring pulse"/><circle r="6" class="dot"/><text y="40">YOU</text></g>' +
        [0.2,0.4,0.6,0.8].map(function(f, i){ return '<circle class="cs-wp" cx="' + (44 + f * 396) + '" cy="' + (i % 2 ? 98 : 120) + '" r="2"/>'; }).join('') +
        (reduced ? '' : '<g class="cs-ship"><path d="M0 -6 L5 6 L0 3 L-5 6 Z"/><animateMotion dur="7s" repeatCount="indefinite" rotate="auto" path="' + path + '"/></g>') +
        '<g class="cs-bars">' + [0,1,2,3,4,5,6,7,8,9,10,11].map(function(i){ return '<rect x="' + (14 + i * 9) + '" y="176" width="5" height="10" style="--i:' + i + '"/>'; }).join('') + '</g>';
    },
    // Coursier : radar de contrats avec balayage et échos
    radar:function(){
      var cx = 330, cy = 104;
      var blips = [[290,70],[372,132],[352,60],[268,140],[400,98]];
      return frameDefs('cgD') + hudText('CONTRACT SCAN', 'RANGE 3 SYS') +
        '<g class="cs-radar"><circle cx="' + cx + '" cy="' + cy + '" r="84"/><circle cx="' + cx + '" cy="' + cy + '" r="56" class="d"/><circle cx="' + cx + '" cy="' + cy + '" r="28"/>' +
        '<path d="M' + (cx - 96) + ' ' + cy + 'H' + (cx + 96) + 'M' + cx + ' ' + (cy - 96) + 'V' + (cy + 96) + '"/></g>' +
        (reduced ? '' : '<g class="cs-sweep" style="transform-origin:' + cx + 'px ' + cy + 'px"><path d="M' + cx + ' ' + cy + ' L' + cx + ' ' + (cy - 84) + ' A84 84 0 0 1 ' + (cx + 72.7) + ' ' + (cy - 42) + ' Z"/></g>') +
        blips.map(function(b, i){ return '<circle class="cs-blip" cx="' + b[0] + '" cy="' + b[1] + '" r="3" style="--i:' + i + '"/>'; }).join('') +
        '<g class="cs-list">' + ['STANTON','PYRO','NYX'].map(function(n, i){ return '<text x="24" y="' + (70 + i * 30) + '">' + n + '</text><rect x="104" y="' + (62 + i * 30) + '" width="' + [70,46,58][i] + '" height="8" style="--i:' + i + '"/>'; }).join('') + '</g>';
    },
    // Marché : voies commerciales entre les trois systèmes, cargos dans les deux sens, activité
    lanes:function(){
      var y = 96, xs = [70, 240, 410], names = ['STANTON','PYRO','NYX'], cols = ['var(--sys-stanton)','var(--sys-pyro)','var(--sys-nyx)'];
      var lane = 'M70 ' + y + ' L410 ' + y;
      var html = frameDefs('cgL') + hudText('TRADE LANES', 'LIVE') +
        '<path class="cs-lane" d="' + lane + '"/><path class="cs-lane b" d="M70 ' + (y + 8) + ' L410 ' + (y + 8) + '"/>';
      xs.forEach(function(x, i){
        html += '<g class="cs-sys" style="--s:' + cols[i] + '" transform="translate(' + x + ' ' + (y + 4) + ')"><circle r="26" class="o"/><circle r="15" class="o d"/><circle r="6" class="st"/><text y="48">' + names[i] + '</text></g>';
      });
      if(!reduced){
        [[0,'6s'],[ -2,'8s'],[-4,'7s']].forEach(function(c){ html += '<rect class="cs-cargo" width="7" height="3" y="' + (y - 1.5) + '"><animate attributeName="x" from="70" to="410" dur="' + c[1] + '" begin="' + c[0] + 's" repeatCount="indefinite"/></rect>'; });
        [[-1,'9s'],[-5,'6.5s']].forEach(function(c){ html += '<rect class="cs-cargo b" width="7" height="3" y="' + (y + 6.5) + '"><animate attributeName="x" from="410" to="70" dur="' + c[1] + '" begin="' + c[0] + 's" repeatCount="indefinite"/></rect>'; });
      }
      html += '<g class="cs-bars">' + Array.apply(null, Array(30)).map(function(_, i){ return '<rect x="' + (14 + i * 15.2) + '" y="170" width="9" height="16" style="--i:' + i + '"/>'; }).join('') + '</g>';
      return html;
    },
    // Profils / annuaire : planète, anneaux en rotation, station en orbite
    orbit:function(){
      var cx = 330, cy = 104;
      return frameDefs('cgO') + hudText('NAV // ORBIT', 'STATION LOCK') +
        '<defs><radialGradient id="cgP" cx="35%" cy="35%"><stop offset="0%" stop-color="currentColor" stop-opacity=".55"/><stop offset="100%" stop-color="currentColor" stop-opacity=".05"/></radialGradient></defs>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="34" fill="url(#cgP)" class="cs-planet"/>' +
        '<g class="cs-orb" style="transform-origin:' + cx + 'px ' + cy + 'px"><ellipse cx="' + cx + '" cy="' + cy + '" rx="92" ry="30"/><circle cx="' + (cx + 92) + '" cy="' + cy + '" r="4" class="sat"/></g>' +
        '<g class="cs-orb r" style="transform-origin:' + cx + 'px ' + cy + 'px"><ellipse cx="' + cx + '" cy="' + cy + '" rx="62" ry="62" class="d"/><circle cx="' + cx + '" cy="' + (cy - 62) + '" r="3" class="sat"/></g>' +
        '<g class="cs-list">' + ['ID','RANK','SHIP'].map(function(n, i){ return '<text x="24" y="' + (70 + i * 30) + '">' + n + '</text><rect x="74" y="' + (62 + i * 30) + '" width="' + [96,60,80][i] + '" height="8" style="--i:' + i + '"/>'; }).join('') + '</g>';
    },
    // Gestion : moniteur système (courbe + barres)
    monitor:function(){
      var pts = []; for(var i = 0; i <= 40; i++){ pts.push((14 + i * 11.3).toFixed(1) + ',' + (100 + Math.sin(i * .7) * 22 + Math.sin(i * 1.9) * 9).toFixed(1)); }
      return frameDefs('cgM') + hudText('SYS MONITOR', 'NOMINAL') +
        '<path class="cs-axis" d="M14 100H466"/>' +
        '<polyline class="cs-wave" points="' + pts.join(' ') + '"/>' +
        '<g class="cs-bars">' + Array.apply(null, Array(30)).map(function(_, i){ return '<rect x="' + (14 + i * 15.2) + '" y="166" width="9" height="20" style="--i:' + i + '"/>'; }).join('') + '</g>';
    }
  };
  function sceneHtml(kind, label){
    return '<figure class="cu-scene" aria-hidden="true"><svg viewBox="0 0 480 200" preserveAspectRatio="xMidYMid slice">' + SCENES[kind]() + '</svg>' +
      (label ? '<figcaption>' + esc(label) + '</figcaption>' : '') + '</figure>';
  }

  /* ------------------------------------------------------------------ en-têtes de section */
  var HERO = {
    fr:{
      market:{ k:'Marché · Stanton · Pyro · Nyx', a:'Le marché', b:'des joueurs', l:'Objets, blueprints et objets recherchés, publiés par des joueurs. Ouvre une carte pour voir le détail et contacter le vendeur.', p:'Vendre un objet', s:'Poster un objet recherché', sc:'lanes', cap:'Voies commerciales' },
      courier:{ k:'Carrière coursier', a:'Contrats', b:'de livraison', l:'Prends une commande, achète la marchandise, livre-la au client : la commission est pour toi.', p:'', s:'Mes livraisons', sc:'radar', cap:'Scan des contrats' },
      admin:{ k:'Accès administrateur', a:'Console', b:'de gestion', l:'Activité du site, demandes à traiter et réglages des membres.', p:'', s:'', sc:'monitor', cap:'Moniteur système' },
      profile:{ k:'Dossier pilote', a:'Mon', b:'profil', l:'Ton identité en jeu, ton vaisseau et ta progression, visibles par les autres joueurs.', p:'', s:'', sc:'orbit', cap:'Verrouillage station' },
      dir:{ k:'Annuaire', a:'Tous', b:'les shops', l:'Cherche, trie et trouve ton prochain vendeur.', p:'', s:'', sc:'orbit', cap:'Réseau des shops' },
      orders:{ cap:'Route de livraison' }
    },
    en:{
      market:{ k:'Market · Stanton · Pyro · Nyx', a:'The players\'', b:'market', l:'Items, blueprints and wanted items, posted by players. Open a card to see the details and contact the seller.', p:'Sell an item', s:'Post a wanted item', sc:'lanes', cap:'Trade lanes' },
      courier:{ k:'Courier career', a:'Delivery', b:'contracts', l:'Take an order, buy the cargo, deliver it to the client: the commission is yours.', p:'', s:'My deliveries', sc:'radar', cap:'Contract scan' },
      admin:{ k:'Administrator access', a:'Management', b:'console', l:'Site activity, pending requests and member settings.', p:'', s:'', sc:'monitor', cap:'System monitor' },
      profile:{ k:'Pilot file', a:'My', b:'profile', l:'Your in-game identity, your ship and your progress, visible to other players.', p:'', s:'', sc:'orbit', cap:'Station lock' },
      dir:{ k:'Directory', a:'All', b:'shops', l:'Search, sort and find your next seller.', p:'', s:'', sc:'orbit', cap:'Shop network' },
      orders:{ cap:'Delivery route' }
    }
  };
  function heroHtml(o, extraKicker){
    return '<div class="cu-hero-copy"><div class="cu-kicker"><i></i>' + esc(o.k) + (extraKicker || '') + '</div>' +
      '<h1 class="cu-hero-t">' + esc(o.a) + ' <span>' + esc(o.b) + '</span></h1>' +
      '<p class="cu-hero-l">' + esc(o.l) + '</p>' +
      ((o.p || o.s) ? '<div class="cu-hero-a">' + (o.p ? '<button type="button" class="btn-primary" data-h="p">' + esc(o.p) + '</button>' : '') +
        (o.s ? '<button type="button" class="btn-secondary" data-h="s">' + esc(o.s) + '</button>' : '') + '</div>' : '') +
      '</div>' + sceneHtml(o.sc, o.cap);
  }
  function placeHero(key, parent, before, onAction){
    if(!parent) return null;
    var id = 'cuHero-' + key, h = $(id);
    if(!h){
      h = d.createElement('header'); h.id = id; h.className = 'cu-hero';
      parent.insertBefore(h, before || parent.firstChild);
      h.addEventListener('click', function(e){
        var b = e.target.closest('button[data-h]'); if(!b) return;
        try{ onAction(b.getAttribute('data-h')); }catch(err){ console.error(err); }
      });
    }
    var html = heroHtml(HERO[lang()][key]);
    if(h.__lang !== lang()){ h.innerHTML = html; h.__lang = lang(); }
    return h;
  }
  function heroes(){
    var dash = $('view-client-dash');
    if(dash) placeHero('market', dash, dash.querySelector('.tabs-client'), function(a){
      if(isGuest()){ try{ needLogin(a === 'p' ? 'sell' : 'generic'); }catch(e){} return; }
      openSellerCreateOption(a === 'p' ? 'listing' : 'resource');
    });
    var cd = $('courierDash');
    if(cd) placeHero('courier', cd, cd.firstChild, function(){ try{ switchCourierTab('mine'); }catch(e){} });
    var ad = $('view-admin-dash');
    if(ad) placeHero('admin', ad, ad.querySelector('.ax'), function(){});
    var pv = $('view-profile'); var pcol = pv && pv.querySelector('.mk-col');
    if(pcol) placeHero('profile', pcol, pcol.firstChild, function(){});
    var dv = $('view-shops-directory'); var dcol = dv && dv.querySelector('.mk-col');
    if(dcol) placeHero('dir', dcol, dcol.firstChild, function(){});
  }


  /* ------------------------------------------------------------------ dashboard : sections numérotées (comme l'accueil) */
  var DSEC = [
    { id:'clientCurrentOrders', k:'cur' },
    { id:'clientHomeFreshWrap', k:'fresh', act:'all' },
    { id:'clientHistoryWrap', k:'hist', act:'toggle' }
  ];
  function dashSections(){
    var box = $('clientTabDeliveries'); if(!box) return;
    var t = T().dash;
    DSEC.forEach(function(c){
      var el = $(c.id); if(!el) return;
      var sec = $('cuD-' + c.k);
      if(!sec){
        sec = d.createElement('section'); sec.id = 'cuD-' + c.k; sec.className = 'cu-dsec cu-dsec-' + c.k;
        el.parentNode.insertBefore(sec, el);
        sec.innerHTML = '<header class="cu-sec-h"><span class="cu-sec-k"></span><div class="cu-sec-tt"><h2></h2><p></p></div>' +
          (c.act ? '<button type="button" class="mk-link cu-dsec-act"></button>' : '') + '</header>';
        sec.appendChild(el);
        var b = sec.querySelector('.cu-dsec-act');
        if(b) b.addEventListener('click', function(){
          try{
            if(c.act === 'all') go('market');
            else if(c.act === 'full'){ openFullHistory(); }
            else { toggleHistory(); }
          }catch(e){ console.error(e); }
          dashLabels();
        });
      }
    });
    // Encadré « Besoin de quelque chose ? » : seulement pour les joueurs avec moins de 2 commandes.
    var all = []; try{ all = clientOrdersCache || []; }catch(e){}
    var active = all.filter(function(o){ return ['delivered','cancelled'].indexOf(o.status) === -1; }).length;
    var xp = all.length >= 2;
    d.body.classList.toggle('cu-xp', xp);
    var cur = $('cuD-cur');
    if(cur){
      var empty = $('cuNoOrders');
      if(!empty){
        empty = d.createElement('div'); empty.id = 'cuNoOrders'; empty.className = 'cu-empty';
        cur.appendChild(empty);
        empty.addEventListener('click', function(e){ if(e.target.closest('button')){ try{ openCreateOrder(); }catch(err){} } });
      }
      var et = T().dash;
      var eh = '<span class="cu-empty-ic"></span><div><b>' + esc(et.none[0]) + '</b><p>' + esc(et.none[1]) + '</p></div><button type="button" class="btn-secondary">+ ' + esc(T().newOrder) + '</button>';
      if(empty.__h !== eh){ empty.innerHTML = eh; empty.__h = eh; }
      empty.hidden = !(xp && !active);
    }
    // ordre de lecture = ordre du DOM (la numérotation automatique en dépend)
    var order = ['cuD-cur','cuD-events','cuD-jobs','cuD-fresh','cuD-hist'].map($).filter(Boolean);
    for(var i = 1; i < order.length; i++){
      if(order[i - 1].nextElementSibling !== order[i]) order[i - 1].parentNode.insertBefore(order[i], order[i - 1].nextSibling);
    }
    dashLabels();
  }
  function dashLabels(){
    var t = T().dash;
    DSEC.forEach(function(c){
      var sec = $('cuD-' + c.k); if(!sec) return;
      var h = sec.querySelector('h2'), p = sec.querySelector('.cu-sec-tt p'), b = sec.querySelector('.cu-dsec-act');
      if(h.textContent !== t[c.k][0]) h.textContent = t[c.k][0];
      if(p.textContent !== t[c.k][1]) p.textContent = t[c.k][1];
      if(b){
        var txt = c.act === 'all' ? t.all + ' ›' : c.act === 'full' ? t.full + ' ›' : (($('clientHistoryList') && !$('clientHistoryList').hidden) ? t.hide : t.show) + ' ›';
        if(b.textContent !== txt) b.textContent = txt;
      }
    });
  }
  /* ------------------------------------------------------------------ dashboard : en-tête */
  function homeHead(){
    var box = $('clientTabDeliveries'); if(!box || isGuest()) return;
    var h = $('cuHomeHead');
    if(!h){ h = d.createElement('header'); h.id = 'cuHomeHead'; h.className = 'cu-hero cu-home-head'; box.insertBefore(h, box.firstChild); }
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
      '<div class="cu-hero-copy"><div class="cu-kicker"><i></i>' + esc(t.term) + '</div>' +
      '<h1 class="cu-hero-t">' + esc(hello) + (name ? ', <span>' + esc(name) + '</span>' : '') + '</h1>' +
      '<p class="cu-hero-l">' + sum + '</p>' +
      '<div class="cu-hero-a"><button type="button" class="btn-primary" data-a="order">+ ' + esc(t.newOrder) + '</button>' +
      '<button type="button" class="btn-secondary" data-a="wanted">' + esc(t.wanted) + '</button></div></div>' +
      sceneHtml('route', HERO[lang()].orders.cap);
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
  function trackHtml(title, unit, ranks, kind){
    var th = [0, 5, 15, 25];
    return '<div class="cu-track c-' + kind + '"><div class="cu-track-h"><span>' + esc(title) + '</span><em>' + esc(unit) + '</em></div><ol>' +
      ranks.map(function(r, i){
        var ic = window.CURanks ? window.CURanks.svg(kind, i + 1) : '';
        var lbl = window.CURanks ? window.CURanks.label(r) : r;
        return '<li style="--i:' + i + '"><i>' + ic + '</i><b>' + esc(lbl) + '</b><span>' + th[i] + (i === 3 ? '+' : '') + '</span></li>';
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
        '<div class="cu-l-cta"><button type="button" class="btn-primary" data-l="login">' + esc(L.login) + '</button>' +
        '<button type="button" class="btn-secondary" data-l="live">' + esc(L.live) + ' ›</button></div>' +
        '<p class="cu-l-fine">' + esc(L.fine) + '</p>' +
        '<dl class="cu-l-stats"><div><dt id="cuStJ">—</dt><dd>' + esc(L.st[0]) + '</dd></div><div><dt id="cuStC" class="ok">—</dt><dd>' + esc(L.st[1]) + '</dd></div><div><dt>3</dt><dd>' + esc(L.st[2]) + '</dd></div></dl>' +
      '</div>' +
      '<figure class="cu-l-map">' + mapSvg() + '<figcaption>' + esc(L.mapCap) + '</figcaption></figure>' +
    '</section>' +
    '<section class="cu-l-sec cu-l-act"><div class="cu-act-slot" data-act="landing"></div></section>' +

    '<section class="cu-l-sec">' + secHead(L.waysK, L.waysT, L.waysS) +
      '<div class="cu-roles cu-roles-4">' + L.roles.map(function(r){
        return '<article class="cu-role" data-r="' + r.k + '"><div class="cu-role-top"><span class="cu-role-ic">' + svg(r.k) + '</span><span class="cu-role-t">' + esc(r.t) + '</span></div>' +
          '<h3>' + esc(r.h) + '</h3><ol>' + r.s.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
          '<button type="button" class="btn-secondary" data-l="' + r.k + '">' + esc(r.c) + ' ›</button></article>';
      }).join('') + '</div></section>' +

    '<section class="cu-l-sec" id="cuLLive">' + secHead(L.liveK, L.liveT, L.liveS) +
      '<div class="cu-l-live">' +
        '<div class="cu-l-jobs"><div class="cu-l-ph"><span><i class="cu-l-led"></i>' + esc(L.jobsT) + '</span><button type="button" class="mk-link" data-l="jobs">' + esc(L.jobsAll) + ' ›</button></div>' +
          '<div id="cuLJobs" class="cu-l-jlist"><div class="cu-l-jload"></div><div class="cu-l-jload"></div><div class="cu-l-jload"></div></div></div>' +
        '<div class="cu-l-crew"><div class="cu-l-ph"><span><i class="cu-l-led ok"></i>' + esc(L.crewT) + '</span></div>' +
          '<div class="cu-l-crewn"><b id="cuLCrewN">—</b><span id="cuLCrewL">' + esc(L.crewNN) + '</span></div>' +
          '<div id="cuLCrewR" class="cu-l-crewr"></div>' +
          '<p>' + esc(L.crewTx) + '</p>' +
          '<button type="button" class="btn-primary" data-l="login">' + esc(L.crewCta) + '</button></div>' +
      '</div></section>' +

    '<section class="cu-l-sec" id="cuLCareers">' + secHead(L.rankK, L.rankT, L.rankS) +
      '<div class="cu-tracks cu-tracks-3">' + trackHtml(L.trackJ, L.unitJ, ['freelancer','mercenary','veteran','legend'], 'jobber') + trackHtml(L.trackC, L.unitC, ['rookie','junior','senior','master'], 'courier') + trackHtml(L.trackS, L.unitS, ['novice','trader','merchant','tycoon'], 'seller') + '</div></section>' +

    '<section class="cu-l-sec cu-l-minor">' + secHead(L.freshK, L.freshT, L.freshS, '<button type="button" class="mk-link" data-l="market">' + esc(L.freshAll) + ' ›</button>') +
      '<div class="marketplace-grid cu-l-fresh" id="cuLFresh"></div></section>' +

    '<section class="cu-l-sec cu-l-faq">' + secHead(L.faqK, L.faqT, '') +
      '<div class="cu-faq">' + L.faq.map(function(q){ return '<details><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>'; }).join('') + '</div></section>' +

    '<section class="cu-l-end"><div><h2>' + esc(L.endT) + '</h2><p>' + esc(L.endS) + '</p></div>' +
      '<div class="cu-l-cta"><button type="button" class="btn-primary" data-l="login">' + esc(L.endBtn) + '</button>' +
      '<button type="button" class="btn-secondary" data-l="jobs">' + esc(L.explore) + '</button></div></section>';
  }
  function landingJobHtml(j){
    var L = T().L, code = { event:'EVT', bounty:'TGT', crew:'CRW', taxi:'NAV', escort:'ESC', cargo:'SUP', mining:'ORE', salvage:'SLV', other:'GEN' }[j.category] || 'GEN';
    var rw = j.reward ? (function(){ try{ return fmtNum(j.reward); }catch(e){ return String(j.reward); } })() + ' ' + L.reward : '';
    var seats = j.slots ? (Math.max(0, j.slots - (j.taken || 0))) + '/' + j.slots + ' ' + L.seats : '';
    return '<button type="button" class="cu-l-job' + (j.is_pirate ? ' is-pirate' : '') + '" data-l="job" data-id="' + esc(j.id) + '">' +
      '<span class="cu-l-jc">' + code + '</span>' +
      '<span class="cu-l-jt"><b>' + esc(j.title || '—') + '</b><small>' + esc((L.cat[j.category] || j.category || '') + (j.is_pirate ? ' · ' + L.pirate : '') + ' · ' + (j.system && j.system !== 'Any' ? j.system : L.anySys) + (seats ? ' · ' + seats : '')) + '</small></span>' +
      (rw ? '<span class="cu-l-jr">' + esc(rw) + '</span>' : '') + '</button>';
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
        else if((a === 'jobs' || a === 'job' || a === 'crew') && isGuest()){ try{ needLogin('generic'); }catch(err){} }
        else if(a === 'jobs' || a === 'job'){ go('jobs'); var id = b.getAttribute('data-id'); if(id) setTimeout(function(){ try{ window.CUJobs.open(id); }catch(err){} }, 350); }
        else if(a === 'crew'){ go('jobs'); setTimeout(function(){ try{ if(window.CUJobs && window.CUJobs.setTab) window.CUJobs.setTab('board'); var el = $('cuCrew'); if(el) el.scrollIntoView({ block:'center', behavior:'smooth' }); }catch(err){} }, 350); }
        else if(a === 'live'){ var lv = $('cuLLive'); if(lv) lv.scrollIntoView({ block:'start', behavior:'smooth' }); }
        else if(a === 'career'){ var c = $('cuLCareers'); if(c) c.scrollIntoView({ block:'start', behavior:'smooth' }); }
        else if(a === 'sell'){ try{ needLogin('sell'); }catch(err){} }
        else if(a === 'deliver' || a === 'login'){ try{ loginDiscord(); }catch(err){} }
      });
    }
    if(landingLang !== lang()){ el.innerHTML = landingHtml(); landingLang = lang(); landingData = false; }
    if(!landingData){ landingData = true; loadLandingData(); }
    return el;
  }
  async function loadLandingData(){
    var L = T().L, fmtN = function(n){ try{ return fmtNum(n); }catch(e){ return String(n); } };
    if(typeof sb === 'undefined') return;
    // 1. jobs ouverts + joueurs dispo (les deux tables sont lisibles sans compte)
    try{
      var now = new Date().toISOString();
      var r = await Promise.all([
        sb.from('jobs').select('id', { count:'exact', head:true }).eq('status', 'open'),
        sb.from('jobs').select('id,category,title,reward,system,is_pirate,slots,taken,status').eq('status', 'open').order('created_at', { ascending:false }).limit(5),
        sb.from('crew_lfg').select('*').gt('expires_at', now).limit(200)
      ]);
      if(r[0] && typeof r[0].count === 'number' && $('cuStJ')) $('cuStJ').textContent = fmtN(r[0].count);
      var jobs = (r[1] && r[1].data) || [], jb = $('cuLJobs');
      if(jb) jb.innerHTML = jobs.length ? jobs.map(landingJobHtml).join('') : '<div class="cu-l-jnone">' + esc(L.jobsNone) + '</div>';
      var crew = (r[2] && !r[2].error && r[2].data) || [], n = crew.length;
      if($('cuStC')) $('cuStC').textContent = fmtN(n);
      if($('cuLCrewN')) $('cuLCrewN').textContent = n;
      if($('cuLCrewL')) $('cuLCrewL').textContent = n === 0 ? L.crewN0 : n === 1 ? L.crewN1 : L.crewNN;
      var tally = {}; crew.forEach(function(x){ (x.roles || []).forEach(function(k){ tally[k] = (tally[k] || 0) + 1; }); if(x.as_courier) tally.__c = (tally.__c || 0) + 1; });
      var keys = Object.keys(tally).filter(function(k){ return k !== '__c'; }).sort(function(a, b){ return tally[b] - tally[a]; }).slice(0, 6);
      var cr = $('cuLCrewR');
      if(cr) cr.innerHTML = keys.map(function(k){ return '<span>' + esc(L.roleN[k] || k) + ' <em>' + tally[k] + '</em></span>'; }).join('') +
        (tally.__c ? '<span class="c">' + esc(lang() === 'en' ? 'Courier' : 'Coursier') + ' <em>' + tally.__c + '</em></span>' : '');
    }catch(e){ console.warn('landing live', e); }
    // 2. le marché (secondaire)
    try{
      var m = await sb.from('marketplace_listings').select('*').eq('is_deleted', false).order('created_at', { ascending:false }).limit(6);
      var listings = (m && m.data) || [];
      var box = $('cuLFresh'); if(!box) return;
      if(!listings.length){ box.closest('.cu-l-sec').hidden = true; return; }
      var ids = listings.map(function(l){ return l.seller_id; }).filter(function(v, i, a){ return a.indexOf(v) === i; });
      var sh = await sb.from('marketplace_shops').select('id,shop_name,theme_color,location_system').in('id', ids);
      var map = {}; ((sh && sh.data) || []).forEach(function(s){ map[s.id] = s; });
      box.innerHTML = listings.map(function(l){ return mktCardHtml(l, map); }).join('');
    }catch(e){ console.warn('landing', e); }
  }
  function showCustom(k){
    custom = k; landingOn = (k === 'landing');
    try{ hideAllViews(); }catch(e){}
    var dash = $('view-client-dash'); if(dash) dash.hidden = true;
    sync(); top();
    if(CUSTOM[k] && CUSTOM[k].onShow){ try{ CUSTOM[k].onShow(); }catch(e){ console.error(e); } }
  }
  function hideCoreViews(){
    try{ (ALL_VIEWS || []).forEach(function(id){ var v = $(id); if(v) v.hidden = true; }); }catch(e){}
  }
  function applyCustom(){
    var on = activeKey();
    Object.keys(CUSTOM).forEach(function(k){
      var el = CUSTOM[k].el && CUSTOM[k].el();
      if(el) el.hidden = (k !== on);
    });
    if(CUSTOM[on]) hideCoreViews();
  }
  /* menu « Plus » (téléphone) */
  function toggleMore(){
    var m = $('cuMore');
    if(!m){
      m = d.createElement('div'); m.id = 'cuMore'; m.className = 'cu-more'; m.hidden = true;
      d.body.appendChild(m);
      m.addEventListener('click', function(e){
        var b = e.target.closest('button[data-k]');
        if(b){ go(b.getAttribute('data-k')); return; }
        if(e.target === m) closeMore();
      });
    }
    if(!m.hidden){ closeMore(); return; }
    var t = T();
    var html = '<div class="cu-more-sheet">';
    d.querySelectorAll('#cuNav .cu-nav-btn.cu-m-more').forEach(function(b){
      if(b.hidden) return;
      var k = b.getAttribute('data-k');
      html += '<button type="button" class="cu-more-it' + (b.classList.contains('on') ? ' on' : '') + '" data-k="' + k + '"><span class="cu-ic">' + svg(k) + '</span><span>' + esc(t.nav[k]) + '</span></button>';
    });
    var on = window.CUMusic && window.CUMusic.playing();
    html += '<div class="cu-more-sec">' + esc(t.off) + '</div>' +
      '<button type="button" class="cu-more-it" data-k="radio" data-mp-panel><span class="cu-ic">' + svg('radio') + '</span><span>' + esc(t.radio) + '</span>' + (on ? '<small class="cu-more-on">' + esc(t.radioOn) + '</small>' : '') + '</button>' +
      // arcade : sur téléphone / tablette, on y va pour les échecs (les jeux d'action restent sur ordinateur)
      (CUSTOM.arcade && window.CUArcade ? '<button type="button" class="cu-more-it' + (activeKey() === 'arcade' ? ' on' : '') + '" data-k="arcade"><span class="cu-ic">' + svg('arcade') + '</span><span>' + esc(t.arcade) + '</span><small>' + esc(window.CUArcade.desktop() ? t.arcadeS : t.arcadeM) + '</small></button>' : '');
    m.innerHTML = html + '</div>';
    m.hidden = false;
  }
  function closeMore(){ var m = $('cuMore'); if(m) m.hidden = true; }
  function applyLanding(){
    var el = $('cuLanding');
    var want = isGuest() && custom === 'landing';
    if(want){
      el = ensureLanding(); if(!el) return;
      ['view-client-dash','view-listing-detail','view-seller-shop'].forEach(function(id){ var v = $(id); if(v) v.hidden = true; });
      el.hidden = false;
    } else if(el){ el.hidden = true; }
  }

  /* ------------------------------------------------------------------ messagerie */
  function msgDecor(){
    var p = $('messagesPanel'); if(!p) return;
    p.setAttribute('data-empty', lang() === 'en' ? 'Pick a conversation' : 'Choisis une conversation');
    if(!p.querySelector('.cu-msg-x')){
      var x = d.createElement('button'); x.type = 'button'; x.className = 'modal-close cu-msg-x'; x.setAttribute('aria-label', 'Fermer'); x.textContent = '✕';
      x.addEventListener('click', function(e){ e.stopPropagation(); try{ closeMessagesPanel(); }catch(err){} });
      p.appendChild(x);
    }
    msgMark();
  }
  function msgMark(){
    var id = null; try{ id = currentMsgThreadPartnerId; }catch(e){}
    d.querySelectorAll('.msg-conv-row').forEach(function(r){
      var oc = r.getAttribute('onclick') || '';
      r.classList.toggle('cu-on', !!id && oc.indexOf("'" + id + "'") !== -1);
    });
    var x = d.querySelector('#messagesPanel .cu-msg-x'), th = $('msgThreadView');
    if(x) x.classList.toggle('in-thread', !!(th && !th.hidden));
  }

  /* ------------------------------------------------------------------ bouton « Créer » : son menu dépend de la rubrique */
  var CM = {
    fr:{ sos:['Appeler les secours','Tu es à terre : un pilote vient te relever'], job:['Publier un job','Prime, transport, escorte…'], event:['Organiser un event','Date, vaisseaux et places à bord'], fleet:['Recruter un équipage','Minage, salvage, crew, taxi'],
         sell:['Vendre un objet','Une annonce dans ton shop'], bp:['Proposer un blueprint','Un objet que tu sais crafter'], want:['Poster un objet recherché','Introuvable en boutique'],
         order:['Nouvelle commande','Objets vendus en boutique, livrés par un coursier'], radio:['Créer ma radio','Ta station, tes morceaux, à l\'antenne'], refinery:['Timer de raffinerie','Où, quel minerai, temps restant'], radioEdit:['Modifier ma radio','Pochette, nom, morceaux'],
         q:'Que veux-tu <span>créer</span> ?', s0:'Créer', s1:'Détails' },
    en:{ sos:['Call for a rescue','You\'re down: a pilot comes to get you'], job:['Post a job','Bounty, supply, escort…'], event:['Host an event','Date, ships and seats on board'], fleet:['Recruit a crew','Mining, salvage, crew, taxi'],
         sell:['Sell an item','A listing in your shop'], bp:['Offer a blueprint','An item you can craft'], want:['Post a wanted item','Not found in shops'],
         order:['New order','Shop items, delivered by a courier'], radio:['Create my radio','Your station, your tracks, on air'], refinery:['Refinery timer','Where, which ore, time remaining'], radioEdit:['Edit my radio','Cover, name, tracks'],
         q:'What do you want <span>to create</span>?', s0:'Create', s1:'Details' }
  };
  var CMI = {
    sos:'<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',
    job:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    event:'<rect x="4" y="5.5" width="16" height="14.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    fleet:'<circle cx="8" cy="9" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M2.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M14 14.6c.8-.4 1.6-.6 2.5-.6 2.3 0 4.2 1.6 4.8 4.5"/>',
    sell:ICONS.seller, bp:'<rect x="4" y="4" width="16" height="16"/><path d="M8 8h3v3H8zM13 13h3v3h-3zM13 8h3M8 16h3"/>',
    want:'<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>', order:ICONS.orders,
    radio:'<rect x="3" y="8" width="18" height="12"/><path d="M7 8l9-5"/><circle cx="15.5" cy="14" r="3"/><path d="M6 12h4M6 16h4"/>'
  };
  function canSell(){ try{ return views().indexOf('seller') !== -1 || (profile && profile.is_seller !== false); }catch(e){ return false; } }
  /* page « Créer » (bouton Créer) : toutes les créations en tuiles (CUFunnel), puis le parcours de la création choisie.
     Chaque parcours affiche « Créer · <type> » en tête de sa barre d'étapes (CU.createStep) pour revenir ici. */
  function createKeys(){ return ['job','event','fleet'].concat(window.CURescue ? ['sos'] : []).concat(canSell() ? ['sell','bp'] : []).concat(['want','order','refinery','radio']); }
  function createLabel(k){ var t = CM[lang()]; if(k === 'radio' && window.CURadio && window.CURadio.mine && window.CURadio.mine()) return t.radioEdit; return t[k]; }
  function openCreate(k){
    try{
      if(k === 'job') window.CUJobs && window.CUJobs.form();
      else if(k === 'sos') window.CURescue.open();
      else if(k === 'event') window.CUJobs && window.CUJobs.form('event');
      else if(k === 'fleet') window.CUJobs && window.CUJobs.form('mining');
      else if(k === 'sell') openSellerCreateOption('listing');
      else if(k === 'bp') openSellerCreateOption('blueprint');
      else if(k === 'want') openSellerCreateOption('resource');
      else if(k === 'order') openCreateOrder();
      else if(k === 'radio' && window.CURadio) window.CURadio.editor();
      else if(k === 'refinery' && window.CURefinery) window.CURefinery.open();
    }catch(err){ console.error(err); }
  }
  var createEl = null, createLang = null;
  function cmIcon(k){ return k === 'refinery' ? (window.CURefinery ? window.CURefinery.icon : '') : CMI[k]; }
  function createPage(){
    if(!createEl || !window.CUFunnel) return;
    createLang = lang();
    var t = CM[createLang], host = d.createElement('div');
    createEl.innerHTML = ''; createEl.appendChild(host);
    window.CUFunnel.create(host, { lang:lang, steps:[{ key:'what', label:{ fr:CM.fr.s0, en:CM.en.s0 } }, { key:'go', label:{ fr:CM.fr.s1, en:CM.en.s1 } }],
      render:function(key, body){
        body.innerHTML = window.CUFunnel.head(1, t.q) + window.CUFunnel.choices(createKeys().map(function(k){ var l = createLabel(k); return { k:k, ic:cmIcon(k), t:l[0], s:l[1] }; }), 'is-grid');
      } });
  }
  function onCreatePick(e){
    var b = e.target.closest('[data-fn-pick]'); if(!b) return;
    b.classList.add('is-hov');
    var k = b.getAttribute('data-fn-pick');
    setTimeout(function(){ openCreate(k); }, 180);
  }
  // segment de tête des parcours de création : « Créer · <type> », un clic revient à la page Créer
  function createStep(k){ return { label:{ fr:CM.fr.s0, en:CM.en.s0 }, sum:function(){ var l = createLabel(k); return l ? l[0] : ''; }, go:function(){ go('create'); } }; }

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
    ['openListingDetail','openSellerShop','openShopsDirectory','openPublicProfile','openCreateOrder','openProfile','openSellerCreateOption','openSellerShopEdit'].forEach(function(n){ before(n, function(){ landingOn = false; custom = null; closeMore(); }); });
    ['routeApp','setClientTab','enterGuest','setAdminView','goHome','openSellerShop','openOwnSellerShop','openListingDetail','loadClientDashboard','openProfile','openPublicProfile','openShopsDirectory','openSellerShopEdit','openSellerCreateOption','openCreateOrder','openShopAllListings','openShopAllBlueprints','openShopAllResources','openEditListing','openEditBlueprint'].forEach(function(n){ after(n, sync); });
    after('toggleDot', dots);
    // page « Créer »
    var anchor = $('view-client-dash');
    if(anchor){ createEl = d.createElement('div'); createEl.id = 'cuCreatePage'; createEl.className = 'cu-page cu-create-page'; createEl.hidden = true;
      anchor.parentNode.insertBefore(createEl, anchor); createEl.addEventListener('click', onCreatePick);
      CUSTOM.create = { el:function(){ return createEl; }, onShow:function(){ createPage(); } }; }
    // messagerie : bouton fermer, texte d'attente, conversation ouverte en surbrillance
    after('openMessagesPanel', msgDecor);
    after('openMsgThread', msgMark);
    after('loadMsgConversations', msgMark);
    after('openMsgList', msgMark);
    after('setLang', function(){ labels(); landingLang = null; var hh = $('cuHomeHead'); if(hh) hh.__html = null; sync(); });
    sync();
  }
  /* ------------------------------------------------------------------ API pour les modules (cu-faq.js, cu-jobs.js) */
  window.CU = {
    register:function(key, opts){ CUSTOM[key] = opts; sync(); },
    go:go, sync:sync, top:top, esc:esc, lang:lang, isGuest:isGuest, sceneHtml:sceneHtml, svg:svg,
    current:function(){ return activeKey(); }, createStep:createStep,
    create:openCreate, createKeys:function(){ return createKeys(); }, createLabel:createLabel,
    setDot:function(key, on){ extraDots[key] = !!on; dots(); },
    addScene:function(name, fn){ SCENES[name] = fn; },
    secHead:secHead,
    // économie de requêtes : rien à rafraîchir quand l'onglet est en arrière-plan,
    // ni dans la copie du site chargée en fond par l'overlay (tant qu'il ne l'affiche pas)
    quiet:function(){ return d.hidden || window.cuOverlayMuted === true; },
    onWake:function(fn){ wakeFns.push(fn); }
  };
  var wakeFns = [], hidAt = 0;
  d.addEventListener('visibilitychange', function(){
    if(d.hidden){ hidAt = Date.now(); return; }
    if(hidAt && Date.now() - hidAt > 45000) wakeFns.forEach(function(f){ try{ f(); }catch(e){} });   // retour après une vraie absence : une seule mise à jour
    hidAt = 0;
  });
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
