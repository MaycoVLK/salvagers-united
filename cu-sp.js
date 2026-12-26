/* =====================================================================
   COURIERS UNITED · « Spatioport » : l'interface du prototype, branchée sur le site
   ---------------------------------------------------------------------
   Actif quand html[data-da="quantum"] (style par défaut). En style Terminal, rien ne change.
   Styles : cu-sp.css (classes du prototype, toutes sous .spx).

   Ce fichier dessine :
     · le menu de quai (gauche) et la barre de commande (haut), et la barre d'onglets sur téléphone ;
     · cinq écrans refaits à l'identique du prototype, sur les vraies données :
         01 Le pont · 02 Market · 03 Jobs · 04 Trade · 06 Ma boutique
     · un en-tête de quai (numéro en contour + titre) au-dessus des autres écrans du site
       (Raffinerie, Classement, Gestion, FAQ, fiches, formulaires, profils), qui gardent leur contenu.
   Il n'écrit rien en base : il lit les caches du site (cu-app.js, cu-jobs.js, cu-sell.js) et appelle
   ses fonctions (openListingById, CUJobs.open, CUJobs.form, openSellerCreateOption, CUTrade.mount…).
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window, root = d.documentElement;
  function $(id){ return d.getElementById(id); }
  function on(){ return root.getAttribute('data-da') === 'quantum'; }
  function L(){ try{ return w.CU && w.CU.lang() === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function num(n){ try{ return fmtNum(n || 0); }catch(e){ return String(Math.round(n || 0)); } }
  function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function prof(){ try{ return profile || null; }catch(e){ return null; } }
  function guest(){ return !me(); }
  function rm(){ try{ return w.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
  function mobile(){ try{ return w.matchMedia('(max-width: 899.98px)').matches; }catch(e){ return false; } }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function call(name){ var f = w[name]; if(typeof f !== 'function') return; try{ return f.apply(w, [].slice.call(arguments, 1)); }catch(e){ console.error(e); } }
  function hot(){ return !!(w.CUSell && w.CUSell.hot && w.CUSell.hot()); }

  /* ------------------------------------------------------------------ textes */
  var TX = {
    fr:{
      nav:{ orders:'Dashboard', market:'Market', jobs:'Jobs', trade:'Trade', refinery:'Raffinerie', company:'Ma boutique', org:'Organisation', rank:'Classement', admin:'Gestion', faq:'FAQ', ingame:'Overlay', radio:'Radio', arcade:'Arcade', landing:'Accueil', more:'Plus' },
      quai:'QUAI', cmd:'Où vas-tu ? Un objet, un joueur, une action…', create:'+ Créer', msg:'Messagerie', pirate:'Mode pirate', login:'Se connecter',
      roles:{ admin:'Admin', courier:'Coursier', seller:'Vendeur', client:'Pilote' }, online:'en ligne', settings:'Profil et réglages',
      // pont
      mp:{ dep:'Départ', gate:'Portail', jump:'Saut', arr:'Arrivée' },
      arr:'Arrivée dans', start:'Départ dans', live:'En cours', since:'Parti depuis', follow:'Suivre en direct', see:'Voir', open:'Ouvrir',
      route:{ k:'Route en cours · Trade', s1:'Chargé', s2:'Trajet', s3:'Vente', done:'Route terminée', go:'Voir dans Trade' },
      job:{ k:'Contrat', ev:'Event', s1:'Inscrit', s2:'Rassemblement', s3:'Départ', go:'Voir le contrat' },
      cour:{ k:'Course client', s:{ accepted:'Achat', purchased:'Acheté', in_transit:'En vol', ready:'Remise' } },
      ord:{ k:'Commande', s:{ pending:'En attente', accepted:'Coursier trouvé', purchased:'Achetée', in_transit:'En vol', ready:'Prête' }, s1:'Commandée', s2:'Coursier', s3:'Remise', go:'Suivre' },
      idle:{ k:'Quai libre', t:'Rien en', a:'vol', s:'Le quai est à toi. Lance une route, rejoins un équipage ou passe une commande.', trade:'Lancer une route', jobs:'Voir les jobs', order:'Nouvelle commande' },
      dep:'Tâches en cours', depNone:'Aucune tâche en cours.', depPost:'Voir les jobs', more:'Voir tout', less:'Réduire', reqS:'Dans ta messagerie', step:'Étape {n} sur {m}', rfIn:'dans {t}', unreadN:'{n} demande(s) non lue(s)', from:'de {n}',
      prof:'Profil et réglages', createS:'Créer', radio:'Radio', radioS:'Choisis ta station', radioOn:'EN DIRECT', arcade:'Arcade', arcadeS:'3 JEUX', off:'Hors service', menu:'Mon menu', online:'en ligne', act:'Activité de la semaine',
      hold:'Maintiens…', nextGo:'Voir le prochain départ', nextIn:'Prochain départ · {t}', nextJobs:'Voir les jobs',
      dr:{ lot:'LOT', unit:'l\'unité', lotP:'le lot', qty:'Quantité', offer:'Ton prix', offerPh:'Prix proposé (facultatif)', msg:'Message', msgPh:'Un mot pour le vendeur (facultatif)', total:'Total', send:'Maintenir · envoyer la demande', own:'C\'est ton annonce.', edit:'Modifier', del:'Supprimer', login:'Se connecter pour acheter', shop:'Voir le shop', stock:'en stock', opt:'Option', mats:'Ressources nécessaires', desc:'Description', none:'Pas de description.', deliv:'Un coursier peut te l\'apporter dans Stanton, Pyro ou Nyx.', how:'Comment ça se passe', seller:'Vendeur', price:'Prix', your:'Ta demande' },
      foot:{ tag:'Livraisons et marché entre joueurs · Stanton · Pyro · Nyx', pay:'Paiement à la remise · risques inclus dans la commission', terms:'Conditions', privacy:'Confidentialité', contact:'Contact', faq:'FAQ', overlay:'Overlay en jeu', discord:'Rejoindre le Discord', legal:'Projet communautaire non officiel, non affilié à CIG. Star Citizen® et Cloud Imperium® sont des marques de Cloud Imperium Rights LLC.', uex:'Données d\'items : UEX Corp · prix indicatifs' },
      st:{ board:'EMBARQUEMENT', ok:'À L\'HEURE', late:'EN ATTENTE', gone:'PARTI', live:'EN VOL', red:'PYRO', ready:'PRÊT', unread:'NON LU', run:'EN COURS' },
      types:{ order:'Commande', courier:'Livraison', job:'Contrat', event:'Event', route:'Route', refinery:'Raffinerie', msg:'Message' },
      next:'Prochaine action', nextNone:'Rien ne t\'attend', nextNoneS:'Profites-en pour lancer quelque chose.',
      pr:{ review:'{n} preuve(s) à vérifier', send:'Envoie ta preuve', resend:'Preuve refusée : renvoie-la', evSoon:'Event dans {t}', ready:'Commande prête à être remise', transit:'Commande en vol vers toi', rf:'Raffinerie prête', rfS:'Récupère ton minerai' },
      orders:'Commandes en cours',
      // market
      mk:{ k:'{n} objets en soute', k1:'1 objet en soute', fresh:'Nouveau', segs:['Objets', 'Recherchés', 'Blueprints'], all:'Tout', man:'Manifeste', search:'Chercher un objet…', none:'Rien en soute pour le moment.', sell:'Vendre un objet', want:'Poster un recherché', see:'Voir →', have:'J\'en ai →', craft:'Fabriqué', wanted:'Recherché', nego:'À négocier' },
      // jobs
      jb:{ k:'Payés en aUEC, en jeu', post:'Poster un job', tabs:['Tableau', 'Livraisons coursier', 'Mes jobs'], all:'Tous', none:'Aucun job ouvert. Publie le premier.', code:'Contrat', pay:'Prime', when:'Départ', crew:'Équipage', open:'Voir le contrat et rejoindre', mine:'Gérer mon contrat', anywhere:'Partout', noPay:'Sans prime', pick:'Choisis un contrat dans le tableau.', pirate:'Pirate', in:'Tu es à bord', join:'Maintenir · rejoindre', ship:'Choisir un vaisseau', view:'Voir', full:'Complet', seats:'places', by:'par' },
      // trade
      tr:{ k:'Achat-revente · Où vendre' },
      // entreprise
      co:{ tabs:{ listings:'Annonces', blueprints:'Blueprints', requests:'Recherchés', career:'Carrière', ach:'Succès' }, add:{ listings:'Annonce', blueprints:'Blueprint', requests:'Objet recherché' }, empty:{ listings:['Aucune annonce en ligne', 'Mets un objet en vente : il apparaît aussi sur le Market.'], blueprints:['Aucun blueprint', 'Propose un craft sur commande à partir de tes blueprints.'], requests:['Aucun objet recherché', 'Dis aux autres joueurs ce que tu cherches à acheter.'] }, emptyV:'Rien en ligne pour le moment', noShop:'Pas encore de shop', noShopS:'Ouvre ton shop : tes annonces apparaîtront ici.', openShop:'Ouvrir mon shop', next:'encore {n} pour {r}', max:'Rang maximum', kinds:{ seller:'Vendeur', courier:'Coursier', jobber:'Jobber' } },
      sub:{ refinery:'Un timer par minerai déposé', rank:'Les meilleurs de la semaine', admin:'Activité, demandes et réglages', faq:'Questions fréquentes', ingame:'L\'overlay en jeu', arcade:'Hors service', create:'Que veux-tu créer ?', detail:'Fiche', profile:'Dossier pilote', shop:'Shop', dir:'Annuaire des shops', form:'Formulaire', landing:'Bienvenue à bord' }
    },
    en:{
      nav:{ orders:'Dashboard', market:'Market', jobs:'Jobs', trade:'Trade', refinery:'Refinery', company:'My shop', org:'Organization', rank:'Leaderboard', admin:'Manage', faq:'FAQ', ingame:'Overlay', radio:'Radio', arcade:'Arcade', landing:'Home', more:'More' },
      quai:'BAY', cmd:'Where to? An item, a player, an action…', create:'+ Create', msg:'Messages', pirate:'Pirate mode', login:'Sign in',
      roles:{ admin:'Admin', courier:'Courier', seller:'Seller', client:'Pilot' }, online:'online', settings:'Profile and settings',
      mp:{ dep:'Departure', gate:'Gateway', jump:'Jump', arr:'Arrival' },
      arr:'Arrival in', start:'Departure in', live:'Ongoing', since:'Started', follow:'Follow live', see:'View', open:'Open',
      route:{ k:'Current route · Trade', s1:'Loaded', s2:'Trip', s3:'Sale', done:'Route done', go:'View in Trade' },
      job:{ k:'Contract', ev:'Event', s1:'Signed up', s2:'Rally point', s3:'Departure', go:'View contract' },
      cour:{ k:'Client run', s:{ accepted:'Buying', purchased:'Bought', in_transit:'In flight', ready:'Handover' } },
      ord:{ k:'Order', s:{ pending:'Waiting', accepted:'Courier found', purchased:'Bought', in_transit:'In flight', ready:'Ready' }, s1:'Ordered', s2:'Courier', s3:'Handover', go:'Track' },
      idle:{ k:'Bay clear', t:'Nothing in', a:'flight', s:'The bay is yours. Start a route, join a crew or place an order.', trade:'Start a route', jobs:'See jobs', order:'New order' },
      dep:'Ongoing tasks', depNone:'No ongoing task.', depPost:'See jobs', more:'See all', less:'Show less', reqS:'In your messages', step:'Step {n} of {m}', rfIn:'in {t}', unreadN:'{n} unread request(s)', from:'from {n}',
      prof:'Profile & settings', createS:'Create',
      radio:'Radio', radioS:'Pick your station', radioOn:'ON AIR', arcade:'Arcade', arcadeS:'3 GAMES', off:'Off duty', menu:'My menu', online:'online', act:'This week\'s activity',
      hold:'Hold…', nextGo:'See next departure', nextIn:'Next departure · {t}', nextJobs:'See jobs',
      dr:{ lot:'LOT', unit:'per unit', lotP:'for the lot', qty:'Quantity', offer:'Your price', offerPh:'Offer (optional)', msg:'Message', msgPh:'A word for the seller (optional)', total:'Total', send:'Hold · send the request', own:'This is your listing.', edit:'Edit', del:'Delete', login:'Sign in to buy', shop:'View the shop', stock:'in stock', opt:'Option', mats:'Materials needed', desc:'Description', none:'No description.', deliv:'A courier can bring it to you in Stanton, Pyro or Nyx.', how:'How it works', seller:'Seller', price:'Price', your:'Your request' },
      foot:{ tag:'Player deliveries and market · Stanton · Pyro · Nyx', pay:'Payment on delivery · risk included in the commission', terms:'Terms', privacy:'Privacy', contact:'Contact', faq:'FAQ', overlay:'In-game overlay', discord:'Join the Discord', legal:'Unofficial community project, not affiliated with CIG. Star Citizen® and Cloud Imperium® are trademarks of Cloud Imperium Rights LLC.', uex:'Item data: UEX Corp · indicative prices' },
      st:{ board:'BOARDING', ok:'ON TIME', late:'WAITING', gone:'DEPARTED', live:'IN FLIGHT', red:'PYRO', ready:'READY', unread:'UNREAD', run:'RUNNING' },
      types:{ order:'Order', courier:'Delivery', job:'Contract', event:'Event', route:'Route', refinery:'Refinery', msg:'Message' },
      next:'Next action', nextNone:'Nothing waiting', nextNoneS:'A good time to start something.',
      pr:{ review:'{n} proof(s) to check', send:'Send your proof', resend:'Proof rejected: send it again', evSoon:'Event in {t}', ready:'Order ready for handover', transit:'Order flying to you', rf:'Refinery ready', rfS:'Collect your ore' },
      orders:'Orders in progress',
      mk:{ k:'{n} items in the hold', k1:'1 item in the hold', fresh:'New', segs:['Items', 'Wanted', 'Blueprints'], all:'All', man:'Manifest', search:'Search an item…', none:'Nothing in the hold right now.', sell:'Sell an item', want:'Post a wanted item', see:'View →', have:'I have it →', craft:'Crafted', wanted:'Wanted', nego:'Negotiable' },
      jb:{ k:'Paid in aUEC, in game', post:'Post a job', tabs:['Board', 'Courier runs', 'My jobs'], all:'All', none:'No open job. Post the first one.', code:'Contract', pay:'Reward', when:'Departure', crew:'Crew', open:'View contract and join', mine:'Manage my contract', anywhere:'Anywhere', noPay:'No reward', pick:'Pick a contract on the board.', pirate:'Pirate', in:'You are aboard', join:'Hold · join', ship:'Pick a ship', view:'View', full:'Full', seats:'seats', by:'by' },
      tr:{ k:'Trading · Where to sell' },
      co:{ tabs:{ listings:'Listings', blueprints:'Blueprints', requests:'Wanted', career:'Career', ach:'Achievements' }, add:{ listings:'Listing', blueprints:'Blueprint', requests:'Wanted item' }, empty:{ listings:['No listing online', 'Put an item up for sale: it also shows on the Market.'], blueprints:['No blueprint', 'Offer crafting on demand from your blueprints.'], requests:['No wanted item', 'Tell other players what you want to buy.'] }, emptyV:'Nothing online right now', noShop:'No shop yet', noShopS:'Open your shop: your listings will show here.', openShop:'Open my shop', next:'{n} more for {r}', max:'Max rank', kinds:{ seller:'Seller', courier:'Courier', jobber:'Jobber' } },
      sub:{ refinery:'One timer per ore you drop off', rank:'This week\'s best', admin:'Activity, requests and settings', faq:'Frequently asked questions', ingame:'The in-game overlay', arcade:'Off duty', create:'What do you want to create?', detail:'Item', profile:'Pilot file', shop:'Shop', dir:'Shop directory', form:'Form', landing:'Welcome aboard' }
    }
  };
  function T(){ return TX[L()]; }

  /* ------------------------------------------------------------------ pictogrammes (ceux du prototype, 48 × 48) */
  var IC = {
    cargo:'M8 14H40V38H8Z M8 22H40 M24 14V22', gate:'M24 9A15 15 0 1 1 23.9 9Z M24 19A5 5 0 1 1 23.9 19Z', station:'M17 17H31V31H17Z M24 5V17 M24 31V43 M5 24H17 M31 24H43',
    danger:'M24 7L42 40H6Z M24 19V29 M24 33V35', refine:'M17 6H31 M21 6V19L10 41H38L27 19V6 M15 31H33', escort:'M24 6L40 12V26L24 42L8 26V12Z M24 15V33',
    ore:'M15 11L31 7L41 20L36 37L17 41L7 26Z M15 11L22 25L36 37 M22 25L7 26', armor:'M24 4L40 10V24C40 34 33 41 24 44C15 41 8 34 8 24V10Z M8 20H40',
    gun:'M4 18H40V26H20L16 38H9L11 26H4Z M40 20H46', comp:'M10 10H38V38H10Z M18 18H30V30H18Z M24 3V10 M24 38V45 M3 24H10 M38 24H45',
    craft:'M8 40L28 20 M28 8L40 20L32 28L20 16Z', crew:'M16 16A6 6 0 1 1 15.9 16Z M32 16A6 6 0 1 1 31.9 16Z M4 40C4 31 10 27 16 27S28 31 28 40 M24 40C24 31 28 27 32 27S44 31 44 40',
    trophy:'M15 8H33V20A9 9 0 0 1 15 20Z M15 12H7A8 8 0 0 0 15 20 M33 12H41A8 8 0 0 1 33 20 M24 29V39 M15 40H33',
    rescue:'M19 7H29V19H41V29H29V41H19V29H7V19H19Z',
    bounty:'M24 6A18 18 0 1 1 23.9 6Z M24 14A10 10 0 1 1 23.9 14Z M24 2V12 M24 36V46 M2 24H12 M36 24H46', home:'M6 22L24 8L42 22V42H6Z M18 42V28H30V42',
    trade:'M6 16H40 M32 8L40 16L32 24 M42 32H8 M16 24L8 32L16 40', event:'M8 12H40V40H8Z M8 20H40 M16 6V14 M32 6V14 M17 30L22 35L31 26',
    pin:'M24 42C24 42 11 29 11 19A13 13 0 0 1 37 19C37 29 24 42 24 42Z M24 14A5 5 0 1 1 23.9 14Z', check:'M9 25L19 35L39 13',
    taxi:'M24 6L38 40L24 32L10 40Z', radio:'M7 18H41V40H7Z M14 18L33 8 M30 24A5 5 0 1 1 29.9 24Z M13 25H20 M13 32H20', arcade:'M14 17H34A8 8 0 0 1 42 25V30A6 6 0 0 1 31 33L29 30H19L17 33A6 6 0 0 1 6 30V25A8 8 0 0 1 14 17Z M15 21V29 M11 25H19 M31 24H33 M35 28H37', msg:'M6 8H42V34H18L8 42V34H6Z', refinery:'M17 6H31 M21 6V19L10 41H38L27 19V6 M15 31H33', search:'M20 8A12 12 0 1 1 19.9 8Z M29 29L42 42', more:'M10 24H12 M23 24H25 M36 24H38', bp:'M8 8H40V40H8Z M8 18H40 M18 18V40 M24 26H34 M24 32H32'
  };
  function pic(k, size, style){ return '<svg class="pic" width="' + (size || 22) + '" height="' + (size || 22) + '" viewBox="0 0 48 48" aria-hidden="true"' + (style ? ' style="' + style + '"' : '') + '><path d="' + (IC[k] || k) + '"></path></svg>'; }
  var JOB_IC = { event:'event', bounty:'bounty', crew:'crew', taxi:'taxi', escort:'escort', cargo:'cargo', mining:'ore', salvage:'craft', rescue:'rescue', other:'gate' };
  var GROUP_IC = { weapons:'gun', armor:'armor', undersuits:'armor', clothing:'armor', vweapons:'gun', systems:'comp', utility:'craft', avionics:'comp', misc:'cargo' };
  function catIc(catId){ try{ var c = ITEM_CATEGORY_BY_ID[catId]; return c ? (GROUP_IC[c.group.key] || 'cargo') : 'cargo'; }catch(e){ return 'cargo'; } }
  // objet 3D du style Rétro (cu-holo.js), selon la catégorie de l'annonce ou du job
  var JOB_HO = { event:'globe', bounty:'fighter', crew:'pilot', taxi:'fighter', escort:'fighter', cargo:'hauler', mining:'crystal', salvage:'ship', rescue:'med', other:'globe' };
  function holoOf(x){
    var c = Number(x.category_id), k = catIc(c), n = String(x.item_name || '');
    if(/helmet|casque/i.test(n) || c === 3 || c === 10) return 'helm'; if(/med ?pen|medgun|paramed|oxy ?pen/i.test(n)) return 'med'; if(/\b(roc|cyclone|ursa|dragonfly|nox|storm|mule|ptv|stv|greycat|pulse)\b/i.test(n)) return 'rover';
    if(/quantum drive|power plant|cooler|shield/i.test(n)) return 'drive'; if(k === 'armor' || /\barmou?r\b|torso|core\b|undersuit/i.test(n)) return 'suit'; if(k === 'gun' || /pistol|rifle|smg|shotgun|sniper|lmg/i.test(n)) return /pistol/i.test(n) ? 'gun' : 'rifle';
    if(k === 'comp' || k === 'craft') return 'drive'; if(/gem|crystal|hadanite|janalite|quantanium|quantainium/i.test(n)) return 'crystal';
    return 'crate';
  }
  function catGroup(catId){ try{ var c = ITEM_CATEGORY_BY_ID[catId]; return c ? c.group : null; }catch(e){ return null; } }
  var ARR = '<svg class="arr" width="18" height="12" viewBox="0 0 18 12" aria-hidden="true"><path d="M0 6H15M10 1L15 6L10 11" fill="none" stroke="currentColor" stroke-width="2.5"></path></svg>';

  /* ------------------------------------------------------------------ état */
  var coHostEl = null;   // emplacement de l'en-tête de profil (cu-company.js)
  var S = { scr:null, mkSeg:0, mkCat:'', mkQ:'', job:null, jtype:'', coTab:null, coFor:null, coAch:'all', morePop:false, cour:null, courAt:0 };
  var nav, navMain, navFoot, radioBox, foot, drawer, top, main, ttl, tabbar, moreEl, tradeHost = null, tradeMounted = null, built = false;

  /* ------------------------------------------------------------------ navigation : clés, numéros, écran actif */
  var NAV = ['orders', 'market', 'jobs', 'trade', 'refinery', 'company', 'org', 'rank', 'admin'];
  function views(){ try{ return availableViews(); }catch(e){ return ['client']; } }
  function navKeys(){
    var vs = views();
    return NAV.filter(function(k){
      if(k === 'admin') return !guest() && vs.indexOf('admin') !== -1;
      if(k === 'refinery') return !!w.CURefinery;
      if(k === 'org') return !guest() && !!(w.CUOrg && w.CUOrg.ready());   // onglet absent tant que le SQL des organisations n'est pas lancé
      if(k === 'orders' || k === 'company') return !guest();
      return true;
    });
  }
  function cur(){ try{ return w.CU ? w.CU.current() : 'orders'; }catch(e){ return 'orders'; } }
  function vis(id){ var el = $(id); return !!(el && !el.hidden); }
  var LEGACY_VIEWS = ['view-messages-mobile', 'view-listing-detail', 'view-seller-shop', 'view-seller-shop-edit', 'view-seller-create-listing', 'view-seller-create-blueprint', 'view-seller-create-resource',
    'view-shop-all-listings', 'view-shop-all-blueprints', 'view-shop-all-resources', 'view-shops-directory', 'view-public-profile', 'view-create'];
  // écran refait (prototype) ou écran du site sous un en-tête de quai
  function own(){
    if(!on() || !w.CU) return null;
    var k = cur();
    if(k === 'company' && !guest()){
      var edit = ['view-seller-shop-edit', 'view-seller-create-listing', 'view-seller-create-blueprint', 'view-seller-create-resource', 'view-profile', 'view-shop-all-listings', 'view-shop-all-blueprints', 'view-shop-all-resources', 'view-listing-detail', 'view-public-profile', 'view-create'].some(vis);
      return edit ? null : 'co';
    }
    if(vis('view-seller-shop') && w.CUProfile && w.CUProfile.page()) return 'co';   // profil d'un autre joueur : la même page
    if(LEGACY_VIEWS.some(vis)) return null;
    if(k === 'orders' && !guest()) return 'pont';
    if(k === 'market'){
      var ct = 'marketplace'; try{ ct = clientTab; }catch(e){}
      return vis('view-client-dash') ? 'market' : null;
    }
    if(k === 'jobs' && w.CUJobs && w.CUJobs.tab && w.CUJobs.tab() === 'board') return 'jobs';
    if(k === 'trade' && w.CUTrade) return 'trade';
    return null;
  }
  function numOf(k){ var i = navKeys().indexOf(k); return i < 0 ? '' : pad(i + 1); }
  // « {n} preuve(s) » : accord au singulier / pluriel
  function pl(s, n){ return String(s).replace('{n}', n).replace(/\(s\)/g, n > 1 ? 's' : ''); }
  function cntOf(c){ try{ return (w.CU_UNREAD && w.CU_UNREAD.cnt[c]) || 0; }catch(e){ return 0; } }
  function dotOn(k){ var b = d.querySelector('#cuNav .cu-nav-btn[data-k="' + k + '"]'); return !!(b && b.classList.contains('has-dot')); }
  function go(k){
    closeMore();
    // la fenêtre radio ne reste pas posée sur la page suivante (la musique, elle, continue)
    if(k !== 'radio') try{ if(w.CUMusic && w.CUMusic.panelOpen()) w.CUMusic.panel(false); }catch(e){}
    if(k === 'pirate'){ if(w.CUSell && w.CUSell.setHot) w.CUSell.setHot(!hot()); paintNav(); return; }
    if(k === 'me'){ if(guest()){ call('loginDiscord'); return; } call('toggleSettings'); setTimeout(paintNav, 0); return; }
    if(k === 'more'){ toggleMore(); return; }
    if(w.CU) w.CU.go(k);
  }

  /* ------------------------------------------------------------------ logo (2027 / Ravagers en mode pirate) */
  var logoSvg = null, logoP = null;
  function logoHtml(){
    if(hot()) return '<img src="/cu-logo-pirate.webp?v=4" alt="" class="sp-pirate-logo">';
    return logoSvg || '';
  }
  // thème d'organisation : son logo et son nom à la place de ceux de CU, dans le menu et la barre du téléphone (le pied de page garde ceux du site)
  function brand(){ return !hot() && w.CULook && w.CULook.brand ? w.CULook.brand() : null; }
  function loadLogo(){
    if(logoP) return logoP;
    logoP = fetch('/cu-logo-2027-live.svg?v=1').then(function(r){ return r.ok ? r.text() : ''; }).then(function(t){ logoSvg = t.replace('class="q-lg27"', 'class="q-lg27 sp-lg"'); paintNav(); paintTop(); }).catch(function(){});
    return logoP;
  }

  var brWas = '';
  w.addEventListener('cu-look', function(){ var b = brand(), k = b ? b.name + b.html : ''; if(k === brWas) return; brWas = k; paintNav(); paintTop(); });

  /* ------------------------------------------------------------------ menu de quai */
  function initials(n){ n = String(n || '?').replace(/[^A-Za-z0-9 _-]/g, ''); var p = n.split(/[\s_-]+/).filter(Boolean); return ((p[0] || '?').charAt(0) + (p[1] ? p[1].charAt(0) : (p[0] || '').charAt(1) || '')).toUpperCase(); }
  function myName(){ var p = prof(); return p ? (p.rsi_handle || p.discord_username || p.username || '') : ''; }
  function roleLine(){ var t = T(), vs = views(), out = []; if(vs.indexOf('admin') !== -1) out.push(t.roles.admin); if(vs.indexOf('seller') !== -1) out.push(t.roles.seller); if(vs.indexOf('courier') !== -1) out.push(t.roles.courier); return out.join(' · ') || t.roles.client; }
  function inPirateJob(){ try{ return myLiveJobs().some(function(j){ return j.is_pirate; }); }catch(e){ return false; } }
  function arcadeOn(){ return !!d.querySelector('#cuNav .cu-off-b[data-k="arcade"]:not([hidden])'); }
  function paintNav(){
    if(!navMain) return;
    var t = T(), k = cur(), keys = navKeys(), p = prof(), name = myName(), br = brand();
    var html = '<div class="sp-brand" role="button" tabindex="0" data-go="' + (guest() ? 'landing' : 'orders') + '" aria-label="Couriers United">' + (br ? br.html + '<div class="sp-bro"><div class="cd' + (br.name.length > 20 ? ' is-xl' : br.name.length > 11 ? ' is-l' : '') + '">' + esc(br.name) + '</div><div class="mono">COURIERS UNITED</div></div></div>' : logoHtml() +
      '<div><div class="cd" style="font-size:21px;letter-spacing:.03em">' + (hot() ? 'Ravagers' : 'Couriers') + '</div><div class="mono" style="font-size:10px;letter-spacing:.42em;color:var(--a);margin-top:3px">UNITED</div></div></div>') +
      '<div class="navs">';
    keys.forEach(function(x, i){
      var onK = x === k;
      html += '<button type="button" class="navi' + (onK ? ' on' : '') + '" data-go="' + x + '"' + (onK ? ' aria-current="page"' : '') + '><span class="n">' + pad(i + 1) + '</span><span class="l">' + esc(t.nav[x]) + '</span><span class="ping' + (dotOn(x) ? ' on' : '') + '"></span></button>';
    });
    html += '</div>';
    if(navMain.__h !== html){ navMain.innerHTML = html; navMain.__h = html; }
    // bas du menu : hors service (radio, arcade), mode pirate (seulement s'il est actif ou pendant un job pirate), le pilote
    var playing = false; try{ playing = !!(w.CUMusic && w.CUMusic.playing && w.CUMusic.playing()); }catch(e){}
    if(!playing) playing = d.body.classList.contains('cu-mp-playing') || !!d.querySelector('.cu-mp-pill.is-on');
    var f = '<span class="sp-nav-w" aria-hidden="true"></span><div class="sp-off"><span class="k sp-offk">' + esc(t.off) + '</span>' +
      (w.CUMusic ? '<button type="button" class="navi sm" data-go="radio">' + pic(IC.radio, 18) + '<span class="l">' + esc(t.radio) + '</span><span class="sp-offs' + (playing ? ' on' : '') + '">' + (playing ? '<i class="sp-eq"><b></b><b></b><b></b></i>' + esc(t.radioOn) : '') + '</span></button>' : '') +
      (arcadeOn() ? '<button type="button" class="navi sm' + (k === 'arcade' ? ' on' : '') + '" data-go="arcade">' + pic(IC.arcade, 18) + '<span class="l">' + esc(t.arcade) + '</span><span class="sp-offs">' + esc(t.arcadeS) + '</span></button>' : '') +
      '</div><div class="sp-pilot">';
    if(!guest() && (hot() || inPirateJob())) f += '<button type="button" class="tog sp-pir" role="switch" aria-checked="' + hot() + '" data-go="pirate"><span class="sw"><i></i></span><span>' + esc(t.pirate) + '</span></button>';
    if(guest()) f += '<button type="button" class="btn p sm" data-go="me" style="width:100%">' + esc(t.login) + '</button>';
    else f += '<button type="button" class="sp-me' + (vis('settingsPanel') ? ' on' : '') + '" data-go="me" aria-label="' + esc(t.settings) + '" aria-expanded="' + vis('settingsPanel') + '"><span class="cd sp-av">' + (p && p.avatar_url ? '<img src="' + esc(p.avatar_url) + '" alt="">' : esc(initials(name))) + '</span>' +
      '<span style="min-width:0;flex:1"><span class="cd" style="display:block;font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(name || '—') + '</span><span class="stat"><i style="background:var(--a)"></i>' + esc(roleLine()) + '</span></span>' +
      '<svg class="sp-me-go" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 9L7 5L11 9" fill="none" stroke="currentColor" stroke-width="2"></path></svg></button>';
    f += '</div>';
    if(navFoot.__h !== f){ navFoot.innerHTML = f; navFoot.__h = f; }
  }

  /* ------------------------------------------------------------------ barre de commande */
  function unreadN(){ try{ return Object.keys(msgUnreadSets).reduce(function(n, c){ return n + msgUnreadSets[c].size; }, 0); }catch(e){ return 0; } }
  function n99(n){ return n > 99 ? '99+' : String(n); }
  function onlineN(){ var el = $('onlineCountLabel'); return el ? (el.textContent || '0').trim() : '0'; }
  function titleOf(){
    var t = T(), k = cur(), o = own();
    if(o) return t.nav[k] || '';
    var st = $('cuSecTitle'); var tx = st ? st.textContent.trim() : '';
    return tx || t.nav[k] || '';
  }
  function paintTop(){
    if(!top) return;
    var t = T(), k = cur(), n = numOf(k), u = unreadN(), msgOpen = vis('messagesPanel');
    if(mobile()){
      var pm = prof(), nm = myName(), br = brand();
      var mh = '<button type="button" class="sp-mlogo" data-go="' + (guest() ? 'landing' : 'orders') + '" aria-label="Couriers United">' + (br ? br.html : logoHtml()) +
          '<span class="sp-mwm"><b class="cd">' + esc(br ? br.name : hot() ? 'Ravagers' : 'Couriers') + '</b><i class="mono">' + (br ? 'COURIERS UNITED' : 'UNITED') + '</i></span></button>' +
        '<div class="sp-macts">' +
          (guest() ? '<button type="button" class="btn p sm" data-go="me">' + esc(t.login) + '</button>' :
            '<button type="button" class="ib sp-mplus" data-act="create" aria-label="' + esc(t.createS) + '"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 3V15M3 9H15" fill="none" stroke="currentColor" stroke-width="2.2"></path></svg></button>' +
            '<span style="position:relative;display:inline-flex"><button type="button" class="ib messages-btn' + (msgOpen ? ' on' : '') + '" data-act="msg" aria-label="' + esc(t.msg) + '" aria-expanded="' + msgOpen + '"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 3H16V13H7L3 16V13H2Z" fill="none" stroke="currentColor" stroke-width="1.8"></path></svg></button>' + (u ? '<span class="cnt">' + n99(u) + '</span>' : '') + '</span>' +
            '<button type="button" class="sp-mav' + (vis('settingsPanel') ? ' on' : '') + '" data-go="me" aria-label="' + esc(t.settings) + '" aria-expanded="' + vis('settingsPanel') + '">' + (pm && pm.avatar_url ? '<img src="' + esc(pm.avatar_url) + '" alt="">' : '<span class="cd">' + esc(initials(nm)) + '</span>') + '</button>') +
        '</div>';
      if(top.__h !== mh){ top.innerHTML = mh; top.__h = mh; }
      return;
    }
    var html = '' +
      '<div class="sp-cur">' + (mobile() ? '<span class="cd" style="font-size:22px">' + esc(titleOf()) + '</span>' : '') + '</div>' +
      '<button type="button" class="cmd" data-act="cmd" aria-label="' + esc(t.cmd) + '"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="2"></circle><path d="M11 11L15 15" stroke="currentColor" stroke-width="2"></path></svg><span>' + esc(t.cmd) + '</span><kbd>Ctrl K</kbd></button>' +
      '<div class="sp-acts">' +
        (guest() && onlineN() === '0' ? '' : '<button type="button" class="sp-onl" data-act="online" aria-label="' + esc(t.online) + '"><i></i><b>' + esc(onlineN()) + '</b><span>' + esc(t.online) + '</span></button>') +
        (guest() ? '' : '<span style="position:relative;display:inline-flex"><button type="button" class="ib messages-btn' + (msgOpen ? ' on' : '') + '" data-act="msg" aria-label="' + esc(t.msg) + '" aria-expanded="' + msgOpen + '"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 3H16V13H7L3 16V13H2Z" fill="none" stroke="currentColor" stroke-width="1.8"></path></svg></button>' + (u ? '<span class="cnt">' + n99(u) + '</span>' : '') + '</span>') +
        (guest() ? '<button type="button" class="btn p sm" data-go="me">' + esc(t.login) + '</button>' : '<button type="button" class="btn p sm" data-act="create">' + esc(t.create) + '</button>') +
      '</div>';
    if(top.__h !== html){ top.innerHTML = html; top.__h = html; }
  }

  /* ------------------------------------------------------------------ téléphone : barre d'onglets + « Plus » */
  var MTABS = ['orders', 'market', 'jobs', 'trade', 'more'];
  var MIC = { orders:'home', market:'cargo', jobs:'bounty', trade:'trade', more:'more', landing:'home' };
  function paintTabbar(){
    if(!tabbar) return;
    var t = T(), k = cur(), keys = guest() ? ['landing', 'market', 'jobs', 'trade', 'more'] : MTABS;
    var inMore = keys.indexOf(k) === -1;
    var html = keys.map(function(x){
      var onK = x === k || (x === 'more' && inMore);
      return '<button type="button" class="tab' + (onK ? ' on' : '') + '" data-go="' + x + '">' + pic(MIC[x], 22) + esc(t.nav[x]) + (dotOn(x) || (x === 'more' && moreKeys().some(dotOn)) ? '<i class="ping"></i>' : '') + '</button>';
    }).join('');
    if(tabbar.__h !== html){ tabbar.innerHTML = html; tabbar.__h = html; }
  }
  function moreKeys(){ return navKeys().filter(function(k){ return MTABS.indexOf(k) === -1; }); }
  function toggleMore(){
    if(!moreEl) return;
    if(!moreEl.hidden){ closeMore(); return; }
    var t = T(), keys = moreKeys().concat(['faq', 'ingame']);
    moreEl.innerHTML = '<div class="veil" data-go="close"></div><div class="sheet" role="dialog" aria-label="' + esc(t.nav.more) + '"><div class="k" style="padding:18px 20px 8px">' + esc(t.nav.more) + '</div>' +
      '<div class="sp-mgrid">' + keys.map(function(k){ return '<button type="button" class="prow" data-go="' + k + '"><span class="mono n">' + (numOf(k) || '') + '</span><span class="cd l">' + esc(t.nav[k]) + '</span>' + (dotOn(k) ? '<i class="sp-mping"></i>' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="k" style="padding:16px 20px 8px">' + esc(t.off) + '</div><div class="sp-mgrid">' +
        (w.CUMusic ? '<button type="button" class="prow" data-go="radio">' + pic(IC.radio, 20) + '<span class="cd l">' + esc(t.radio) + '</span></button>' : '') +
        (arcadeOn() ? '<button type="button" class="prow" data-go="arcade">' + pic(IC.arcade, 20) + '<span class="cd l">' + esc(t.arcade) + '</span></button>' : '') +
        (guest() && onlineN() === '0' ? '' : '<button type="button" class="prow" data-act="online"><i class="sp-mdot"></i><span class="cd l">' + esc(onlineN()) + ' ' + esc(t.online) + '</span></button>') +
        (guest() ? '' : '<button type="button" class="prow" data-act="profile">' + pic('M24 22A8 8 0 1 0 23.9 22Z M8 42C10 33 16 29 24 29S38 33 40 42', 20) + '<span class="cd l">' + esc(t.prof) + '</span></button>') +
      '</div>' +
      (!guest() && (hot() || inPirateJob()) ? '<div style="padding:14px 20px"><button type="button" class="tog" role="switch" aria-checked="' + hot() + '" data-go="pirate"><span class="sw"><i></i></span><span>' + esc(t.pirate) + '</span></button></div>' : '') + '</div>';
    moreEl.hidden = false;
  }
  function closeMore(){ if(moreEl) moreEl.hidden = true; }

  /* ------------------------------------------------------------------ petits morceaux */
  function flap(str, base){ return '<span class="flp">' + String(str).split('').map(function(ch, i){ return '<i style="animation-delay:' + (base + i * .05).toFixed(2) + 's;width:' + (ch === ':' ? 8 : 15) + 'px' + (ch === ':' ? ';background:transparent' : '') + '">' + esc(ch) + '</i>'; }).join('') + '</span>'; }
  function hhmm(iso){ var t = new Date(iso); return pad(t.getHours()) + ':' + pad(t.getMinutes()); }
  function dayOf(iso){ try{ return new Intl.DateTimeFormat(L() === 'en' ? 'en-GB' : 'fr-FR', { weekday:'short', day:'numeric' }).format(new Date(iso)).toUpperCase(); }catch(e){ return ''; } }
  function cdStr(ms){ ms = Math.max(0, ms); var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); s = s % 60; return (h > 99 ? '99' : pad(h)) + ':' + pad(m) + ':' + pad(s); }
  function short(iso){ var ms = new Date(iso).getTime() - Date.now(); var h = Math.floor(ms / 3600000), m = Math.max(1, Math.round(ms % 3600000 / 60000)); return h ? h + ' h ' + pad(m) : m + ' min'; }
  function ttlHtml(n, title, sub, right){
    return '<div class="ttl sp-ttl2' + (n ? '' : ' no-n') + '">' + (n ? '<span class="q" aria-hidden="true">' + n + '</span>' : '') + '<h1 class="cd">' + esc(title) + '</h1>' + (sub ? '<div class="k sp-ttl-sub">' + sub + '</div>' : '') + (right ? '<div class="sp-ttl-r">' + right + '</div>' : '') + '</div>';
  }
  function seg(list, idx, attr, bad){
    return '<div class="seg" role="group" data-seg="' + attr + '"><span class="pill"></span>' + list.map(function(l, i){ return '<button type="button" aria-pressed="' + (i === idx) + '" data-' + attr + '="' + i + '">' + esc(l) + (bad && bad[i] ? '<em class="sp-segn">' + n99(bad[i]) + '</em>' : '') + '</button>'; }).join('') + '</div>';
  }
  // bouton à maintenir (prototype) : la jauge se remplit tant qu'on appuie ; au clavier, Entrée valide directement
  function holdBtn(actv, label, cls, done){
    return '<button type="button" class="hold' + (cls ? ' ' + cls : '') + '" data-act="' + esc(actv) + '" data-hold aria-label="' + esc(label) + '"><span class="f" style="width:' + (done ? 100 : 0) + '%"></span><span class="t">' + esc(label) + '</span></button>';
  }
  var HS = '.spx [data-hold], .sp-trade [data-take], #cuJobModal [data-j="accept"]';
  var hold = { el:null, p:0, iv:0, held:false };
  function holdFill(b, p){ var f = b.querySelector(':scope > .f'); if(f) f.style.width = (p * 100).toFixed(1) + '%'; else b.style.setProperty('--sp-p', p.toFixed(3)); }
  function holdDown(e){
    if(e.button || !on()) return;
    var b = e.target.closest && e.target.closest(HS); if(!b || b.disabled) return;
    if(b.hasAttribute('data-take') && b.getAttribute('aria-pressed') === 'true') return;   // arrêter une route : un clic suffit
    if(hold.el && hold.el !== b) holdFill(hold.el, 0);
    hold.el = b; hold.held = true; clearInterval(hold.iv); b.classList.add('is-holding');
    if(rm()){ hold.p = 1; } 
    hold.iv = setInterval(function(){
      hold.p = Math.max(0, Math.min(1, hold.p + (hold.held ? .03 : -.07))); holdFill(b, hold.p);
      if(hold.p >= 1){ clearInterval(hold.iv); hold.held = false; b.classList.remove('is-holding'); b.classList.add('is-done'); b.__armed = true; setTimeout(function(){ b.click(); setTimeout(function(){ hold.p = 0; if(b.isConnected){ b.classList.remove('is-done'); holdFill(b, 0); } }, 900); }, 60); }
      else if(hold.p <= 0 && !hold.held){ clearInterval(hold.iv); b.classList.remove('is-holding'); }
    }, 16);
  }
  function holdUp(){ hold.held = false; }
  // un clic de souris ne suffit pas : il faut maintenir (le clavier, lui, valide)
  function holdClick(e){
    var b = e.target.closest && e.target.closest(HS); if(!b || !on()) return;
    if(b.hasAttribute('data-take') && b.getAttribute('aria-pressed') === 'true') return;
    if(b.__armed){ b.__armed = false; return; }
    if(e.detail === 0) return;
    e.stopImmediatePropagation(); e.preventDefault();
  }

  // la pastille d'un segment glisse sous le bouton actif
  function pills(scope){
    [].forEach.call((scope || d).querySelectorAll('.spx .seg'), function(sg){
      var b = sg.querySelector('button[aria-pressed="true"]'), p = sg.querySelector('.pill'); if(!b || !p) return;
      p.style.width = b.offsetWidth + 'px'; p.style.transform = 'translateX(' + (b.offsetLeft - 3) + 'px)';
      [].forEach.call(sg.querySelectorAll('button'), function(x){ x.style.color = x === b ? 'var(--kon, #07080a)' : ''; });
    });
  }

  /* ================================================================== 01 · LE PONT */
  function jobsS(){ try{ return w.CUJobs && w.CUJobs.state ? w.CUJobs.state() : null; }catch(e){ return null; } }
  function orders(){ try{ return (clientOrdersCache || []).filter(function(o){ return ['delivered', 'cancelled'].indexOf(o.status) === -1; }); }catch(e){ return []; } }
  function itemsTxt(o){ return (o.items || []).map(function(it){ return it.name; }).slice(0, 3).join(', ') || '—'; }
  function shortId(id){ return 'CU-' + String(id || '').replace(/-/g, '').slice(0, 4).toUpperCase(); }
  function loadCourier(){
    var p = prof(); if(!me() || !p || !(p.is_courier || p.role === 'admin')) return;
    if(Date.now() - S.courAt < 120000) return; S.courAt = Date.now();
    try{ sb.rpc('my_courier_orders').then(function(r){ S.cour = ((r && r.data) || []).filter(function(o){ return ['accepted', 'purchased', 'in_transit', 'ready'].indexOf(o.status) !== -1; }); if(S.scr === 'pont') render(); }, function(){}); }catch(e){}
  }
  function myLiveJobs(){
    var js = jobsS(), uid = me(); if(!js || !uid) return [];
    return (js.jobs || []).filter(function(j){
      if(['open', 'full'].indexOf(j.status) === -1) return false;
      return j.poster_id === uid || j.cohost_id === uid || (js.myTakes && js.myTakes[j.id] && js.myTakes[j.id].status !== 'abandoned');
    });
  }
  // la mission : ce que je fais maintenant (route, job / event, course client), sinon ma commande, sinon le quai libre
  function mission(){
    var t = T(), r = w.CUSell && w.CUSell.active && w.CUSell.active();
    if(r){
      var end = (r.at || Date.now()) + (r.min || 0) * 60000;
      return { kind:'route', k:t.route.k, a:(r.from || r.origin || ''), b:r.place, eta:end, cdl:t.arr,
        steps:[[t.route.s1, (r.qty || '') + ' SCU ' + (r.code || ''), 2], [t.route.s2, '≈ ' + (r.min || '?') + ' min', 1], [t.route.s3, r.terminal || r.place, 0]],
        sys:[r.fromSys || '', r.via ? T().mp.gate : '', r.sys || ''], btn:t.route.go, act:'trade', btn2:t.route.done, act2:'routeDone', far:!!r.via };
    }
    var jl = myLiveJobs().filter(function(j){ return j.starts_at; }).sort(function(a, b){ return new Date(a.starts_at) - new Date(b.starts_at); });
    var jn = jl.find(function(j){ return new Date(j.starts_at).getTime() > Date.now() - 6 * 3600000; });
    if(jn){
      var started = new Date(jn.starts_at).getTime() < Date.now();
      return { kind:'job', cat:jn.category, k:(jn.category === 'event' ? t.job.ev : t.job.k) + ' ' + shortId(jn.id) + ' · ' + (started ? t.live : short(jn.starts_at)), a:jn.title, b:'', eta:new Date(jn.starts_at).getTime(), up:started, cdl:started ? t.since : t.start,
        steps:[[t.job.s1, (jn.taken || 0) + '/' + (jn.slots || 1), 2], [t.job.s2, jn.location || (jn.system || ''), started ? 2 : 1], [t.job.s3, hhmm(jn.starts_at), started ? 1 : 0]],
        sys:[jn.system && jn.system !== 'Any' ? jn.system : '', '', ''], btn:t.job.go, act:'job:' + jn.id, far:jn.system === 'Pyro', pirate:jn.is_pirate, kin:w.CULook && w.CULook.kin && w.CULook.kin(jn) };
    }
    var co = (S.cour || [])[0];
    if(co){
      var ix = ['accepted', 'purchased', 'in_transit', 'ready'].indexOf(co.status);
      return { kind:'courier', k:t.cour.k + ' ' + shortId(co.id) + ' · ' + (t.cour.s[co.status] || co.status), a:itemsTxt(co), b:co.destination_system || '', eta:0,
        steps:[[t.cour.s.accepted, '', ix >= 1 ? 2 : 1], [t.cour.s.in_transit, co.destination_system || '', ix >= 2 ? (ix >= 3 ? 2 : 1) : 0], [t.cour.s.ready, '', ix >= 3 ? 1 : 0]],
        sys:['', '', co.destination_system || ''], btn:t.ord.go, act:'courier', far:co.destination_system === 'Pyro' };
    }
    var o = orders()[0];
    if(o){
      var oi = ['pending', 'accepted', 'purchased', 'in_transit', 'ready'].indexOf(o.status);
      return { kind:'order', k:t.ord.k + ' ' + shortId(o.id) + ' · ' + (t.ord.s[o.status] || o.status), a:itemsTxt(o), b:o.destination_system || '', eta:0,
        steps:[[t.ord.s1, hhmm(o.created_at), 2], [t.ord.s2, t.ord.s[o.status] || '', oi >= 1 ? (oi >= 3 ? 2 : 1) : 0], [t.ord.s3, o.destination_system || '', oi >= 3 ? 1 : 0]],
        sys:['', '', o.destination_system || ''], btn:t.ord.go, act:'orders', far:o.destination_system === 'Pyro' };
    }
    return null;
  }
  function holoRoute(m){
    var red = m && m.far;
    return '<div class="sp-holo" aria-hidden="true"><svg viewBox="0 0 520 240" preserveAspectRatio="xMidYMid meet">' +
      '<path d="M40 190 C 150 40, 260 40, 300 130 S 430 230, 500 80" fill="none" stroke="rgb(var(--kw, 236 232 225) / .14)" stroke-width="2"></path>' +
      '<path class="route-dash" d="M40 190 C 150 40, 260 40, 300 130 S 430 230, 500 80" fill="none" stroke="var(--a)" stroke-width="2"></path>' +
      '<circle cx="40" cy="190" r="22" fill="none" stroke="rgb(var(--kw, 236 232 225) / .3)"></circle><circle cx="40" cy="190" r="6" fill="var(--kink, #ece8e1)"></circle>' +
      '<g class="gate"><circle cx="300" cy="130" r="20" fill="none" stroke="var(--a)" stroke-width="2" stroke-dasharray="10 6"></circle></g><circle cx="300" cy="130" r="5" fill="var(--a)"></circle>' +
      '<circle cx="500" cy="80" r="26" fill="none" stroke="' + (red ? 'var(--red)' : 'var(--a)') + '" stroke-opacity=".5"></circle><circle cx="500" cy="80" r="7" fill="none" stroke="' + (red ? 'var(--red)' : 'var(--a)') + '" stroke-width="2.5"></circle>' +
      '</svg><span class="ship"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M16 8L0 15L4 8L0 1Z" fill="var(--kink, #ece8e1)"></path></svg></span>' +
      (m ? '<span class="mono sp-hl" style="left:4%;top:86%">' + esc((m.sys[0] || T().mp.dep).toUpperCase()) + '</span><span class="mono sp-hl" style="left:53%;top:66%;color:var(--a)">' + esc((m.sys[1] || T().mp.jump).toUpperCase()) + '</span>' +
        '<span class="mono sp-hl" style="left:84%;top:40%;color:' + (red ? 'var(--red)' : 'var(--a)') + '">' + esc((m.sys[2] || m.b || T().mp.arr).toUpperCase()) + '</span>' : '') + '</div>';
  }
  function idleHtml(){
    var t = T();
    return '<section class="plate hot lk sp-mission" style="grid-column:span 12">' +
      '<div class="sp-mc"><span class="k" style="display:flex;align-items:center;gap:8px"><span class="lamp"></span>' + esc(t.idle.k) + '</span>' +
      '<h1 class="cd" style="margin:0;font-size:72px">' + esc(t.idle.t) + ' <span class="acc" style="text-shadow:var(--glow)">' + esc(t.idle.a) + '</span></h1>' +
      '<div style="font-size:16px;color:var(--ink2);max-width:46ch;line-height:1.5">' + esc(t.idle.s) + '</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:auto"><button type="button" class="btn p" data-act="go:trade">' + esc(t.idle.trade) + ' ' + ARR + '</button><button type="button" class="btn s" data-act="go:jobs">' + esc(t.idle.jobs) + '</button><button type="button" class="btn s" data-act="order">' + esc(t.idle.order) + '</button></div></div>' +
      '<div class="sp-mr sp-idle" aria-hidden="true"><div class="radar"><i class="sweep"></i><b style="left:66%;top:28%"></b><b style="left:30%;top:62%;animation-delay:.9s"></b><b style="left:74%;top:70%;animation-delay:1.4s"></b></div>' +
        '<span class="mono sp-hl" style="left:10%;top:16%">STANTON</span><span class="mono sp-hl" style="left:70%;top:20%;color:var(--red)">PYRO</span><span class="mono sp-hl" style="left:60%;top:84%">NYX</span></div></section>';
  }
  function nextHolo(nx){
    var a = nx ? String(nx.act) : '', j = /^job:/.test(a) ? ((jobsS() || {}).jobs || []).find(function(x){ return a === 'job:' + x.id; }) : null;
    return j ? JOB_HO[j.category] || 'globe' : /refin/.test(a) ? 'crystal' : /order|courier/.test(a) ? 'crate' : 'globe';
  }
  function missionHtml(m){
    if(!m) return idleHtml();
    var t = T(), etaTxt = m.eta ? cdStr(m.up ? Date.now() - m.eta : m.eta - Date.now()) : '';
    return '<section class="plate hot lk sp-mission" style="grid-column:span 12">' +
      '<div class="sp-mc"><span class="k" style="display:flex;align-items:center;gap:8px"><span class="lamp"></span>' + esc(m.k) + (m.kin ? m.kin.html : '') + '</span>' +
      '<h1 class="cd" style="margin:0;font-size:' + (String(m.a).length > 22 ? 52 : 72) + 'px">' + esc(m.a) + (m.b ? ' <span class="acc" style="text-shadow:var(--glow)">→ ' + esc(m.b) + '</span>' : '') + '</h1>' +
      (m.eta ? '<div style="display:flex;align-items:center;gap:14px;margin-top:4px"><span class="k">' + esc(m.cdl) + '</span><span data-sp-cd="' + m.eta + '"' + (m.up ? ' data-up="1"' : '') + '>' + flap(etaTxt, .1) + '</span></div>' : '') +
      '<div class="sp-steps">' + m.steps.map(function(s, i){
        var c = s[2] === 2 ? 'var(--ink)' : s[2] === 1 ? 'var(--a)' : 'var(--line2)';
        return '<div style="border-top:3px solid ' + c + ';padding-top:8px"><div class="cd' + (s[2] === 1 ? ' acc' : '') + '" style="font-size:17px' + (s[2] === 0 ? ';color:var(--mute)' : '') + '">' + pad(i + 1) + ' ' + esc(s[0]) + '</div><div class="mono" style="font-size:11px;color:' + (s[2] === 0 ? 'var(--faint)' : 'var(--mute)') + '">' + esc(s[1]) + '</div></div>';
      }).join('') + '</div></div>' +
      '<div class="sp-mr" data-holo="' + (m.kind === 'job' ? JOB_HO[m.cat] || 'ship' : 'hauler') + '">' + holoRoute(m) + '<i class="sp-knob" aria-hidden="true"></i><div class="sp-mb">' + (m.btn2 ? '<button type="button" class="btn s sm" data-act="' + m.act2 + '">' + esc(m.btn2) + '</button>' : '') + '<button type="button" class="btn s sm" data-act="' + m.act + '">' + esc(m.btn) + ' ' + ARR + '</button></div></div></section>';
  }
  // messages non lus reçus de joueurs (messages directs) : une petite requête, au plus une fois par minute
  var unr = { at:0, rows:[], other:0 };
  function loadUnread(){
    // relu tout de suite dès que la liste des non-lus change, sinon au plus une fois par minute
    var sig = ''; try{ sig = Object.keys(msgUnreadSets).map(function(c){ return Array.from(msgUnreadSets[c]).join(); }).join('|'); }catch(e){}
    if(!me() || (sig === unr.sig && Date.now() - unr.at < 60000)) return; unr.at = Date.now(); unr.sig = sig;
    var ids = [], other = 0;
    try{ ids = Array.from(msgUnreadSets.direct_message || []); other = unreadN() - ids.length; }catch(e){}
    unr.other = other;
    if(!ids.length){ unr.rows = []; return; }
    try{
      sb.from('direct_messages').select('id,sender_id,content,created_at').in('id', ids.slice(0, 30)).order('created_at', { ascending:false }).then(function(r){
        var rows = (r && r.data) || [], by = {};
        rows.forEach(function(m){ if(!by[m.sender_id]) by[m.sender_id] = { uid:m.sender_id, n:0, last:m }; by[m.sender_id].n++; });
        var list = Object.keys(by).map(function(k){ return by[k]; });
        if(!list.length){ unr.rows = []; return; }
        sb.from('profiles').select('id,rsi_handle,discord_username').in('id', list.map(function(x){ return x.uid; })).then(function(pr){
          var pm = {}; ((pr && pr.data) || []).forEach(function(x){ pm[x.id] = x.rsi_handle || x.discord_username || '—'; });
          list.forEach(function(x){ x.name = pm[x.uid] || '—'; });
          unr.rows = list; if(S.scr === 'pont') render();
        }, function(){});
      }, function(){});
    }catch(e){}
  }
  function departures(){
    var t = T(), out = [], js = jobsS(), now = Date.now();
    // raffinerie : les timers en cours, prêts en premier
    try{ (w.CURefinery ? w.CURefinery.list() : []).forEach(function(r){
      var end = new Date(r.ends_at).getTime(), ready = end <= now;
      out.push({ w:ready ? 0 : 2, at:end, time:hhmm(r.ends_at), bay:'RAF', dest:(r.material || '—') + (r.location ? ' · ' + r.location : ''), type:t.types.refinery, icon:IC.refinery, t:r.material || '—', s:r.location || t.types.refinery, wh:ready ? t.st.ready : short(r.ends_at), hot:ready,
        stc:ready ? 'st board' : 'st ok', st:ready ? t.st.ready : t.rfIn.replace('{t}', short(r.ends_at)).toUpperCase(), act:'go:refinery' });
    }); }catch(e){}
    // jobs et events auxquels je participe (ou que j'organise)
    myLiveJobs().forEach(function(j){
      var at = j.starts_at ? new Date(j.starts_at).getTime() : now + 864e5, soon = at - now < 3600000 && at > now, started = at <= now;
      out.push({ w:started ? 0 : soon ? 1 : 2, at:at, time:j.starts_at ? hhmm(j.starts_at) : '--:--', bay:(j.system && j.system !== 'Any' ? j.system : '—').slice(0, 3).toUpperCase(), dest:j.title,
        type:j.category === 'event' ? t.types.event : t.types.job, icon:JOB_IC[j.category] || 'gate', t:j.title, s:[j.category === 'event' ? t.types.event : t.types.job, j.location || (j.system !== 'Any' ? j.system : '')].filter(Boolean).join(' · '), wh:started ? t.st.run : j.starts_at ? short(j.starts_at) : '', hot:started || soon,
        stc:j.is_pirate ? 'st red' : started ? 'st board' : soon ? 'st board' : 'st ok', st:j.is_pirate ? t.jb.pirate.toUpperCase() : started ? t.st.run : soon ? t.st.board : t.st.ok, act:'job:' + j.id, kin:w.CULook && w.CULook.kin && w.CULook.kin(j) });
    });
    // messages non lus reçus de joueurs
    unr.rows.forEach(function(x){
      out.push({ w:1, at:new Date(x.last.created_at).getTime(), time:hhmm(x.last.created_at), bay:'MSG', dest:x.name + (x.n > 1 ? ' · ' + x.n : '') + ' — ' + String(x.last.content || '').slice(0, 60), type:t.types.msg, icon:IC.msg, t:x.name, s:String(x.last.content || ''), wh:hhmm(x.last.created_at), n:x.n, stc:'st board', st:t.st.unread, act:'msg:' + x.uid });
    });
    if(unr.other) out.push({ w:1, at:now, time:hhmm(new Date()), bay:'MSG', dest:pl(t.unreadN, unr.other), type:t.types.msg, icon:IC.msg, t:pl(t.unreadN, unr.other), s:t.reqS, wh:'', n:unr.other, stc:'st board', st:t.st.unread, act:'msg' });
    return out.sort(function(a, b){ return a.w - b.w || a.at - b.at; }).slice(0, 8);
  }
  function nextDeparture(){
    return myLiveJobs().filter(function(j){ return j.starts_at && new Date(j.starts_at).getTime() > Date.now(); }).sort(function(a, b){ return new Date(a.starts_at) - new Date(b.starts_at); })[0] || null;
  }
  function nextAction(){
    var t = T(), out = [];
    try{ (w.CUJobs && w.CUJobs.mine ? w.CUJobs.mine() : []).filter(function(i){ return i.state === 'todo'; }).forEach(function(i){
      out.push({ w:3, k:t.next, t:i.j.title, s:i.pend ? pl(t.pr.review, i.pend) : i.act === 'resend' ? t.pr.resend : t.pr.send, act:'job:' + i.j.id, b:T().open }); }); }catch(e){}
    orders().forEach(function(o){
      if(o.status === 'ready' || o.status === 'in_transit') out.push({ w:o.status === 'ready' ? 3 : 2, t:itemsTxt(o), s:o.status === 'ready' ? t.pr.ready : t.pr.transit, act:'orders', b:t.ord.go });
    });
    myLiveJobs().filter(function(j){ return j.starts_at && new Date(j.starts_at).getTime() > Date.now() && new Date(j.starts_at).getTime() < Date.now() + 86400000; }).forEach(function(j){
      out.push({ w:2, t:j.title, s:t.pr.evSoon.replace('{t}', short(j.starts_at)), act:'job:' + j.id, b:t.job.go });
    });
    try{ if(w.CURefinery) w.CURefinery.prio(L()).forEach(function(r){ if(r.rf && r.rf.ready || r.ready) out.push({ w:3, t:r.t, s:t.pr.rfS + (r.loc ? ' · ' + r.loc : ''), act:'go:refinery', b:t.open }); }); }catch(e){}
    out.sort(function(a, b){ return b.w - a.w; });
    return out[0] || null;
  }
  /* ---------------------------------------------------------------- le même dashboard, pensé pour le pouce (téléphone et overlay compact)
     ordre : ce qu'on attend de toi, ta mission, tes tâches, tes commandes, l'ordre du jour, l'activité. Rien n'est répété d'un bloc à l'autre. */
  function pontMob(){
    var t = T(), m = mission(), nx = nextAction(), same = !!(nx && m && nx.act === m.act), todo = nx && nx.w === 3 && !same ? nx : null;
    var deps = departures().filter(function(x){ return !(m && x.act === m.act) && !(todo && x.act === todo.act); }), all = S.depAll || deps.length <= 4;
    return '<div class="scr sp-mob">' +
      (todo ? '<button type="button" class="sp-mtodo" data-act="' + todo.act + '"><span><b class="cd">' + esc(todo.s) + '</b><small>' + esc(todo.t) + '</small></span>' + ARR + '</button>' : '') +
      (m ? heroMob(m, same && nx.w === 3 ? nx : null) : idleMob()) +
      (deps.length ? '<section class="plate sp-mtasks"><header><h2 class="cd">' + esc(t.dep) + '</h2>' + (deps.length > 4 ? '<button type="button" data-act="depAll" aria-expanded="' + !!all + '">' + (all ? esc(t.less) : esc(t.more) + '<em>(' + deps.length + ')</em>') + '</button>' : '') + '</header>' +
        (all ? deps : deps.slice(0, 4)).map(function(x){
          return '<button type="button" class="sp-mrow' + (x.kin ? ' is-org" style="' + x.kin.css + '" title="' + esc(x.kin.n) : '') + '" data-act="' + x.act + '"><span class="ic">' + pic(x.icon, 22) + '</span>' +
            '<span class="tx"><b>' + (x.kin ? '<i class="cu-od" aria-hidden="true"></i>' : '') + esc(x.t) + '</b><small>' + esc(x.s) + '</small></span>' +
            '<span class="wh' + (x.hot ? ' is-hot' : '') + '">' + esc(x.wh) + (x.n ? '<em aria-label="' + esc(t.st.unread) + '">' + n99(x.n) + '</em>' : '') + '</span></button>'; }).join('') + '</section>' : '') +
      (orders().length ? '<section class="plate sp-legacy-orders sp-mord"><h2 class="cd">' + esc(t.orders) + '</h2><div data-sp-slot="orders"></div></section>' : '') +
      (w.CUOrg && w.CUOrg.brief ? w.CUOrg.brief() : '') +
      '<section class="sp-actw"><div data-sp-keep="act"></div></section></div>';
  }
  function heroMob(m, nx){
    var t = T(), ix = 0; m.steps.forEach(function(x, i){ if(x[2] === 1) ix = i; }); if(m.steps.every(function(x){ return x[2] === 2; })) ix = m.steps.length - 1;
    var st = m.steps[ix], go = nx ? nx.act : m.act;
    return '<section class="plate hot sp-mhero" data-act="' + m.act + '">' +
      '<div class="k"><span class="lamp"></span><span>' + esc(m.eta && !m.up ? m.k.split(' · ')[0] : m.k) + '</span>' + (m.kin ? m.kin.html : '') + '</div>' +
      '<h1 class="cd">' + esc(m.a) + (m.b ? ' <span class="acc">→ ' + esc(m.b) + '</span>' : '') + '</h1>' +
      (m.eta ? '<div class="sp-mcd"><small>' + esc(m.cdl) + '</small><span data-sp-cd="' + m.eta + '"' + (m.up ? ' data-up="1"' : '') + '>' + flap(cdStr(m.up ? Date.now() - m.eta : m.eta - Date.now()), .1) + '</span></div>' : '') +
      '<div class="sp-mst"><span class="bar" role="img" aria-label="' + esc(t.step.replace('{n}', ix + 1).replace('{m}', m.steps.length)) + '">' + m.steps.map(function(x){ return '<i class="s' + x[2] + '"></i>'; }).join('') + '</span>' +
        '<span class="lb"><b>' + esc(st[0]) + '</b>' + (st[1] ? '<span>' + esc(st[1]) + '</span>' : '') + '</span></div>' +
      '<div class="sp-mgo"><button type="button" class="btn p" data-act="' + go + '">' + esc(nx ? nx.s : m.btn) + ' ' + ARR + '</button>' + (m.btn2 ? '<button type="button" class="btn s" data-act="' + m.act2 + '">' + esc(m.btn2) + '</button>' : '') + '</div></section>';
  }
  function idleMob(){
    var t = T().idle;
    return '<section class="plate hot sp-mhero is-idle"><div class="k"><span class="lamp"></span><span>' + esc(t.k) + '</span></div><h1 class="cd">' + esc(t.t) + ' <span class="acc">' + esc(t.a) + '</span></h1><p>' + esc(t.s) + '</p>' +
      '<div class="sp-mgo"><button type="button" class="btn p" data-act="go:trade">' + esc(t.trade) + ' ' + ARR + '</button></div><div class="sp-mgo"><button type="button" class="btn s" data-act="go:jobs">' + esc(t.jobs) + '</button><button type="button" class="btn s" data-act="order">' + esc(t.order) + '</button></div></section>';
  }
  function pontHtml(){
    if(mobile()) return pontMob();
    var t = T(), m = mission(), deps = departures(), nx = nextAction();
    var tz = ''; try{ tz = new Intl.DateTimeFormat('fr-FR', { timeZoneName:'short' }).formatToParts(new Date()).filter(function(p){ return p.type === 'timeZoneName'; })[0].value; }catch(e){}
    var html = '<div class="scr sp-grid">' + missionHtml(m) + (w.CUOrg && w.CUOrg.brief ? w.CUOrg.brief() : '') +
      '<section class="plate" style="grid-column:span 8;padding-bottom:6px"><div style="display:flex;align-items:center;gap:14px;padding:20px 18px 14px"><span class="cd" style="font-size:26px">' + esc(t.dep) + '</span><span class="sp-tape" data-holo="tape" aria-hidden="true"></span><span class="mono" style="margin-left:auto;font-size:13px;color:var(--mute)" data-sp-clock>' + hhmm(new Date()) + ' ' + esc(tz) + '</span></div>' +
      (deps.length ? deps.map(function(r, i){
        return '<div class="dep' + (r.kin ? ' is-org" style="' + r.kin.css + '" title="' + esc(r.kin.n) : '') + '" role="button" tabindex="0" data-act="' + r.act + '">' + flap(r.time, .3 + i * .08) + '<span class="mono" style="font-size:13px;color:var(--mute)">' + esc(r.bay) + '</span>' +
          '<span class="cd" style="font-size:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (r.kin ? '<i class="cu-od" aria-hidden="true"></i>' : '') + esc(r.dest) + '</span>' +
          '<span style="display:flex;align-items:center;gap:8px;font-size:14px;color:var(--ink2)">' + pic(r.icon, 20) + esc(r.type) + '</span><span><span class="' + r.stc + '"><b></b>' + esc(r.st) + '</span></span></div>';
      }).join('') : '<div class="dep" style="cursor:default;grid-template-columns:1fr auto"><span style="color:var(--mute)">' + esc(t.depNone) + '</span><button type="button" class="qk" data-act="go:jobs">' + esc(t.depPost) + '</button></div>') + '</section>' +
      '<section style="grid-column:span 4;display:flex"><div class="sp-next" data-holo="' + nextHolo(nx) + '">' +
        '<span class="mono" style="font-size:11px;letter-spacing:.16em;font-weight:700">' + esc(t.next.toUpperCase()) + '</span>' +
        (nx ? '<div class="cd" style="font-size:38px">' + esc(nx.t) + '</div><div style="font-size:15px;font-weight:500">' + esc(nx.s) + '</div>' + holdBtn(nx.act, nx.b, '')
          : (function(){ var nd = nextDeparture();
              return '<div class="cd" style="font-size:38px">' + esc(t.nextNone) + '</div><div style="font-size:15px;font-weight:500">' + esc(nd ? t.nextIn.replace('{t}', nd.title + ' · ' + short(nd.starts_at)) : t.nextNoneS) + '</div>' +
                holdBtn(nd ? 'job:' + nd.id : 'go:jobs', nd ? t.nextGo : t.nextJobs, ''); })()) +
      '</div></section>' +
      (orders().length ? '<section class="plate sp-legacy-orders" style="grid-column:span 12;padding:20px 22px"><div class="cd" style="font-size:26px;margin-bottom:16px">' + esc(t.orders) + '</div><div data-sp-slot="orders"></div></section>' : '') +
      '<section class="sp-actw" style="grid-column:span 12"><div data-sp-keep="act"></div></section>' +
      '</div>';
    return html;
  }
  // les cartes de commande du site (avec leurs actions) sont déplacées dans le pont
  function slotOrders(){
    var slot = main && main.querySelector('[data-sp-slot="orders"]'), box = $('clientCurrentOrders');
    if(slot && box && box.parentNode !== slot){ slot.appendChild(box); }
  }
  function restoreOrders(){
    var box = $('clientCurrentOrders'), home = $('clientTabDeliveries');
    if(box && home && box.parentNode !== home){ var ref = $('clientOrderAgain'); home.insertBefore(box, ref || null); }
  }

  /* ================================================================== 02 · MARKET */
  function mkData(){
    var seg = S.mkSeg, list = [], sellers = {};
    try{
      if(seg === 0){ list = marketplaceFeedCache || []; sellers = marketplaceSellerMapCache || {}; }
      else if(seg === 1){ list = (myOpenRequestsCache || []).concat(resourceRequestsFeedCache || []); sellers = Object.assign({}, resourceRequestsSellerMapCache || {}, resourceRequestsShopMapCache || {}); if(me()) sellers[me()] = prof() || {}; }
      else { list = blueprintsFeedCache || []; sellers = blueprintsSellerMapCache || {}; }
    }catch(e){}
    return { list:list, sellers:sellers };
  }
  var mkLoaded = [false, false, false];
  function mkEnsure(){
    var seg = S.mkSeg, fn = ['loadMarketplaceFeed', 'loadResourceRequestsFeed', 'loadBlueprintsFeed'][seg];
    if(mkLoaded[seg]) return;
    mkLoaded[seg] = true;
    var dt = mkData();
    if(!dt.list.length) call(fn);
  }
  /* pastille du Market : les annonces arrivées depuis la dernière visite portent « Nouveau » le temps de la visite,
     et ouvrir le Market suffit à éteindre la pastille (avant, il fallait survoler chaque annonce une à une : elle ne s'éteignait jamais) */
  var freshIds = {}, seenT = 0, seenFor = null;
  function seen(o){
    var cats = [];
    if(o === 'market'){ cats = ['client_new_listing', 'client_resources']; try{ var f = w.CU_UNREAD && w.CU_UNREAD.fresh; if(f) cats.forEach(function(c){ f[c].forEach(function(id){ freshIds[id] = 1; }); }); }catch(e){} }
    else freshIds = {};
    if(o === 'pont') cats = ['client_orders'];
    else if(!o && cur() === 'jobs' && d.querySelector('#courierPendingPane')) cats = ['courier_pending'];
    if(!cats.some(cntOf)){ if(seenFor !== o){ clearTimeout(seenT); seenT = 0; } seenFor = o; return; }
    if(seenFor === o && seenT) return;
    clearTimeout(seenT); seenFor = o;
    seenT = setTimeout(function(){
      seenT = 0; if(d.hidden || S.scr !== o) return;
      if(o === null && !vis('courierPendingPane')) return;
      cats.filter(cntOf).forEach(function(c){ call('markCategoryRead', c); });
    }, 2500);
  }
  function mkHtml(){
    var t = T(), dt = mkData(), q = S.mkQ.toLowerCase().trim();
    var groups = {}, all = dt.list;
    all.forEach(function(x){ var g = catGroup(x.category_id); var k = g ? g.key : 'misc'; groups[k] = (groups[k] || 0) + 1; });
    var list = all.filter(function(x){ var g = catGroup(x.category_id); if(S.mkCat && (g ? g.key : 'misc') !== S.mkCat) return false; return !q || String(x.item_name || '').toLowerCase().indexOf(q) !== -1; });
    var gl = []; try{ gl = ITEM_CATEGORY_GROUPS.filter(function(g){ return groups[g.key]; }); }catch(e){}
    var right = seg(t.mk.segs, S.mkSeg, 'mkseg');
    var html = '<div class="scr" style="padding:28px 0;display:flex;flex-direction:column;gap:22px">' +
      ttlHtml(numOf('market'), t.nav.market, esc(all.length === 1 ? t.mk.k1 : t.mk.k.replace('{n}', num(all.length))), right) +
      '<div class="sp-mk"><aside style="display:flex;flex-direction:column;gap:4px"><span class="k" style="padding:0 12px 8px">' + esc(t.mk.man) + '</span>' +
        '<button type="button" class="chip' + (!S.mkCat ? ' on' : '') + '" data-mkcat="">' + pic('cargo', 20) + esc(t.mk.all) + '<span class="c">' + all.length + '</span></button>' +
        gl.map(function(g){ return '<button type="button" class="chip' + (S.mkCat === g.key ? ' on' : '') + '" data-mkcat="' + g.key + '">' + pic(GROUP_IC[g.key] || 'cargo', 20) + esc(L() === 'en' ? g.en : g.fr) + '<span class="c">' + groups[g.key] + '</span></button>'; }).join('') +
        '<div style="display:flex;flex-direction:column;gap:8px;margin-top:18px">' + (S.mkSeg === 1 ? '<button type="button" class="btn p sm" data-act="want">' + esc(t.mk.want) + '</button>' : '<button type="button" class="btn p sm" data-act="sell">' + esc(t.mk.sell) + '</button><button type="button" class="btn s sm" data-act="want">' + esc(t.mk.want) + '</button>') + '</div>' +
      '</aside><div style="display:flex;flex-direction:column;gap:18px;min-width:0">' +
        '<label class="srch">' + pic('search', 18) + '<input type="search" data-mkq placeholder="' + esc(t.mk.search) + '" value="' + esc(S.mkQ) + '" autocomplete="off"></label>' +
        (list.length ? '<div class="sp-crates">' + list.slice(0, 120).map(function(x){ return crate(x, dt.sellers); }).join('') + '</div>' : '<div class="plate" style="padding:40px;color:var(--mute)">' + esc(t.mk.none) + '</div>') +
      '</div></div></div>';
    return html;
  }
  function priceTxt(x, kind){
    var p = kind === 'bp' && x.price == null ? (x.price_turnkey || x.price_client_mats) : x.price;
    return !p && kind !== 'item' ? T().mk.nego : num(p) + ' aUEC';
  }
  function crate(x, sellers, k){   // k : type imposé (page d'un joueur), sinon l'onglet du Market
    var t = T(), s = (sellers && sellers[x.seller_id]) || {}, pyro = s.location_system === 'Pyro', name = s.shop_name || (s.rsi_handle || s.discord_username || '');
    var kind = k || (S.mkSeg === 1 ? 'want' : kind === 'bp' ? 'bp' : 'item'), lot = kind === 'want' || (k === 'item' && (x.quantity > 1 || x.is_stock));
    return '<button type="button" class="crate lk" data-crate="' + esc(x.id) + '" data-kind="' + kind + '" aria-label="' + esc(x.item_name) + '">' +
      '<span class="vis" data-holo="' + holoOf(x) + '">' + (freshIds[x.id] && x.seller_id !== me() ? '<span class="sp-fresh">' + esc(t.mk.fresh) + '</span>' : '') + (pyro ? '<span class="st red" style="position:absolute;right:10px;top:10px;font-size:10px;padding:3px 7px;z-index:2">PYRO</span>' : '') +
        (lot ? '<span class="st ok" style="position:absolute;left:10px;top:10px;font-size:10px;padding:3px 7px;z-index:2">×' + (x.quantity || 1) + '</span>' : '') +
        (x.photo_url ? '<img src="' + esc(x.photo_url) + '" alt="" loading="lazy">' : pic(kind === 'bp' ? 'bp' : catIc(x.category_id), 76)) + '</span>' +
      '<span class="bod"><span class="cd" style="font-size:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(x.item_name) + '</span>' +
        (name ? '<span class="mono" style="font-size:11px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(name) + '</span>' : '') +
        '<span style="display:flex;align-items:baseline;justify-content:space-between;margin-top:6px;gap:8px"><span class="mono" style="font-size:18px;font-weight:700;color:var(--a);white-space:nowrap">' + esc(priceTxt(x, kind)) + '</span><span class="see' + (kind === 'want' && x.seller_id === me() ? ' own' : '') + '">' + esc(kind !== 'want' ? t.mk.see : x.seller_id === me() ? t.dr.del : t.mk.have) + '</span></span></span></button>';
  }
  /* supprimer une de ses publications : la confirmation et l'écriture restent dans cu-app.js, qui répond true si c'est fait */
  async function removeOwn(id, fn){
    var ok = false; try{ ok = await w[fn](id); }catch(e){ console.error(e); }
    if(!ok) return;
    closeDrawer();
    if(w.CUProfile){ var c = w.CUProfile.data(me()); if(c && c.lists) Object.keys(c.lists).forEach(function(k){ c.lists[k] = c.lists[k].filter(function(x){ return x.id !== id; }); c.stats[{ listings:'listings', blueprints:'bps', requests:'req' }[k]] = c.lists[k].length; }); w.CUProfile.render(); }
    render();
  }
  function coReq(){ var c = S.scr === 'co' && w.CUProfile ? w.CUProfile.data(coId()) : null; return (c && c.lists && c.lists.requests) || []; }
  function openCrate(id, kind){
    if(kind === 'want'){
      var r = null; try{ r = (myOpenRequestsCache || []).concat(resourceRequestsFeedCache || [], coReq()).find(function(x){ return x.id === id; }); }catch(e){}
      if(!r) return;
      if(r.seller_id === me()){ removeOwn(id, 'deleteResourceRequest'); return; }   // la mienne : on la retire, on ne se fait pas d'offre
      if(guest()){ call('needLogin', 'offer'); return; }
      var b = d.createElement('button'); b.dataset.requestId = r.id; b.dataset.itemName = r.item_name; b.dataset.qty = r.quantity; b.dataset.sellerId = r.seller_id;
      call('openResourceOfferModal', b); return;
    }
    if(openDrawer(id)) return;
    if(typeof w.openListingById === 'function') w.openListingById(id, kind === 'bp' ? 'blueprint' : 'listing'); else call('openListingDetail', id);
  }

  /* ================================================================== 03 · JOBS */
  var JCATS = ['event', 'bounty', 'crew', 'taxi', 'escort', 'cargo', 'mining', 'salvage', 'rescue', 'other'];
  // appel à l'aide : toujours à portée de main en tête de Jobs
  function sosBtn(){ return w.CURescue ? '<button type="button" class="btn s sp-sos" data-act="sos" title="' + (L() === 'en' ? 'I\'m down: call for a rescue' : 'Je suis à terre : appeler les secours') + '">' + pic('rescue', 18) + 'SOS</button>' : ''; }
  function todoN(){ try{ return w.CUJobs.mine().filter(function(i){ return i.state === 'todo'; }).length; }catch(e){ return 0; } }
  function jobsHtml(){
    var t = T(), js = jobsS(), CJ = w.CUJobs;
    var catLbl = function(c){ try{ return (L() === 'en' ? { event:'Event', bounty:'Bounty', crew:'Crew', taxi:'Taxi', escort:'Escort', cargo:'Supply', mining:'Mining', salvage:'Salvage', rescue:'Rescue', other:'Other' } : { event:'Event', bounty:'Prime', crew:'Équipage', taxi:'Taxi', escort:'Escorte', cargo:'Ravitaillement', mining:'Minage', salvage:'Salvage', rescue:'Secourisme', other:'Autre' })[c]; }catch(e){ return c; } };
    var all = ((js && js.jobs) || []).filter(function(j){ return (j.status === 'open' || j.status === 'full') && !(w.CURescue && w.CURescue.stale(j)); });
    var list = all.filter(function(j){ return !S.jtype || j.category === S.jtype; }).sort(function(a, b){
      var x0 = (b.category === 'rescue') - (a.category === 'rescue'); if(x0) return x0;   /* un pilote à terre passe devant */ var x = a.starts_at ? new Date(a.starts_at).getTime() : 9e15, y = b.starts_at ? new Date(b.starts_at).getTime() : 9e15; return x - y; });
    var counts = {}; all.forEach(function(j){ counts[j.category] = (counts[j.category] || 0) + 1; });
    var uid = me();
    var html = '<div class="scr sp-jobs2">' +
      ttlHtml(numOf('jobs'), t.nav.jobs, esc(t.jb.k), sosBtn() + '<button type="button" class="btn p" data-act="postJob">' + esc(t.jb.post) + ' ' + ARR + '</button>') +
      '<div class="sp-jbar">' + seg(t.jb.tabs, 0, 'jtab', [0, cntOf('courier_pending'), todoN()]) +
      '<div class="sp-jchips"><button type="button" class="chip' + (!S.jtype ? ' on' : '') + '" data-jtype="">' + esc(t.jb.all) + '<span class="c">' + all.length + '</span></button>' +
        JCATS.filter(function(c){ return counts[c]; }).map(function(c){ return '<button type="button" class="chip' + (S.jtype === c ? ' on' : '') + '" data-jtype="' + c + '">' + pic(JOB_IC[c], 18) + esc(catLbl(c)) + '<span class="c">' + counts[c] + '</span></button>'; }).join('') + '</div></div>' +
      '<div class="sp-jlist">' + (list.length ? list.map(function(j, n){
        var taken = j.taken || 0, slots = j.slots || 1, red = j.is_pirate || j.system === 'Pyro';
        var take = js && js.myTakes ? js.myTakes[j.id] : null, aboard = !!(take && take.status !== 'abandoned'), mine = j.poster_id === uid || j.cohost_id === uid;
        var pct = Math.min(100, Math.round(taken / slots * 100));
        var cta;
        if(mine) cta = '<button type="button" class="btn s sp-jcta" data-job="' + esc(j.id) + '">' + esc(t.jb.mine) + '</button>';
        else if(aboard) cta = '<span class="sp-jin">' + pic('check', 16) + esc(t.jb.in) + '</span>';
        else if(j.status === 'full') cta = '<span class="sp-jin is-full">' + esc(t.jb.full) + '</span>';
        else if(guest() || !CJ || !CJ.canJoin(j)) cta = '<button type="button" class="btn s sp-jcta" data-job="' + esc(j.id) + '">' + esc(t.jb.view) + ' ' + ARR + '</button>';
        else if(CJ.needsShip(j)) cta = '<button type="button" class="btn s sp-jcta" data-job="' + esc(j.id) + '">' + esc(t.jb.ship) + ' ' + ARR + '</button>';
        else cta = holdBtn('join:' + j.id, t.jb.join, 'on-a sp-jhold');
        var kn = w.CULook && w.CULook.kin && w.CULook.kin(j);   // réservé à mon organisation, ou SOS d'un des nôtres : ses couleurs
        return '<article class="sp-jcard' + (kn ? ' is-org' : '') + (red ? ' is-red' : '') + (aboard ? ' is-in' : '') + (j.category === 'rescue' ? ' is-sos' : '') + '" role="button" tabindex="0" data-job="' + esc(j.id) + '" style="--i:' + Math.min(n, 12) + (kn ? ';' + kn.css : '') + '">' + (kn ? '<i class="cu-ob" aria-hidden="true"></i>' : '') +
          '<div class="sp-jimg" data-holo="' + (JOB_HO[j.category] || 'globe') + '">' + (CJ && CJ.cover ? safe(function(){ return CJ.cover(j, 'sp-jcov'); }) : pic(JOB_IC[j.category] || 'gate', 48)) +
            '<span class="sp-jtag">' + pic(JOB_IC[j.category] || 'gate', 14) + esc(catLbl(j.category)) + '</span>' + (j.is_pirate ? '<span class="sp-jtag red">' + esc(t.jb.pirate) + '</span>' : '') + '</div>' +
          '<div class="sp-jmain">' +
            '<div class="sp-jwhen">' + (j.starts_at ? '<b class="cd">' + hhmm(j.starts_at) + '</b><span class="mono">' + esc(dayOf(j.starts_at)) + '</span>' : '<span class="mono">' + esc(catLbl(j.category)).toUpperCase() + '</span>') + '</div>' +
            '<h3 class="cd">' + esc(j.title) + (w.CUOrg ? w.CUOrg.lock(j) : '') + '</h3>' +
            '<div class="sp-jwhere">' + pic('pin', 14) + esc((j.system && j.system !== 'Any' ? j.system : t.jb.anywhere) + (j.location ? ' · ' + j.location : '')) + '</div>' +
          '</div>' +
          '<div class="sp-jside">' +
            '<div class="sp-jpay"><span class="k">' + esc(t.jb.pay) + '</span>' + (j.reward ? '<b class="mono">' + num(j.reward) + '</b><span class="mono u">aUEC</span>' : '<span class="sp-jnopay">' + esc(t.jb.noPay) + '</span>') + '</div>' +
            '<div class="sp-jseats"><span class="k">' + esc(t.jb.crew) + '</span><span class="sp-jbarr"><i style="width:' + pct + '%"></i></span><span class="mono">' + taken + '/' + slots + '</span></div>' +
            cta + '</div></article>';
      }).join('') : '<div class="plate sp-jempty">' + esc(t.jb.none) + '</div>') + '</div></div>';
    return html;
  }

  /* ================================================================== 04 · TRADE (le parcours du site, habillé comme le prototype) */
  function tradeShow(){
    if(!tradeHost){ tradeHost = d.createElement('div'); tradeHost.className = 'sp-trade'; }
    if(tradeHost.parentNode !== main.parentNode || tradeHost.previousSibling !== main) main.parentNode.insertBefore(tradeHost, main.nextSibling);
    if(tradeHost.hidden) tradeHost.hidden = false;
    if(!tradeMounted && w.CUTrade){ try{ tradeMounted = w.CUTrade.mount(tradeHost, { lang:L, onEscort:function(){ if(w.CUJobs) w.CUJobs.form('escort'); } }); }catch(e){ console.error(e); } }
    if(!tradeHost.__spobs){ tradeHost.__spobs = 1; new MutationObserver(flags).observe(tradeHost, { childList:true, subtree:true }); }
    flags();
  }

  /* ================================================================== 06 · MA BOUTIQUE, et le profil de tout joueur
     L'en-tête (bannière, cadre animé, logo, chiffres, actions) et les données viennent de cu-company.js (CUProfile) ;
     ici : son emplacement, les onglets et leur contenu. */
  function rankOf(kind, n){ try{ return w.CUCareer.of(kind, n); }catch(e){ return { key:'', tier:1, pct:0, nextAt:null }; } }
  function rankLbl(k){ try{ return w.CUCareer.label(k, L()); }catch(e){ return k; } }
  var CO_TABS = [['listings', 'cargo'], ['blueprints', 'bp'], ['requests', 'search'], ['career', 'bounty'], ['ach', 'trophy']];
  function coId(){ return (w.CUProfile && w.CUProfile.page()) || me(); }
  function coTab(c, own){
    var li = c.lists || {}, n = function(k){ return (li[k] || []).length; }, k = S.coTab;
    if(own || !c.lists) return k || 'listings';
    if(k === 'career' || k === 'ach' || (k && n(k))) return k;
    return n('listings') ? 'listings' : n('blueprints') ? 'blueprints' : n('requests') ? 'requests' : 'career';   // visiteur : jamais d'onglet vide d'office
  }
  function coHtml(){
    var t = T().co, id = coId(), own = id === me(), c = (w.CUProfile && w.CUProfile.data(id)) || {}, s = c.stats || {}, li = c.lists, col = '';
    try{ col = c.shop ? normalizeShopColor(c.shop.theme_color) : ''; }catch(e){}
    if(!/^#[0-9a-f]{6}$/i.test(col)) col = '';
    coHostEl.style.cssText = col ? '--shop:' + col + ';--a:var(--shop-a, ' + col + ')' : '';
    if(S.coFor !== id){ S.coFor = id; S.coTab = null; }
    var tab = coTab(c, own), rows = li && li[tab], shown = CO_TABS.filter(function(x){ return own || x[0] === 'career' || x[0] === 'ach' || x[0] === 'listings' || (li && li[x[0]].length); });
    var html = '<div class="scr sp-co"' + (col ? ' style="--shop:' + col + ';--a:var(--shop-a, ' + col + ')"' : '') + '>' +
      '<div class="sp-cotabs" role="tablist">' + shown.map(function(x){
        var n = li && li[x[0]] ? li[x[0]].length : null;
        return '<button type="button" role="tab" aria-selected="' + (x[0] === tab) + '" data-cotab="' + x[0] + '">' + pic(x[1], 20) + '<span>' + esc(t.tabs[x[0]]) + '</span>' + (n ? '<em>' + n + '</em>' : '') + '</button>'; }).join('') +
        (own && c.shop && tab !== 'listings' && t.add[tab] && rows && rows.length ? '<button type="button" class="btn s sm sp-coadd" data-act="coadd:' + tab + '">+ ' + esc(t.add[tab]) + '</button>' : '') + '</div>';
    if(tab === 'career'){
      html += '<div class="sp-ranks">' + [['seller', s.sales, s.sellEarned, 'cargo'], ['courier', s.deliveries, s.delivEarned, 'taxi'], ['jobber', s.jobs, s.jobsEarned, 'bounty']].map(function(k){
        var r = rankOf(k[0], k[1]), segs = '';
        for(var i = 0; i < 10; i++) segs += '<i' + (i < Math.round(r.pct / 10) ? ' class="on"' : '') + '></i>';
        return '<div class="plate"><div class="k">' + esc(t.kinds[k[0]]) + '<b>' + num(k[1]) + '</b></div>' +
          '<div class="cd">' + esc(rankLbl(r.key)) + '</div><span class="sp-rkb">' + segs + '</span><p>' + esc(r.next ? t.next.replace('{n}', Math.max(0, (r.nextAt || 0) - (k[1] || 0))).replace('{r}', rankLbl(r.next)) : t.max) + (k[2] ? '<span class="mono">' + num(k[2]) + ' aUEC</span>' : '') + '</p></div>';
      }).join('') + '</div>';
    } else if(tab === 'ach'){
      html += '<div class="plate sp-ach" style="padding:22px">' + (w.CUAch && c.ach ? safe(function(){ return w.CUAch.trophyHtml(c.ach, { own:own, lang:L(), career:S.coAch || 'all' }); }) : '<span class="k">…</span>') + '</div>';
    } else if(!rows) html += '<div class="sp-crates sp-crates5">' + '<span class="crate sp-sk"><span class="vis"></span><span class="bod"></span></span>'.repeat(4) + '</div>';
    else if(own && c.shop === null) html += coEmpty(t.noShop, t.noShopS, '<button type="button" class="btn p" data-act="custom">' + esc(t.openShop) + '</button>');
    else if(!rows.length) html += own ? coEmpty(t.empty[tab][0], t.empty[tab][1], '<button type="button" class="btn p" data-act="coadd:' + tab + '">+ ' + esc(t.add[tab]) + '</button>') : coEmpty(t.emptyV, '', '');
    else html += '<div class="sp-crates sp-crates5">' + rows.map(function(x){ return crate(x, null, tab === 'blueprints' ? 'bp' : tab === 'requests' ? 'want' : 'item'); }).join('') + '</div>';
    return html + '</div>';
  }
  function coEmpty(a, b, btn){ return '<div class="plate sp-coempty"><div class="cd">' + esc(a) + '</div>' + (b ? '<p>' + esc(b) + '</p>' : '') + btn + '</div>'; }
  function safe(fn){ try{ return fn() || ''; }catch(e){ console.error(e); return ''; } }


  /* ================================================================== TIROIR : fiche d'une annonce (prototype) */
  function GT(){ try{ return (0, eval)('T')[(0, eval)('LANG')] || {}; }catch(e){ return {}; } }
  function noTags(x){ return String(x || '').replace(/<[^>]*>/g, ''); }
  var DR = null;
  function openDrawer(id){
    var e = null; try{ e = listingDetailIndex[id]; }catch(x){}
    if(!e || !drawer) return false;
    DR = { id:id, e:e, kind:e.type === 'blueprint' ? 'bp' : 'item', qty:1, opt:null };
    if(DR.kind === 'bp') DR.opt = e.data.price_turnkey ? 'turnkey' : 'mats';
    DR0opt = DR.opt;
    paintDrawer(true);
    drawer.hidden = false; d.body.classList.add('sp-dr-open');
    setTimeout(function(){ var x = drawer.querySelector('.sp-drx'); if(x) try{ x.focus({ preventScroll:true }); }catch(er){} }, 60);
    return true;
  }
  function closeDrawer(){ if(!drawer || drawer.hidden) return; drawer.hidden = true; d.body.classList.remove('sp-dr-open'); DR = null; }
  function drTotal(){
    var x = DR.e.data;
    if(DR.kind === 'bp') return (DR.opt === 'turnkey' ? x.price_turnkey : x.price_client_mats) || 0;
    if(x.is_stock) return (x.price || 0) * DR.qty;
    var o = drawer.querySelector('[data-dr-offer]'), v = o ? parseFloat(o.value) : NaN;
    return v > 0 ? v : (x.price || 0);
  }
  function paintDrawer(fresh){
    var t = T(), g = GT(), x = DR.e.data, sel = DR.e.seller || {}, bp = DR.kind === 'bp';
    var own = me() && me() === x.seller_id, grp = catGroup(x.category_id), c = null; try{ c = ITEM_CATEGORY_BY_ID[x.category_id]; }catch(er){}
    var shopName = sel.shop_name || sel.rsi_handle || sel.discord_username || '—', where = sel.location_system || '';
    var steps = bp ? [g.ldStepBp1, g.ldStepBp2, g.ldStepBp3] : [g.ldStep1, g.ldStep2, g.ldStep3];
    var price = bp ? (DR.opt === 'turnkey' ? x.price_turnkey : x.price_client_mats) : x.price;
    var sec = function(k, body, cls){ return '<section class="sp-dk-sec' + (cls ? ' ' + cls : '') + '"><h4 class="sp-dk-k">' + esc(k) + '</h4>' + body + '</section>'; };
    var unitLbl = x.is_stock ? t.dr.unit : (x.quantity > 1 ? t.dr.lotP + ' ×' + x.quantity : t.dr.unit);
    var html = '<div class="veil" data-act="drClose"></div><aside class="drawer sp-dk" role="dialog" aria-modal="true" aria-label="' + esc(x.item_name) + '">' +
      '<div class="sp-dk-vis' + (x.photo_url ? ' has-img' : '') + '" data-holo="' + holoOf(x) + '">' + (x.photo_url ? '<img src="' + esc(x.photo_url) + '" alt="">' : pic(bp ? 'bp' : catIc(x.category_id), 110, 'color:var(--ink)')) +
        '<button type="button" class="ib sp-drx" aria-label="✕" data-act="drClose">✕</button>' +
        '<span class="sp-dk-lot mono">' + esc(t.dr.lot) + ' ' + esc(String(x.id).replace(/-/g, '').slice(0, 4).toUpperCase()) + '</span></div>' +
      '<div class="scroll sp-dk-body">' +
        '<header class="sp-dk-head">' +
          '<div class="sp-dk-tags">' + (grp ? '<span class="sp-dk-tag">' + pic(bp ? 'bp' : catIc(x.category_id), 14) + esc(L() === 'en' ? grp.en : grp.fr) + '</span>' : '') + (bp ? '<span class="sp-dk-tag">Blueprint</span>' : '') + (where === 'Pyro' ? '<span class="sp-dk-tag red">Pyro</span>' : '') + '</div>' +
          '<h2 class="cd">' + esc(x.item_name) + '</h2>' +
          '<button type="button" class="sp-dk-seller" data-act="shop:' + esc(x.seller_id) + '"><span class="av cd">' + esc((shopName || '?').charAt(0).toUpperCase()) + '</span><span class="nm"><b>' + esc(shopName) + '</b><small>' + esc(t.dr.seller) + (where ? ' · ' + esc(where) : '') + '</small></span><span class="go">' + esc(t.dr.shop) + ' ' + ARR + '</span></button>' +
        '</header>' +
        (bp ? sec(t.dr.opt, '<div class="sp-dk-opts">' + [['turnkey', x.price_turnkey, g.ldOptReady, g.ldOptReadyS], ['mats', x.price_client_mats, g.ldOptMats, g.ldOptMatsS]].filter(function(o){ return o[1]; }).map(function(o){
              return '<button type="button" class="sp-dropt' + (DR.opt === o[0] ? ' on' : '') + '" data-dropt="' + o[0] + '"><span><b class="cd">' + esc(o[2]) + '</b><small>' + esc(o[3]) + '</small></span><span class="mono pr">' + num(o[1]) + '</span></button>'; }).join('') + '</div>')
          : '<section class="sp-dk-price"><div><span class="sp-dk-k">' + esc(t.dr.price) + '</span><div class="v"><b class="mono">' + num(price) + '</b><span class="mono u">aUEC</span></div><span class="sub">' + esc(unitLbl) + '</span></div>' +
              (x.is_stock ? '<div class="sp-dk-stock"><b class="mono">' + num(x.quantity) + '</b><span>' + esc(t.dr.stock) + '</span></div>' : '') + '</section>') +
        (own || guest() ? '' : sec(t.dr.your, '<div class="sp-dk-form">' +
          (!bp && x.is_stock ? '<div class="sp-dk-field"><span class="lb">' + esc(t.dr.qty) + '</span><span class="sp-dk-step"><button type="button" data-drq="-1" aria-label="−">−</button><span class="cd" data-drqv>' + DR.qty + '</span><button type="button" data-drq="1" aria-label="+">+</button></span></div>' : '') +
          (!bp && !x.is_stock ? '<label class="sp-dk-field"><span class="lb">' + esc(t.dr.offer) + '</span><span class="sp-dk-in"><input type="number" min="0" inputmode="numeric" data-dr-offer placeholder="' + esc(t.dr.offerPh) + '"><span class="mono u">aUEC</span></span></label>' : '') +
          '<label class="sp-dk-field"><span class="lb">' + esc(t.dr.msg) + '</span><span class="sp-dk-in"><input type="text" maxlength="500" data-dr-msg placeholder="' + esc(t.dr.msgPh) + '"></span></label></div>')) +
        (bp && x.materials ? sec(t.dr.mats, '<div class="sp-dk-mats">' + String(x.materials).split(/[,;\n]+/).map(function(m){ m = m.trim(); return m ? '<span>' + esc(m) + '</span>' : ''; }).join('') + '</div>') : '') +
        sec(t.dr.desc, '<p class="sp-dk-desc' + (x.description ? '' : ' none') + '">' + esc(x.description || t.dr.none) + '</p>') +
        sec(t.dr.how, '<ol class="sp-dk-steps">' + steps.map(function(st, i){ return '<li><span class="n cd">0' + (i + 1) + '</span><span class="tx">' + esc(noTags(st)) + '</span></li>'; }).join('') + '</ol>' +
          (!bp ? '<div class="sp-dk-note">' + pic('cargo', 16) + '<span>' + esc(t.dr.deliv) + '</span></div>' : '')) +
      '</div>' +
      '<div class="sp-drfoot sp-dk-foot">' + (own ? '<span class="sp-dk-own">' + esc(t.dr.own) + '</span><span class="sp-dk-mine"><button type="button" class="btn s sp-del" data-act="drDel:' + (bp ? 'bp:' : 'item:') + esc(x.id) + '">' + esc(t.dr.del) + '</button><button type="button" class="btn s" data-act="drEdit:' + (bp ? 'bp:' : 'item:') + esc(x.id) + '">' + esc(t.dr.edit) + '</button></span>'
        : guest() ? '<button type="button" class="btn p" style="margin-left:auto" data-act="drLogin">' + esc(t.dr.login) + ' ' + ARR + '</button>'
        : '<div class="sp-dk-tot"><span class="sp-dk-k">' + esc(t.dr.total) + '</span><b class="mono" data-drtot>' + num(drTotal0()) + ' aUEC</b></div><div class="sp-dk-cta">' + holdBtn('drSend', t.dr.send, 'on-a') + '</div>') + '</div>' +
      '</aside>';
    drawer.innerHTML = html;
    if(!fresh) drawer.querySelector('.drawer').style.animation = 'none';
  }
  function drTotal0(){ var x = DR.e.data; if(DR.kind === 'bp') return (DR.opt === 'turnkey' ? x.price_turnkey : x.price_client_mats) || 0; return x.is_stock ? (x.price || 0) * DR.qty : (x.price || 0); }
  function drPaintTotal(){ var el = drawer.querySelector('[data-drtot]'); if(el) el.textContent = num(drTotal()) + ' aUEC'; var q = drawer.querySelector('[data-drqv]'); if(q) q.textContent = DR.qty; }
  function drSend(){
    if(!DR) return;
    var x = DR.e.data, msg = (drawer.querySelector('[data-dr-msg]') || {}).value || '', b = d.createElement('button');
    if(DR.kind === 'bp'){
      b.dataset.blueprintId = x.id; b.dataset.sellerId = x.seller_id; b.dataset.itemName = encodeURIComponent(x.item_name); b.dataset.priceTurnkey = x.price_turnkey || ''; b.dataset.priceMats = x.price_client_mats || '';
      call('openBlueprintContactModal', b); var ov = $('bpContactModalOverlay'); if(ov) ov.hidden = true;
      var m = $('bpContactModalMsg'); if(m) m.value = msg;
      closeDrawer(); call('sendBlueprintContactMsg', DR0opt); return;
    }
    b.dataset.listingId = x.id; b.dataset.itemName = x.item_name; b.dataset.price = x.price; b.dataset.isStock = x.is_stock ? '1' : '0'; b.dataset.stock = x.quantity;
    call('openOfferModal', b); var ov2 = $('offerModalOverlay'); if(ov2) ov2.hidden = true;
    var mm = $('offerModalMsg'); if(mm) mm.value = msg;
    if(x.is_stock){ var q = $('offerModalQty'); if(q) q.value = DR.qty; }
    else { var o = drawer.querySelector('[data-dr-offer]'), pr = $('offerModalPrice'); if(pr) pr.value = o && parseFloat(o.value) > 0 ? o.value : ''; }
    closeDrawer(); call('submitOfferModal');
  }
  var DR0opt = 'turnkey';
  function onDrawer(e){
    if(!DR) return;
    var o = e.target.closest('[data-dropt]'); if(o){ DR.opt = o.getAttribute('data-dropt'); DR0opt = DR.opt; paintDrawer(false); return; }
    var q = e.target.closest('[data-drq]'); if(q){ DR.qty = Math.max(1, Math.min(DR.e.data.quantity || 1, DR.qty + (+q.getAttribute('data-drq')))); drPaintTotal(); return; }
  }

  /* ================================================================== en-tête de quai des autres écrans */
  function subOf(k){
    var t = T();
    if(vis('view-listing-detail')) return t.sub.detail;
    if(vis('view-public-profile') || vis('view-profile')) return t.sub.profile;
    if(vis('view-shops-directory')) return t.sub.dir;
    if(['view-seller-shop', 'view-shop-all-listings', 'view-shop-all-blueprints', 'view-shop-all-resources'].some(vis)) return t.sub.shop;
    if(['view-seller-shop-edit', 'view-seller-create-listing', 'view-seller-create-blueprint', 'view-seller-create-resource', 'view-create'].some(vis)) return t.sub.form;
    return t.sub[k] || '';
  }
  function paintTtl(){
    if(!ttl) return;
    var k = cur(), title = titleOf();
    var html = k === 'jobs' ? ttlHtml(numOf(k), T().nav.jobs, esc(T().jb.k), guest() ? '' : sosBtn() + '<button type="button" class="btn p" data-act="postJob">' + esc(T().jb.post) + ' ' + ARR + '</button>') : ttlHtml(numOf(k), title, esc(subOf(k)), '');
    if(ttl.__h !== html){ ttl.innerHTML = html; ttl.__h = html; }
  }

  /* ------------------------------------------------------------------ pied de page */
  function paintFoot(){
    if(!foot) return;
    var t = T().foot;
    var html = '<div class="sp-foot-in"><div class="sp-foot-id"><span class="sp-foot-lg">' + logoHtml() + '</span><div><div class="cd" style="font-size:24px">' + (hot() ? 'Ravagers' : 'Couriers') + ' <span class="acc">United</span></div><div class="k" style="margin-top:6px">' + esc(t.tag) + '</div></div></div>' +
      '<nav class="sp-foot-l" aria-label="Liens"><a href="/terms">' + esc(t.terms) + '</a><a href="/privacy">' + esc(t.privacy) + '</a><a href="https://discord.gg/UAjkGJVrpZ" target="_blank" rel="noopener noreferrer">' + esc(t.contact) + '</a><button type="button" data-go="faq">' + esc(t.faq) + '</button><button type="button" data-go="ingame">' + esc(t.overlay) + '</button></nav>' +
      '<a class="btn s sm sp-foot-d" href="https://discord.gg/UAjkGJVrpZ" target="_blank" rel="noopener noreferrer">' + esc(t.discord) + ' ' + ARR + '</a></div>' +
      '<div class="sp-foot-b mono"><span>' + esc(t.pay) + '</span><span>' + esc(t.uex) + '</span><span>' + esc(t.legal) + '</span></div>';
    if(foot.__h !== html){ foot.innerHTML = html; foot.__h = html; }
  }

  /* ------------------------------------------------------------------ rendu */
  var lastHtml = '', lastScr = null;
  /* drapeaux d'état posés en classes sur <body> : le CSS n'utilise plus :has() sur la page entière
     (chaque :has() de ce type faisait recalculer le style de tout le site à la moindre classe changée, ~10 ms à chaque fois) */
  function flags(){
    var b = d.body, sp = b.classList.contains('sp-on');
    var tm = !!(sp && tradeHost && !tradeHost.hidden && tradeHost.querySelector('.cu-rt-map'));
    if(b.classList.contains('sp-tmap') !== tm) b.classList.toggle('sp-tmap', tm);
    var jm = $('cuJobModal'), jf = !!(jm && jm.querySelector(':scope > .cu-jf'));
    if(jm && jm.classList.contains('sp-jf') !== jf) jm.classList.toggle('sp-jf', jf);
    // fiche d'un job : les boutons « Rejoindre » se maintiennent (même geste que partout ailleurs), on le dit sur le bouton
    if(sp && jm && !jf) [].forEach.call(jm.querySelectorAll('[data-j="accept"]:not([data-sp-h])'), function(b){ b.setAttribute('data-sp-h', '1'); b.textContent = (L() === 'en' ? 'Hold · ' : 'Maintenir · ') + b.textContent.trim(); });
    var pf = sp && (jf || !!d.querySelector('.cu-dlg.cu-rd.is-page'));
    if(b.classList.contains('sp-pform') !== pf) b.classList.toggle('sp-pform', pf);
    if(root.classList.contains('sp-on') !== sp) root.classList.toggle('sp-on', sp);
  }
  function pageForms(){
    flags();
    var k = cur();
    [].forEach.call(d.querySelectorAll('#cuJobModal, .cu-dlg.cu-rd.is-page'), function(m){
      /* formulaire en page (brouillon gardé) ou fiche en tiroir : changer d'onglet les referme */
      if(!m.__spk){ m.__spk = k; return; }
      if(m.__spk !== k){ var x = m.querySelector('[data-j="x"], .cu-rd-x, [data-dlg="0"], .modal-close'); if(x) x.click(); else m.remove(); d.body.classList.remove('cu-modal-open'); }
    });
  }
  function render(){
    if(!built) return;
    pageForms();
    var o = on() ? own() : null;
    d.body.classList.toggle('sp-own', !!o);
    d.body.classList.toggle('sp-legacy', !o);
    if(o !== 'pont') restoreOrders();
    if(o !== 'trade' && tradeHost && !tradeHost.hidden) tradeHost.hidden = true;
    flags();
    S.scr = o;
    if(o !== 'co' && !coHostEl.hidden){ coHostEl.hidden = true; w.CUProfile.render(); }   // l'en-tête repart avec la page qui en a besoin (réglages)
    // le Dashboard et la page Raffinerie affichent déjà les raffinages : la pastille flottante n'y masque plus rien
    d.body.classList.toggle('sp-norf', o === 'pont' || cur() === 'refinery');
    paintNav(); paintTop(); paintTabbar(); paintFoot();
    if(!o){
      seen(null);
      main.hidden = true; paintTtl(); lastScr = null; lastHtml = '';
      // l'écran a déjà son propre en-tête de quai (Classement, FAQ, Gestion…) : pas de doublon
      // l'écran a son propre en-tête, ou c'est un parcours (il commence par sa barre d'étapes, comme Trade)
      var own2 = [].some.call(d.querySelectorAll('#app .cu-hero:not(.cu-home-head), #app .cu-arc-head, #app .cu-orgp, #app .ds-fn-rail'), function(h){ return h.offsetParent && h.getClientRects().length; });
      ttl.hidden = own2;
      d.body.classList.toggle('sp-nottl', own2);
      if(!own2) requestAnimationFrame(function(){ if(S.scr) return; var again = [].some.call(d.querySelectorAll('#app .cu-hero:not(.cu-home-head), #app .cu-arc-head, #app .cu-orgp, #app .ds-fn-rail'), function(h){ return h.offsetParent; }); if(again){ ttl.hidden = true; d.body.classList.add('sp-nottl'); } });
      return;
    }
    ttl.hidden = true; main.hidden = false;
    if(o === 'trade'){ main.hidden = true; lastScr = 'trade'; lastHtml = ''; tradeShow(); return; }
    if(o === 'market') mkEnsure();
    seen(o);
    if(o === 'pont'){ loadCourier(); loadUnread(); }
    if(o === 'co'){ coHostEl.hidden = false; w.CUProfile.render(); }
    var html = o === 'pont' ? pontHtml() : o === 'market' ? mkHtml() : o === 'jobs' ? jobsHtml() : coHtml();
    var box = main.querySelector('.sp-screen');
    if(!box){ box = d.createElement('div'); box.className = 'sp-screen'; main.appendChild(box); }
    if(html !== lastHtml || o !== lastScr){
      // on garde le champ de recherche du Market tel qu'il est (focus, curseur)
      var q = box.querySelector('[data-mkq]'), focused = q && d.activeElement === q, pos = focused ? q.selectionStart : 0;
      // les cartes de commande sont prêtées au pont : on les rend à leur page avant de redessiner, sinon elles sont détruites (« Commandes en cours » restait vide)
      if(box.querySelector('#clientCurrentOrders')) restoreOrders();
      var kept = {}; [].forEach.call(box.querySelectorAll('[data-sp-keep]'), function(n){ kept[n.getAttribute('data-sp-keep')] = n; n.remove(); });
      if(o === lastScr && box.firstElementChild){ box.innerHTML = html; var s1 = box.querySelector('.scr'); if(s1) s1.classList.add('sp-still'); }
      else box.innerHTML = html;
      lastHtml = html; lastScr = o;
      if(focused){ var q2 = box.querySelector('[data-mkq]'); if(q2){ q2.focus(); try{ q2.setSelectionRange(pos, pos); }catch(e){} } }
      [].forEach.call(box.querySelectorAll('[data-sp-keep]'), function(n){ var k = n.getAttribute('data-sp-keep'); if(kept[k]) n.parentNode.replaceChild(kept[k], n); else if(k === 'act'){ n.className = 'cu-act-slot'; } });
      if(o === 'pont') slotOrders();
      requestAnimationFrame(function(){ pills(main); });
    }
  }
  var rq = 0;
  function soon(){ if(!rq) rq = requestAnimationFrame(function(){ rq = 0; render(); }); }

  /* ------------------------------------------------------------------ gestes */
  function onClick(e){
    var el = e.target.closest('[data-go],[data-act],[data-mkseg],[data-mkcat],[data-crate],[data-job],[data-jtype],[data-jtab],[data-cotab],[data-tc],.cu-tc-tile,[data-tc-all]'); if(!el) return;
    var g = el.getAttribute('data-go');
    if(el.getAttribute('data-act') === 'online') e.stopPropagation();
    if(g){ if(g === 'close'){ closeMore(); return; } if(g === 'me') e.stopPropagation(); go(g); return; }
    if(el.hasAttribute('data-mkseg')){ S.mkSeg = +el.getAttribute('data-mkseg'); S.mkCat = ''; try{ setClientTab(['marketplace', 'resources', 'blueprints'][S.mkSeg]); }catch(er){} soon(); return; }
    if(el.hasAttribute('data-mkcat')){ S.mkCat = el.getAttribute('data-mkcat'); soon(); return; }
    if(el.hasAttribute('data-crate')){ var k = el.getAttribute('data-kind'), id = el.getAttribute('data-crate'); openCrate(id, k); return; }
    if(el.hasAttribute('data-job')){ var jid = el.getAttribute('data-job'); S.job = jid; if(w.CUJobs) w.CUJobs.open(jid); return; }
    if(el.hasAttribute('data-jtype')){ S.jtype = el.getAttribute('data-jtype'); S.job = null; soon(); return; }
    if(el.hasAttribute('data-jtab')){ var ti = +el.getAttribute('data-jtab'); if(w.CUJobs) w.CUJobs.setTab(['board', 'courier', 'mine'][ti] || 'board'); soon(); return; }
    if(el.hasAttribute('data-cotab')){ S.coTab = el.getAttribute('data-cotab'); soon(); return; }
    // vitrine de succès : filtre par carrière, détail d'un trophée
    if(el.hasAttribute('data-tc')){ S.coAch = el.getAttribute('data-tc'); soon(); return; }
    if(el.classList.contains('cu-tc-tile') || el.hasAttribute('data-tc-all')){ var cd = w.CUProfile.data(coId()); if(cd && cd.ach) w.CUAch.openDetail(cd.ach, el.getAttribute('data-c') || S.coAch || 'all', el.getAttribute('data-k')); return; }
    if(el.hasAttribute('data-hold') && !el.__fired){ /* holdClick a déjà filtré les clics de souris */ }
    act(el.getAttribute('data-act'));
  }
  function act(a){
    if(!a) return;
    if(a === 'cmd'){ if(w.CUQ && w.CUQ.palette) w.CUQ.palette(); return; }
    if(a === 'online'){ closeMore(); call('toggleOnlinePanel'); return; }
    if(a === 'profile'){ closeMore(); if(w.CU && w.CU.current() !== 'company') w.CU.go('company'); setTimeout(function(){ if(w.CUProfile && w.CUProfile.settings) w.CUProfile.settings(); }, 80); return; }   // pseudo RSI, lieu par défaut, compte (cu-company.js)
    if(a === 'msg'){ call('onMessagesBtnClick'); setTimeout(paintTop, 30); return; }
    if(a === 'create'){ if(w.CU) w.CU.go('create'); return; }
    if(a.indexOf('go:') === 0){ go(a.slice(3)); return; }
    if(a.indexOf('join:') === 0){ if(w.CUJobs && w.CUJobs.accept) w.CUJobs.accept(a.slice(5)).then(function(){ soon(); }); return; }
    if(a.indexOf('job:') === 0){ var id = a.slice(4); if(w.CU && w.CU.current() !== 'jobs') w.CU.go('jobs'); setTimeout(function(){ if(w.CUJobs) w.CUJobs.open(id); }, 60); return; }
    if(a === 'sos'){ if(guest()){ call('needLogin', 'generic'); return; } if(w.CURescue) w.CURescue.open(); return; }
    if(a === 'postJob'){ if(guest()){ call('needLogin', 'generic'); return; } if(w.CUJobs) w.CUJobs.form(); return; }
    if(a === 'order'){ if(guest()){ call('needLogin', 'generic'); return; } call('openCreateOrder'); return; }
    if(a === 'sell'){ if(guest()){ call('needLogin', 'sell'); return; } call('openSellerCreateOption', 'listing'); return; }
    if(a === 'want'){ if(guest()){ call('needLogin', 'generic'); return; } call('openSellerCreateOption', 'resource'); return; }
    if(a.indexOf('coadd:') === 0){ call('openSellerCreateOption', { listings:'listing', blueprints:'blueprint', requests:'resource' }[a.slice(6)]); return; }
    if(a === 'custom'){ call('openSellerShopEdit'); return; }
    if(a === 'myshop'){ call('openOwnSellerShop'); return; }
    if(a === 'trade'){ go('trade'); return; }
    if(a === 'routeDone'){ if(w.CUSell) w.CUSell.clear(); soon(); return; }
    if(a === 'depAll'){ S.depAll = !S.depAll; soon(); return; }
    if(a === 'orders'){ var box = $('clientCurrentOrders'); if(box) box.scrollIntoView({ behavior:rm() ? 'auto' : 'smooth', block:'start' }); return; }
    if(a === 'courier'){ if(w.CUJobs && w.CUJobs.courier) w.CUJobs.courier(); return; }
    if(a.indexOf('msg:') === 0){ call('openMsgThreadWithUser', a.slice(4)); unr.at = 0; return; }
    if(a === 'msg2'){ call('onMessagesBtnClick'); return; }
    if(a === 'drSend'){ drSend(); return; }
    if(a === 'drClose'){ closeDrawer(); return; }
    if(a.indexOf('drDel:') === 0){ removeOwn(a.split(':').pop(), a.indexOf(':bp:') > 0 ? 'deleteBlueprint' : 'deleteListing'); return; }
    if(a.indexOf('drEdit:') === 0){ closeDrawer(); call(a.indexOf(':bp:') > 0 ? 'openEditBlueprint' : 'openEditListing', a.split(':').pop()); return; }
    if(a.indexOf('shop:') === 0){ closeDrawer(); call('openSellerShop', a.slice(5)); return; }
    if(a === 'drLogin'){ call('needLogin', 'buy'); return; }
  }
  function onInput(e){
    var q = e.target.closest('[data-mkq]'); if(!q) return;
    S.mkQ = q.value; soon();
  }
  function onKey(e){
    if(e.key === 'Enter' || e.key === ' '){
      var r = e.target.closest && e.target.closest('.dep[data-act],.dep[data-job],.sp-brand'); if(r){ e.preventDefault(); r.click(); }
    }
    if(e.key === 'Escape' && moreEl && !moreEl.hidden) closeMore();
  }

  /* ------------------------------------------------------------------ messagerie : la fenêtre du prototype (liste + conversation) */
  function msgAuto(){
    var p = $('messagesPanel'); if(!p || p.hidden || mobile() || !on()) return;
    try{ if(currentMsgThreadPartnerId) return; }catch(e){}
    var first = p.querySelector('#msgConversationsList .msg-conv-row'); if(first) first.click();
  }
  function msgHooks(){
    var o = w.loadMsgConversations;
    if(typeof o === 'function' && !o.__sp){ w.loadMsgConversations = function(){ var r = o.apply(this, arguments); Promise.resolve(r).then(function(){ setTimeout(msgAuto, 0); markThread(); }); return r; }; w.loadMsgConversations.__sp = 1; }
    var t = w.openMsgThread;
    if(typeof t === 'function' && !t.__sp){ w.openMsgThread = function(){ var r = t.apply(this, arguments); setTimeout(markThread, 0); return r; }; w.openMsgThread.__sp = 1; }
    var cl = w.closeMessagesPanel;
    if(typeof cl === 'function' && !cl.__sp){ w.closeMessagesPanel = function(){ var r = cl.apply(this, arguments); setTimeout(paintTop, 0); return r; }; w.closeMessagesPanel.__sp = 1; }
  }
  function markThread(){
    var id = null; try{ id = currentMsgThreadPartnerId; }catch(e){}
    [].forEach.call(d.querySelectorAll('#msgConversationsList .msg-conv-row'), function(r){ r.classList.toggle('sp-on', r.getAttribute('data-uid') === id); });
    var p = $('messagesPanel'); if(p) p.classList.toggle('sp-has-thread', !!id);
  }

  /* ------------------------------------------------------------------ chrono (compte à rebours, horloge) */
  function tick(){
    if(!main || main.hidden) return;
    [].forEach.call(main.querySelectorAll('[data-sp-cd]'), function(el){
      var dt = +el.getAttribute('data-sp-cd') - Date.now(), s = cdStr(el.hasAttribute('data-up') ? -dt : dt), is = el.querySelectorAll('.flp i');
      if(is.length !== s.length){ el.innerHTML = flap(s, 0); return; }
      for(var i = 0; i < s.length; i++) if(is[i].textContent !== s[i]){ is[i].textContent = s[i]; is[i].style.animation = 'none'; void is[i].offsetWidth; is[i].style.animation = ''; is[i].style.animationDelay = '0s'; }
    });
  }

  var setHome = null;
  function placeMenu(){
    var p = $('settingsPanel'); if(!p || !setHome) return;
    if(on()){ if(p.parentNode !== d.body) d.body.appendChild(p); }
    else if(p.parentNode !== setHome) setHome.appendChild(p);
  }

  /* ------------------------------------------------------------------ construction */
  function build(){
    if(built || !d.body || !$('app') || !w.CU) return;
    built = true;
    d.body.classList.add('sp-on'); root.classList.add('sp-on');
    var app = $('app');
    nav = d.createElement('nav'); nav.className = 'spx nav sp-nav'; nav.setAttribute('aria-label', 'Navigation');
    navMain = d.createElement('div'); navMain.className = 'sp-navm';
    radioBox = d.createElement('div'); radioBox.className = 'sp-radio';
    navFoot = d.createElement('div'); navFoot.className = 'sp-navf';
    nav.appendChild(navMain); nav.appendChild(radioBox); nav.appendChild(navFoot);
    if(w.CUMusic && w.CUMusic.pill) try{ w.CUMusic.pill(radioBox, { lang:function(){ return L(); }, always:true, onOpen:function(){ w.CUMusic.panel(true, { lang:function(){ return L(); } }); } }); }catch(e){}
    drawer = d.createElement('div'); drawer.className = 'spx sp-dr'; drawer.hidden = true;
    foot = d.createElement('footer'); foot.className = 'spx sp-foot';
    top = d.createElement('header'); top.className = 'spx top sp-top';
    ttl = d.createElement('div'); ttl.className = 'spx sp-ttl'; ttl.hidden = true;
    main = d.createElement('main'); main.className = 'spx sp-main'; main.hidden = true;
    coHostEl = d.createElement('div'); coHostEl.className = 'sp-cohost'; coHostEl.hidden = true; main.appendChild(coHostEl);
    tabbar = d.createElement('nav'); tabbar.className = 'spx sp-tabbar'; tabbar.setAttribute('aria-label', 'Navigation');
    moreEl = d.createElement('div'); moreEl.className = 'spx sp-more'; moreEl.hidden = true;
    d.body.appendChild(nav); d.body.appendChild(tabbar); d.body.appendChild(moreEl); d.body.appendChild(drawer);
    var wrapEl = app.parentNode; if(wrapEl) wrapEl.appendChild(foot);
    drawer.addEventListener('click', function(e){ onDrawer(e); onClick(e); });
    drawer.addEventListener('input', function(e){ if(e.target.hasAttribute('data-dr-offer')) drPaintTotal(); });
    foot.addEventListener('click', onClick);
    d.addEventListener('keydown', function(e){ if(e.key === 'Escape' && drawer && !drawer.hidden){ closeDrawer(); } });
    d.addEventListener('pointerdown', holdDown, true);
    ['pointerup', 'pointercancel'].forEach(function(ev){ d.addEventListener(ev, holdUp, true); });
    d.addEventListener('pointerout', function(e){ if(hold.el && e.target === hold.el && !hold.el.contains(e.relatedTarget)) holdUp(); }, true);
    d.addEventListener('click', holdClick, true);
    // une annonce s'ouvre en tiroir sur le côté (prototype) ; le style Terminal garde la page détail
    var oLD = w.openListingDetail;
    if(typeof oLD === 'function'){ w.openListingDetail = function(id){ if(on() && openDrawer(id)) return; return oLD.apply(this, arguments); }; }
    // les réglages du menu ne proposent plus le mode pirate (il s'active dans « Où vendre ? »)
    var st2 = $('settingsPanel'); if(st2) new MutationObserver(function(){ paintNav(); }).observe(st2, { attributes:true, attributeFilter:['hidden'] });
    // le menu du pilote s'ouvre au-dessus du bloc pilote (en bas à gauche) : il passe au premier plan de la page
    setHome = st2 ? st2.parentNode : null; placeMenu();
    var bar = app.querySelector('.app-topbar');
    app.insertBefore(top, bar ? bar.nextSibling : app.firstChild);
    app.insertBefore(ttl, top.nextSibling);
    app.insertBefore(main, ttl.nextSibling);
    [navMain, navFoot, top, ttl, main, tabbar, moreEl].forEach(function(x){ x.addEventListener('click', onClick); x.addEventListener('keydown', onKey); });
    main.addEventListener('input', onInput);
    // le site change d'écran, de données ou de langue : on redessine (au plus une fois par image)
    new MutationObserver(function(list){
      for(var i = 0; i < list.length; i++){ var t = list[i].target; if((list[i].oldValue !== null) === t.hidden) continue; /* hidden réécrit à l'identique (le tableau de bord le fait chaque seconde) : rien à redessiner */ if(t === main || main.contains(t) || (tradeHost && tradeHost.contains(t)) || nav.contains(t) || top.contains(t) || ttl.contains(t)) continue; soon(); return; }
    }).observe(app, { attributes:true, attributeFilter:['hidden'], attributeOldValue:true, subtree:true });
    var st = $('cuSecTitle'); if(st) new MutationObserver(function(){ if(!st.__qrun) soon(); }).observe(st, { childList:true, characterData:true, subtree:true });
    new MutationObserver(function(){ pageForms(); }).observe(d.body, { childList:true });
    var ol = $('onlineCountLabel'); if(ol) new MutationObserver(paintTop).observe(ol, { childList:true, characterData:true, subtree:true });
    w.addEventListener('cu-music', function(){ navFoot.__h = ''; paintNav(); });
    var cn = $('cuNav'); if(cn) new MutationObserver(soon).observe(cn, { attributes:true, attributeFilter:['class', 'hidden'], subtree:true });
    var mp = $('messagesPanel'); if(mp) new MutationObserver(function(){ paintTop(); if(!mp.hidden) setTimeout(msgAuto, 400); }).observe(mp, { attributes:true, attributeFilter:['hidden'] });
    ['cu-sell-route', 'cu-hot', 'cu-refinery', 'resize', 'cu-da'].forEach(function(ev){ w.addEventListener(ev, function(){ lastHtml = ''; soon(); }); });
    ['applyMarketplaceFilters', 'applyBlueprintsFilter', 'loadResourceRequestsFeed', 'loadClientDashboard', 'renderClientOrders', 'setLang', 'refreshNotifBadges'].forEach(function(n){
      var f = w[n]; if(typeof f !== 'function' || f.__sp) return;
      w[n] = function(){ var r = f.apply(this, arguments); Promise.resolve(r).then(function(){ if(n === 'setLang'){ navMain.__h = navFoot.__h = top.__h = ttl.__h = tabbar.__h = foot.__h = ''; lastHtml = ''; } soon(); }); return r; };
      w[n].__sp = 1;
    });
    msgHooks();
    loadLogo();
    setInterval(function(){ tick(); var c = main.querySelector('[data-sp-clock]'); if(c){ var v = c.textContent.replace(/^\d\d:\d\d/, hhmm(new Date())); if(v !== c.textContent) c.textContent = v; } }, 1000);
    // données qui bougent sans événement (jobs, commandes) : un coup d'œil toutes les 20 s, seulement si l'onglet est visible
    setInterval(function(){ if(!d.hidden && S.scr && S.scr !== 'trade') { render(); } }, 20000);
    // Ctrl K reste à cu-q.js (palette) ; Échap ferme la fenêtre « Plus »
    render();
  }
  function boot(){
    if(!on()){ w.addEventListener('cu-da', function once(){ if(on()){ w.removeEventListener('cu-da', once); boot(); } }); return; }
    if(!w.CU || !$('app')){ setTimeout(boot, 80); return; }
    build();
  }
  // retour au style Terminal : on retire tout ; retour au Quantum : on remet
  w.addEventListener('cu-da', function(){
    if(!built) return;
    var q = on();
    d.body.classList.toggle('sp-on', q); placeMenu();
    if(!q){ d.body.classList.remove('sp-own', 'sp-legacy'); restoreOrders(); if(tradeHost) tradeHost.hidden = true; }
    flags();
    render();
  });
  // onglets de Jobs (Tableau / Livraisons / Mes jobs) changés depuis la page historique : on reprend la main sur « Tableau »
  d.addEventListener('cu:nav', function(){ if(built){ lastHtml = ''; soon(); } });
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
  w.CUSp = { pills:pills, coHost:function(){ return S.scr === 'co' ? coHostEl : null; }, coTab:function(k){ S.coTab = k; soon(); }, render:function(){ lastHtml = ''; soon(); }, state:function(){ return S; } };
})();
