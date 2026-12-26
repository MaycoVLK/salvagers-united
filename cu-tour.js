/* =====================================================================
   COURIERS UNITED · Visite guidée (nouvelle DA, style Terminal)
   - se lance une seule fois par joueur, une fois le site prêt (écran de démarrage et portail « pseudo RSI » terminés) ;
   - mémorisée dans profiles.tour_done_at (sql/2026-11-30-tour.sql) + localStorage en secours ;
   - mise en scène : une séquence d'ouverture (liaison, identification du pilote, logo), puis 5 chapitres.
     À chaque étape, la cible s'encadre d'équerres, un fil la relie à la console qui explique, un halo part d'elle
     sur la grille du fond (CUQ.ripple) et le titre arrive comme un signal capté (CUQ.decrypt). Les clics sont
     montrés par le curseur du design system (CUKit.tap). Clôture : compte à rebours et passage en vitesse quantique.
   - clavier : → / Entrée = suivant, ← = précédent, Échap = passer. Respecte prefers-reduced-motion.
   Relancer à la main : window.CUTour.start()
   NOUVEAUTÉS (cu-news.js) : le même moteur rejoue seulement les étapes d'une fonctionnalité qui vient de sortir,
   après une fenêtre « Hey <joueur>, nouvelle fonctionnalité sur le site · Voir / Passer » (window.CUTour.news())
   Styles : cu-tour.css (classes .cu-tv-*)
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window;
  var TX = {
    fr:{
      k:'Visite guidée', skip:'Passer la visite', next:'Suivant', prev:'Précédent', end:'Terminer', go:'Lancer la visite', later:'Plus tard',
      boot:['Liaison établie · Spatioport Couriers United', 'Identification du pilote', 'Plan de vol · 5 chapitres · 2 minutes'],
      pilot:'Pilote', guest:'invité',
      hiT:'Bienvenue à bord', hiS:'Des jobs entre joueurs, des équipages qui se montent en direct, des routes de commerce calculées pour toi et des carrières à faire grimper. On te fait faire le tour du propriétaire.',
      byeK:'Fin de la visite', byeT:'Paré au décollage', byeS:'Tu connais le vaisseau. Prends ton premier job, lance une route ou monte un équipage : la carrière commence maintenant. Tu peux revoir cette visite depuis ton profil, en bas du menu.',
      byeGo:'Voir les jobs', replay:'Revoir la visite guidée', target:'Cible', chap:'Chapitre',
      nwK:'Nouveauté', nwHey:'Hey', nwOne:'Nouvelle fonctionnalité sur le site', nwMany:'{n} nouvelles fonctionnalités sur le site', nwSee:'Voir', nwSkip:'Passer', nwEnd:'Terminer', nwLong:'ça fait longtemps !', nwLongS:'{n} nouveautés depuis ta dernière visite. On te montre l\'essentiel en quelques étapes.', nwMore:'et {n} autres', nwLongGo:'Me montrer', nwLater:'Plus tard',
      chaps:['Le pont', 'Le marché et les jobs', 'Les outils de bord', 'La vie à bord', 'En jeu'],
      steps:{
        nav:['Le menu du vaisseau','Tout le site tient ici : le Dashboard, le Market, les Jobs, le Commerce, la Raffinerie, ta boutique et ton organisation. Le numéro de chaque rubrique est le même partout sur le site.'],
        quick:['Ton activité, en grand','En haut du Dashboard : ce que tu fais maintenant. Ta route de commerce, ton prochain event avec son compte à rebours, ta livraison… avec les étapes faites, en cours et à venir.'],
        deps:['Les tâches en cours','Tes départs et tes rendez-vous à l\'heure près : jobs, raffinages, livraisons. Un coup d\'œil suffit pour savoir ce qui t\'attend.'],
        next:['La prochaine action','Une seule chose à faire, la plus urgente. Les actions importantes se valident en maintenant le bouton enfoncé : pas de fausse manœuvre.'],
        activity:['L\'activité de la semaine','Ce que la communauté a fait ces 7 derniers jours : jobs, livraisons, aUEC gagnés. Le pouls du \'verse.'],
        market:['Le Market','Les objets, les blueprints et les demandes des joueurs, rangés comme des caisses dans un hangar. Ouvre une caisse pour voir l\'annonce et contacter le vendeur.'],
        jobs:['Le tableau des jobs','Primes, escortes, taxi, events… les contrats publiés par les joueurs. Maintiens « Rejoindre » pour monter à bord ; l\'organisateur valide ta mission à la fin.'],
        org:['Ton organisation','Ton QG : la prochaine sortie et son équipage, la semaine jour par jour, les jobs réservés aux tiens (à vos couleurs partout), tes membres. Un lien collé sur ton Discord suffit pour les faire entrer.'],
        orgbrief:['L\'ordre du jour','Un titre, un mot, une photo : le chef ou un officier l\'écrit ici, et il s\'affiche aussi sur le dashboard de chaque membre. Il reste jusqu\'au prochain.'],
        orgtheme:['Le thème de l\'organisation','Un des quatre styles, aux couleurs et au logo de ton organisation. Le chef le crée, chaque membre le met ou l\'enlève ici.'],
        orgdir:['L\'annuaire','Toutes les organisations de CU, ce qu\'elles font et comment y entrer.'],
        sos:['À terre ? Appelle les secours','Deux gestes : où tu es, combien tu offres. Tous les pilotes en ligne reçoivent ton appel, le premier qui accepte vient te relever.'],
        trade:['Commerce','Ton activité, ton vaisseau, ta position : on calcule nos propres routes. La première part de là où tu es, pour gagner de l\'argent sans voyager loin. La carte suit ton vaisseau, puis montre tout le trajet.'],
        refinery:['Raffinerie','Du minerai déposé en jeu ? Note quoi, où et le temps restant : le compte à rebours s\'affiche sur le site et dans l\'overlay, et une alerte te prévient quand c\'est prêt.'],
        create:['Créer','Un job, un event, un équipage, un objet à vendre, une commande, ta radio… Toutes les créations partent de ce bouton, une question par écran.'],
        msgs:['La messagerie','Tes conversations, les demandes pour rejoindre tes jobs (à accepter d\'un clic) et les échanges avec les vendeurs.'],
        online:['Les joueurs en ligne','Qui est connecté, qui est dispo en équipage ou en coursier. Un clic pour lui écrire.'],
        music:['La radio de bord','En bas du menu, « Hors service » : les stations créées par les joueurs. Lance-en une pendant tes trajets quantum.'],
        myradio:['Crée ta radio','La radio, c\'est vous : ta station avec ta pochette et jusqu\'à 10 morceaux. Un admin l\'écoute, puis elle passe à l\'antenne pour tous.'],
        arcade:['L\'arcade','Des jeux pour les trajets : Soute, Embuscade dans Pyro, Assaut au sol, et des échecs Drake en différé contre un autre joueur.'],
        chess:['Échecs Drake Interplanetary','Un échiquier en 3D aux couleurs de Drake, en 1 contre 1 et en différé : défie un joueur, puis jouez chacun à votre rythme.'],
        pilot:['Ton profil','Ton pseudo RSI, la langue, les sons, le style du site… et le bouton pour revoir cette visite.'],
        style:['Ton Couriers United à toi','Quatre styles : Terminal, Néon, Matériel de bord, Rétro. Chacun a ses couleurs, son fond et ses animations. L\'overlay suit ton choix.'],
        company:['Ton profil','Ta bannière avec son cadre animé, ton logo, tes chiffres, et tout le reste en onglets : annonces, blueprints, recherches, carrière, succès. Les autres joueurs voient exactement la même page.'],
        overlay:['L\'overlay en jeu','Tout Couriers United par-dessus Star Citizen : ton dashboard, les jobs, le commerce, la messagerie, sans Alt+Tab. À installer depuis le Microsoft Store (page Overlay, dans la FAQ).']
      }
    },
    en:{
      k:'Guided tour', skip:'Skip the tour', next:'Next', prev:'Back', end:'Finish', go:'Start the tour', later:'Later',
      boot:['Link established · Couriers United spaceport', 'Pilot identification', 'Flight plan · 5 chapters · 2 minutes'],
      pilot:'Pilot', guest:'guest',
      hiT:'Welcome aboard', hiS:'Player-run jobs, crews that form live, trade routes computed for you and careers to climb. Let us show you around the ship.',
      byeK:'End of the tour', byeT:'Ready for launch', byeS:'You know the ship. Take your first job, run a route or form a crew: your career starts now. You can replay this tour from your profile, at the bottom of the menu.',
      byeGo:'See the jobs', replay:'Replay the guided tour', target:'Target', chap:'Chapter',
      nwK:'What\'s new', nwHey:'Hey', nwOne:'New feature on the site', nwMany:'{n} new features on the site', nwSee:'Show me', nwSkip:'Skip', nwEnd:'Finish', nwLong:'long time no see!', nwLongS:'{n} new features since your last visit. Here are the essentials in a few steps.', nwMore:'and {n} more', nwLongGo:'Show me', nwLater:'Later',
      chaps:['The bridge', 'Market and jobs', 'Onboard tools', 'Life aboard', 'In game'],
      steps:{
        nav:['The ship\'s menu','The whole site lives here: Dashboard, Market, Jobs, Trade, Refinery, your shop and your organization. Each section keeps the same number everywhere on the site.'],
        quick:['Your activity, up front','At the top of the Dashboard: what you\'re doing now. Your trade route, your next event with its countdown, your delivery… with the steps done, in progress and to come.'],
        deps:['Ongoing tasks','Your departures and appointments to the minute: jobs, refining, deliveries. One glance tells you what\'s next.'],
        next:['Next action','One thing to do, the most urgent. Important actions are confirmed by holding the button down: no mistakes.'],
        activity:['This week\'s activity','What the community did over the last 7 days: jobs, deliveries, aUEC earned. The pulse of the \'verse.'],
        market:['The Market','Items, blueprints and player requests, stacked like crates in a hangar. Open a crate to see the listing and contact the seller.'],
        jobs:['The job board','Bounties, escorts, taxi, events… contracts posted by players. Hold "Join" to get aboard; the host approves your mission at the end.'],
        org:['Your organization','Your HQ: the next outing and its crew, the week day by day, the jobs reserved for your own (in your colours everywhere), your members. One link pasted on your Discord is enough to let them in.'],
        orgbrief:['The order of the day','A title, a few words, a photo: the leader or an officer writes it here, and it also shows on every member\'s dashboard. It stays until the next one.'],
        orgtheme:['Organization theme','One of the four styles, in your organization\'s colours and logo. The leader creates it, each member turns it on or off here.'],
        orgdir:['The directory','Every organization on CU, what they do and how to get in.'],
        sos:['Down? Call for a rescue','Two steps: where you are, how much you offer. Every pilot online gets your call, and the first to accept comes to get you.'],
        trade:['Trade','Your activity, your ship, your location: we compute our own routes. The first one starts where you are, to make money without travelling far. The map follows your ship, then shows the whole trip.'],
        refinery:['Refinery','Dropped ore off in game? Note what, where and the time left: the countdown shows on the site and in the overlay, and an alert tells you when it\'s ready.'],
        create:['Create','A job, an event, a crew, an item to sell, an order, your radio… Everything starts from this button, one question per screen.'],
        msgs:['Messages','Your conversations, requests to join your jobs (accept in one click) and chats with sellers.'],
        online:['Players online','Who\'s connected, who\'s available as crew or courier. One click to message them.'],
        music:['The onboard radio','At the bottom of the menu, "Off duty": stations made by players. Play one during your quantum jumps.'],
        myradio:['Create your radio','The radio is yours: your station with your cover and up to 10 tracks. An admin listens to it, then it goes on air for everyone.'],
        arcade:['The arcade','Games for the trip: Cargo Hold, Pyro Ambush, Ground Assault, and Drake chess by correspondence against another player.'],
        chess:['Drake Interplanetary chess','A 3D chessboard in Drake colours, 1 vs 1 by correspondence: challenge a player, then you each play at your own pace.'],
        pilot:['Your profile','Your RSI handle, language, sounds, the site style… and the button to replay this tour.'],
        style:['Make Couriers United yours','Four styles: Terminal, Neon, Ship hardware, Retro. Each has its own colours, background and animations. The overlay follows your choice.'],
        company:['Your profile','Your banner with its animated frame, your logo, your numbers, and the rest in tabs: listings, blueprints, wanted items, career, achievements. Other players see exactly the same page.'],
        overlay:['The in-game overlay','All of Couriers United on top of Star Citizen: your dashboard, jobs, trade and messages, no Alt+Tab. Install it from Microsoft Store (Overlay page, in the FAQ).']
      }
    }
  };

  function go(k){ try{ w.CU && w.CU.go(k); }catch(e){} }
  function nav(k){ return ['.sp-navm .navi[data-go="' + k + '"]', '.spx.sp-tabbar .tab[data-go="' + k + '"]']; }
  function on(k){ try{ return w.CU && w.CU.current && w.CU.current() === k; }catch(e){ return false; } }
  // étapes : ch = chapitre ; sel = cible (premier sélecteur visible) ; prep = navigation avant de viser ;
  // tap = le curseur clique d'abord ce bouton (tapIf : seulement si utile), puis afterTap fait ce que le clic ferait
  var TOUR_STEPS = [
    { k:'hi' },
    { k:'nav',      ch:0, sel:['.spx.sp-nav .navs', '.spx.sp-tabbar'], prep:function(){ go('orders'); } },
    { k:'quick',    ch:0, sel:['.sp-main .sp-mission', '.sp-main .sp-mhero'], prep:function(){ go('orders'); } },
    { k:'deps',     ch:0, sel:['.sp-main .sp-grid > section.plate:not(.sp-mission):not(.og-bd)', '.sp-main .sp-mtasks', '.sp-main .sp-mhero'], prep:function(){ go('orders'); } },
    { k:'next',     ch:0, sel:['.sp-main .sp-next', '.sp-main .sp-mtodo', '.sp-main .sp-mhero .sp-mgo'], prep:function(){ go('orders'); }, tap:['.sp-main .sp-next [data-hold]', '.sp-main .sp-mtodo', '.sp-main .sp-mhero .sp-mgo .btn'], noClick:true },
    { k:'activity', ch:0, sel:['.sp-main .sp-actw'], prep:function(){ go('orders'); } },
    { k:'market',   ch:1, sel:['.sp-main .sp-crates', '.sp-main .sp-mk'], tap:nav('market'), tapIf:function(){ return !on('market'); }, afterTap:function(){ go('market'); } },
    { k:'jobs',     ch:1, sel:['.sp-main .sp-jlist > .sp-jcard', '.sp-main .sp-jlist'], tap:nav('jobs'), tapIf:function(){ return !on('jobs'); }, afterTap:function(){ go('jobs'); } },
    { k:'sos',      ch:1, sel:['.sp-main .sp-sos'], prep:function(){ if(!on('jobs')) go('jobs'); } },
    { k:'org',      ch:1, sel:['.cu-orgp .og-duo', '.cu-orgp .og-next', '.cu-orgp'], tap:nav('org'), tapIf:function(){ return !on('org'); }, afterTap:function(){ go('org'); } },
    { k:'orgbrief', ch:1, sel:['.cu-orgp .og-br', '.cu-orgp .og-next', '.cu-orgp .og-duo', '.cu-orgp'], prep:function(){ if(!on('org')) go('org'); if(w.CUOrg && w.CUOrg.mine()) w.CUOrg.open('qg'); }, tap:['.cu-orgp .og-br [data-og="bedit"]'], tapIf:function(){ return !!d.querySelector('.cu-orgp .og-br [data-og="bedit"]'); }, noClick:true },
    { k:'orgtheme', ch:1, sel:['.cu-orgp .og-tm', '.cu-orgp .og-duo', '.cu-orgp .og-h', '.cu-orgp'], prep:function(){ go('org'); }, news:true },
    { k:'orgdir',   ch:1, sel:['.cu-orgp .og-list', '.cu-orgp'], prep:function(){ if(!on('org')) go('org'); }, tap:['.cu-orgp [data-ogt="all"]'], tapIf:function(){ var b = d.querySelector('.cu-orgp [data-ogt="all"]'); return !!b && b.getAttribute('aria-pressed') !== 'true'; }, afterTap:function(){ if(w.CUOrg) w.CUOrg.open('all'); } },
    // Commerce : le clic sur « Commerce », puis le parcours se joue tout seul (CUTrade.demo) jusqu'à la carte de la route
    { k:'trade',    ch:2, sel:['body.sp-tmap .sp-trade .ds-fn-step:not([hidden])', '.sp-trade:not([hidden])'], live:true, tap:nav('trade'), tapIf:function(){ return !on('trade'); }, afterTap:function(){ go('trade'); peek(true); }, prep:function(){ if(on('trade')) peek(true); }, wide:true },
    { k:'refinery', ch:2, sel:['#cuRefPage:not([hidden]) .ds-fn-rail', '#cuRefPage:not([hidden]) .ds-fn-stage'], tap:nav('refinery'), tapIf:function(){ return !on('refinery'); }, afterTap:function(){ go('refinery'); try{ w.scrollTo(0, 0); }catch(e){} } },
    { k:'create',   ch:3, sel:['.spx.sp-top [data-act="create"]', '.spx.sp-top .sp-mplus'], prep:function(){ go('orders'); } },
    { k:'msgs',     ch:3, sel:['.spx.sp-top .messages-btn'] },
    { k:'online',   ch:3, sel:['.spx.sp-top .sp-onl'] },
    { k:'music',    ch:3, sel:['.cu-mp-pop:not([hidden])', '.sp-navf .navi[data-go="radio"]'], tap:['.sp-navf .navi[data-go="radio"]'],
      tapIf:function(){ return !(w.CUMusic && w.CUMusic.panelOpen && w.CUMusic.panelOpen()); }, afterTap:function(){ music(true); } },
    { k:'myradio',  ch:3, sel:['.cu-mp-pop:not([hidden]) .cu-mp-mk', '.cu-mp-pop:not([hidden])'], prep:function(){ radioCard(); } },
    { k:'arcade',   ch:3, sel:['#cuArcPage:not([hidden]) .cu-arc-grid', '.sp-navf .navi[data-go="arcade"]'], tap:['.sp-navf .navi[data-go="arcade"]'],
      tapIf:function(){ return !on('arcade'); }, afterTap:function(){ if(w.CUArcade && w.CUArcade.desktop()) go('arcade'); } },
    { k:'chess',    ch:3, sel:['#cuArcPage:not([hidden]) .cu-arc-gc.is-chess'], prep:function(){ var pg = d.getElementById('cuArcPage'); if(pg && !pg.hidden && pg.querySelector('.cu-chs') && w.CUArcade) w.CUArcade.lobby(); }, news:true },
    { k:'pilot',    ch:3, sel:['.sp-navf .sp-me', '.spx.sp-top .sp-mav'], prep:function(){ go('orders'); } },
    { k:'style',    ch:3, sel:['#settingsPanel:not([hidden]) .cu-me-view.is-on', '#settingsPanel:not([hidden])'], tap:['.sp-navf .sp-me', '.spx.sp-top .sp-mav'], tapIf:function(){ return !stylesOpen(); }, afterTap:function(){ styles(true); } },
    { k:'company',  ch:3, sel:['.sp-cohost:not([hidden]) .cu-ph'], tap:nav('company'), tapIf:function(){ return !on('company'); }, afterTap:function(){ go('company'); try{ w.scrollTo(0, 0); }catch(e){} }, news:true },
    { k:'overlay',  ch:4, scene:true },
    { k:'bye' }
  ];
  var STEPS = TOUR_STEPS, NEWS = null;   // NEWS = nouveautés en cours de présentation (sinon : visite complète)
  var reduced = (function(){ try{ return w.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } })();
  function lang(){ try{ return LANG === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function T(){ return TX[lang()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function uid(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function prof(){ try{ return profile || null; }catch(e){ return null; } }
  function LSK(){ return 'cu-tour-done:' + (uid() || '-'); }
  function doneLocal(){ try{ return localStorage.getItem(LSK()) === '1'; }catch(e){ return false; } }
  function visible(el){ if(!el || el.hidden) return false; var r = el.getBoundingClientRect(); if(r.width < 4 || r.height < 4) return false; var cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0; }
  function find(sels){ for(var i = 0; i < (sels || []).length; i++){ var list = d.querySelectorAll(sels[i]); for(var j = 0; j < list.length; j++){ if(visible(list[j])) return list[j]; } } return null; }
  function wait(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function name(){ var p = prof(); return p ? (p.rsi_handle || p.discord_username || '') : ''; }
  function ripple(el, big){ try{ if(!w.CUQ || !w.CUQ.ripple) return; var r = el ? el.getBoundingClientRect() : null; w.CUQ.ripple(r ? r.left + r.width / 2 : w.innerWidth / 2, r ? r.top + r.height / 2 : w.innerHeight / 2, big); }catch(e){} }
  function decrypt(el, txt){ if(!el) return; if(!reduced && w.CUQ && w.CUQ.decrypt) try{ w.CUQ.decrypt(el, txt, 520); return; }catch(e){} el.textContent = txt; }

  // le logo 2027 du site (même SVG que le menu), pour la séquence d'ouverture
  var LOGO = '';
  try{ fetch('/cu-logo-2027-live.svg?v=1').then(function(r){ return r.ok ? r.text() : ''; }).then(function(t){ LOGO = t || ''; }).catch(function(){}); }catch(e){}

  var root = null, hole = null, card = null, link = null, tag = null, i = 0, target = null, running = false, busy = false;

  function build(){
    root = d.createElement('div'); root.className = 'cu-tv' + (reduced ? ' is-reduced' : ''); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', T().k);
    root.innerHTML =
      '<div class="cu-tv-hole is-none" aria-hidden="true"><b class="c1"></b><b class="c2"></b><b class="c3"></b><b class="c4"></b><i class="cu-tv-sweep"></i></div>' +
      '<span class="cu-tv-tag" aria-hidden="true"></span>' +
      '<svg class="cu-tv-link" aria-hidden="true"><path d=""/><circle r="3.5"/></svg>' +
      '<div class="cu-tv-card" aria-live="polite"></div>' +
      '<button type="button" class="cu-tv-skip" data-t="skip"><span>' + esc(T().skip) + '</span><kbd>Échap</kbd></button>';
    hole = root.querySelector('.cu-tv-hole'); card = root.querySelector('.cu-tv-card'); link = root.querySelector('.cu-tv-link'); tag = root.querySelector('.cu-tv-tag');
    root.addEventListener('click', function(e){
      var b = e.target.closest('[data-t]'); if(!b) return;
      var a = b.getAttribute('data-t');
      if(a === 'skip') finish(); else if(a === 'next') next(); else if(a === 'prev') prev(); else if(a === 'end') finish();
      else if(a === 'jobs'){ finish(); go('jobs'); }
      else if(a === 'dot'){ var n = +b.getAttribute('data-n'); if(n && n !== i) show(n, n > i ? 1 : -1); }
    });
    d.body.appendChild(root); d.body.classList.add('cu-tv-on');
    requestAnimationFrame(function(){ root.classList.add('on'); });
  }
  function count(){ return STEPS.filter(function(s){ return s.k !== 'hi' && s.k !== 'bye'; }).length; }
  // progression : un segment par étape, regroupés par chapitre
  function bar(){
    var n = count(), h = '<div class="cu-tv-bar" aria-hidden="true">', last = -1;
    for(var k = 1; k <= n; k++){
      var s = STEPS[k], ch = s && s.ch != null ? s.ch : 0;
      if(last !== -1 && ch !== last) h += '<span class="gap"></span>';
      last = ch;
      h += '<i class="' + (k < i ? 'done' : k === i ? 'cur' : '') + '" data-t="dot" data-n="' + k + '"></i>';
    }
    return h + '</div>';
  }
  // séquence d'ouverture / de fin : radar et anneaux, journal de bord qui s'écrit, titre qui arrive comme un signal
  function sceneHtml(kind){
    var t = T(), nm = name();
    var rings = '<div class="cu-tv-rings" aria-hidden="true"><i></i><i></i><i></i><i></i><b class="sw"></b></div>';
    if(kind === 'hi'){
      return '<div class="cu-tv-scene is-hi">' + rings +
        '<div class="cu-tv-logo" aria-hidden="true">' + LOGO + '</div>' +
        '<ol class="cu-tv-log">' +
          '<li style="--i:0"><span>' + esc(t.boot[0]) + '</span><b>OK</b></li>' +
          '<li style="--i:1"><span>' + esc(t.boot[1]) + '</span><b>' + esc(nm || t.guest) + '</b></li>' +
          '<li style="--i:2"><span>' + esc(t.boot[2]) + '</span><b>›</b></li></ol>' +
        '<h2 class="cu-tv-big" data-dec="' + esc(t.hiT) + '">' + esc(t.hiT) + '</h2>' +
        (nm ? '<div class="cu-tv-who"><span>' + esc(t.pilot) + '</span><b>' + esc(nm) + '</b></div>' : '') +
        '<p>' + esc(t.hiS) + '</p>' +
        '<div class="cu-tv-acts"><button type="button" class="btn-primary" data-t="next">' + esc(t.go) + ' ›</button><button type="button" class="btn-secondary" data-t="skip">' + esc(t.later) + '</button></div></div>';
    }
    if(kind === 'overlay'){
      var st = t.steps.overlay;
      return '<div class="cu-tv-scene is-ov">' + rings +
        '<div class="cu-tv-k"><i></i>' + esc(t.chap) + ' 05 · ' + esc(t.chaps[4]) + '<em>' + pad(i) + ' / ' + pad(count()) + '</em></div>' +
        '<div class="cu-tv-ovmock" aria-hidden="true"><div class="g"></div><div class="p l"><i></i><i></i><i></i><i></i></div><div class="p r"><i></i><i></i></div><div class="pill"></div></div>' +
        '<h2 class="cu-tv-big" data-dec="' + esc(st[0]) + '">' + esc(st[0]) + '</h2><p>' + esc(st[1]) + '</p>' + bar() +
        '<div class="cu-tv-acts"><button type="button" class="btn-secondary" data-t="prev">‹ ' + esc(t.prev) + '</button><button type="button" class="btn-primary" data-t="next">' + esc(t.next) + ' ›</button></div></div>';
    }
    // fin : compte à rebours en volets, puis les étoiles s'étirent (vitesse quantique)
    return '<div class="cu-tv-scene is-bye">' + rings + '<div class="cu-tv-warp" aria-hidden="true">' + Array.apply(null, Array(36)).map(function(_, k){ return '<i style="--a:' + (k * 10) + 'deg;--d:' + ((k * 37) % 9) / 10 + 's"></i>'; }).join('') + '</div>' +
      '<div class="cu-tv-k"><i></i>' + esc(t.byeK) + '</div>' +
      '<div class="cu-tv-cd" aria-hidden="true"><b>3</b><b>2</b><b>1</b></div>' +
      '<h2 class="cu-tv-big" data-dec="' + esc(t.byeT) + '">' + esc(t.byeT) + '</h2><p>' + esc(t.byeS) + '</p>' +
      '<div class="cu-tv-acts"><button type="button" class="btn-primary" data-t="jobs">' + esc(t.byeGo) + ' ›</button><button type="button" class="btn-secondary" data-t="end">' + esc(t.end) + '</button></div></div>';
  }
  function newsHtml(){
    var t = T(), L = lang();
    if(NEWS.length > 2){
      // retour après une longue absence : une phrase et les titres seulement ; la visite qui suit ne montre que les parties nouvelles
      var shown = NEWS.slice(0, 5);
      return '<div class="cu-tv-scene is-news"><div class="cu-tv-k"><i></i>' + esc(t.nwK) + ' · ' + esc(t.nwMany.replace('{n}', NEWS.length)) + '</div>' +
        '<h2 class="cu-tv-big">' + esc(t.nwHey) + (name() ? ' <span>' + esc(name()) + '</span>' : '') + ', ' + esc(t.nwLong) + '</h2>' +
        '<p>' + esc(t.nwLongS.replace('{n}', NEWS.length)) + '</p>' +
        '<ul class="cu-tv-nwl">' + shown.map(function(x, k){ var c = x[L] || x.fr; return '<li style="--i:' + k + '">' + esc(c.t) + '</li>'; }).join('') +
          (NEWS.length > shown.length ? '<li class="more" style="--i:' + shown.length + '">' + esc(t.nwMore.replace('{n}', NEWS.length - shown.length)) + '</li>' : '') + '</ul>' +
        '<div class="cu-tv-acts"><button type="button" class="btn-primary" data-t="next">' + esc(t.nwLongGo) + ' ›</button><button type="button" class="btn-secondary" data-t="skip">' + esc(t.nwLater) + '</button></div></div>';
    }
    return '<div class="cu-tv-scene is-news"><div class="cu-tv-k"><i></i>' + esc(t.nwK) + ' · ' + esc(NEWS.length > 1 ? t.nwMany.replace('{n}', NEWS.length) : t.nwOne) + '</div>' +
      '<h2 class="cu-tv-big">' + esc(t.nwHey) + (name() ? ' <span>' + esc(name()) + '</span>' : '') + ',</h2>' +
      NEWS.map(function(x){ var c = x[L] || x.fr; return '<div class="cu-tv-nw"><b>' + esc(c.t) + '</b><p>' + esc(c.s) + '</p></div>'; }).join('') +
      '<div class="cu-tv-acts"><button type="button" class="btn-primary" data-t="next">' + esc(t.nwSee) + ' ›</button><button type="button" class="btn-secondary" data-t="skip">' + esc(t.nwSkip) + '</button></div></div>';
  }
  function renderCard(s){
    var t = T(), n = count(), last = i === STEPS.length - 1, scene = !!(s.k === 'hi' || s.k === 'bye' || s.scene);
    var html;
    if(s.k === 'hi' && NEWS) html = newsHtml();
    else if(s.k === 'hi') html = sceneHtml('hi');
    else if(s.k === 'bye') html = sceneHtml('bye');
    else if(s.scene) html = sceneHtml(s.k);
    else {
      var st = t.steps[s.k], ch = s.ch || 0;
      html = '<div class="cu-tv-in">' +
        '<div class="cu-tv-k"><i></i>' + esc(NEWS ? t.nwK : t.chap + ' ' + pad(ch + 1) + ' · ' + t.chaps[ch]) + '</div>' +
        '<div class="cu-tv-head"><span class="cu-tv-n" aria-hidden="true">' + pad(i) + '</span><h3 data-dec="' + esc(st[0]) + '">' + esc(st[0]) + '</h3></div>' +
        '<p>' + esc(st[1]) + '</p>' + bar() +
        '<div class="cu-tv-nav"><button type="button" class="btn-secondary btn-sm" data-t="prev"' + (i <= 1 ? ' disabled' : '') + '>‹ ' + esc(t.prev) + '</button>' +
        '<span class="cu-tv-of">' + pad(i) + ' / ' + pad(n) + '</span>' +
        '<button type="button" class="btn-primary btn-sm" data-t="next">' + (last ? esc(t.nwEnd) : esc(t.next) + ' ›') + '</button></div></div>';
    }
    card.classList.toggle('is-scene', scene);
    root.classList.toggle('is-scene', scene);
    root.setAttribute('data-k', s.k);
    card.innerHTML = html;
    var h = card.querySelector('[data-dec]'); if(h) decrypt(h, h.getAttribute('data-dec'));
    var f = card.querySelector('[data-t="next"], [data-t="jobs"]'); if(f) try{ f.focus({ preventScroll:true }); }catch(e){}
  }

  // cadre à équerres autour de la cible + console à côté + fil qui les relie
  function place(){
    if(!root) return;
    var vw = w.innerWidth, vh = w.innerHeight, mobile = vw < 700;
    var st0 = STEPS[i];
    if(target && (!target.isConnected || (st0 && st0.live && !busy))){ var nt = st0 && st0.sel ? find(st0.sel) : null; if(nt || !target.isConnected) target = nt; }   // la page a redessiné l'élément (ou le parcours a avancé) : on le retrouve
    if(!target){
      hole.classList.add('is-none'); tag.classList.remove('on'); link.classList.remove('on');
      hole.style.left = (vw / 2) + 'px'; hole.style.top = (vh / 2) + 'px'; hole.style.width = '0px'; hole.style.height = '0px';
      card.style.left = ''; card.style.top = ''; card.removeAttribute('data-side');
      return;
    }
    var r = target.getBoundingClientRect(), pad0 = 10;
    var x = Math.max(4, r.left - pad0), y = Math.max(4, r.top - pad0), ww = Math.min(vw - 8 - x, r.width + pad0 * 2), hh = Math.min(vh - 8 - y, r.height + pad0 * 2);
    hole.classList.remove('is-none');
    hole.style.left = x + 'px'; hole.style.top = y + 'px'; hole.style.width = ww + 'px'; hole.style.height = hh + 'px';
    tag.textContent = T().target + ' · ' + pad(i); tag.style.left = x + 'px'; tag.style.top = Math.max(4, y - 22) + 'px'; tag.classList.add('on');
    if(mobile){ card.style.left = ''; card.style.top = ''; card.setAttribute('data-side', (y + hh / 2) > vh * 0.55 ? 'top' : 'bottom'); link.classList.remove('on'); return; }
    var cw = card.offsetWidth || 400, ch = card.offsetHeight || 260, gap = 46, side, cx, cy;
    if(x + ww + gap + cw < vw - 16){ side = 'right'; cx = x + ww + gap; cy = y + hh / 2 - ch / 2; }
    else if(x - gap - cw > 16){ side = 'left'; cx = x - gap - cw; cy = y + hh / 2 - ch / 2; }
    else if(y + hh + gap + ch < vh - 16){ side = 'bottom'; cx = x + ww / 2 - cw / 2; cy = y + hh + gap; }
    else if(y - gap - ch > 16){ side = 'top'; cx = x + ww / 2 - cw / 2; cy = y - gap - ch; }
    else { side = 'over'; cx = vw - cw - 28; cy = vh - ch - 28; }   // cible plein écran (carte du commerce) : la console se pose dans un coin
    cx = Math.max(16, Math.min(vw - cw - 16, cx)); cy = Math.max(16, Math.min(vh - ch - 16, cy));
    card.setAttribute('data-side', side); card.style.left = cx + 'px'; card.style.top = cy + 'px';
    // le fil : du bord de la console au bord du cadre, en équerre
    var ax, ay, bx, by, path;
    if(side === 'right'){ ax = cx; ay = Math.max(cy + 24, Math.min(cy + ch - 24, y + hh / 2)); bx = x + ww; by = Math.max(y + 8, Math.min(y + hh - 8, ay)); path = 'M' + ax + ' ' + ay + 'H' + (ax + bx) / 2 + 'V' + by + 'H' + bx; }
    else if(side === 'left'){ ax = cx + cw; ay = Math.max(cy + 24, Math.min(cy + ch - 24, y + hh / 2)); bx = x; by = Math.max(y + 8, Math.min(y + hh - 8, ay)); path = 'M' + ax + ' ' + ay + 'H' + (ax + bx) / 2 + 'V' + by + 'H' + bx; }
    else if(side === 'bottom'){ ax = Math.max(cx + 24, Math.min(cx + cw - 24, x + ww / 2)); ay = cy; bx = Math.max(x + 8, Math.min(x + ww - 8, ax)); by = y + hh; path = 'M' + ax + ' ' + ay + 'V' + (ay + by) / 2 + 'H' + bx + 'V' + by; }
    else if(side === 'top'){ ax = Math.max(cx + 24, Math.min(cx + cw - 24, x + ww / 2)); ay = cy + ch; bx = Math.max(x + 8, Math.min(x + ww - 8, ax)); by = y; path = 'M' + ax + ' ' + ay + 'V' + (ay + by) / 2 + 'H' + bx + 'V' + by; }
    if(path){ link.querySelector('path').setAttribute('d', path); var c = link.querySelector('circle'); c.setAttribute('cx', bx); c.setAttribute('cy', by); link.classList.add('on'); }
    else link.classList.remove('on');
  }

  // Commerce : le parcours se joue tout seul le temps de son étape (CUTrade.demo), puis redevient celui du joueur
  var peeked = false;
  function peek(v){ if(v === peeked) return; peeked = v; try{ w.CUTrade && w.CUTrade.demo(v); }catch(e){} }
  // radio : un extrait en fondu pendant l'étape, puis la radio redevient comme le joueur l'avait laissée
  var musicPanel = false;
  function music(v){
    var M = w.CUMusic; if(!M) return;
    try{
      if(v){ if(!M.panelOpen()){ M.panel(true, { lang:lang }); musicPanel = true; } M.preview(true); }
      else{ M.preview(false); if(musicPanel){ musicPanel = false; M.panel(false); } }
    }catch(e){}
  }
  function radioCard(){
    var M = w.CUMusic; if(!M) return;
    try{ M.preview(false); if(!M.panelOpen()){ M.panel(true, { lang:lang }); musicPanel = true; }
      var bk = d.querySelector('.cu-mp-pop [data-mp="back"]'); if(bk) bk.click();
      var c = d.querySelector('.cu-mp-pop .cu-mp-mk'); if(c) c.scrollIntoView({ block:'nearest' }); }catch(e){}
  }

  // style du site : le menu du joueur s'ouvre sur « Apparence » le temps de l'étape
  function stylesOpen(){ var p = d.getElementById('settingsPanel'); return !!p && !p.hidden && p.getAttribute('data-at') === 'theme'; }
  function styles(v){
    var p = d.getElementById('settingsPanel'); if(!p) return;
    if(!v){ if(stylesOpen()) p.hidden = true; return; }
    p.hidden = false; if(w.CUMe){ w.CUMe.paint(); w.CUMe.view('theme'); }
  }

  async function show(n, dir){
    if(busy) return; busy = true;
    i = n; var s = STEPS[i];
    card.classList.add('out'); root.classList.remove('is-hit');
    if(s.k !== 'trade') peek(false);
    if(s.k !== 'style') styles(false);
    if(s.k !== 'music' && s.k !== 'myradio') music(false); else if(s.k === 'myradio' && w.CUMusic) try{ w.CUMusic.preview(false); }catch(e){}
    if(s.prep){ try{ s.prep(); }catch(e){} }
    target = null;
    if(s.tap){
      var tp = null, need = s.tapIf ? s.tapIf() : true;
      for(var k0 = 0; k0 < 15 && !tp; k0++){ tp = find(s.tap); if(!tp) await wait(100); }
      if(tp && need && w.CUKit && w.CUKit.tap){
        // 1) cadre + explication sur le bouton, 2) le curseur clique, 3) l'écran s'ouvre et le cadre le suit
        try{ var rt = tp.getBoundingClientRect(); if(rt.top < 0 || rt.bottom > w.innerHeight) tp.scrollIntoView({ block:'center' }); }catch(e){}
        if(s.noClick){ target = find(s.sel) || tp; }
        else target = tp;
        renderCard(s); place(); card.classList.remove('out'); ripple(tp);
        var mine = i; await wait(reduced ? 0 : 520);
        if(!running || i !== mine){ busy = false; return; }
        tapping = true; await w.CUKit.tap(tp); tapping = false;
        if(!running || i !== mine){ busy = false; return; }
        if(queued){ var q = queued; queued = 0; if(s.afterTap){ try{ s.afterTap(); }catch(e){} } busy = false; return q > 0 ? next() : prev(); }   // Suivant / Précédent cliqué pendant l'animation
        if(s.afterTap){ try{ s.afterTap(); }catch(e){} }
        if(s.noClick){ busy = false; return; }   // bouton à maintenir : on montre le geste, sans valider l'action
        target = null; card.classList.add('out'); await wait(reduced ? 60 : 480);
      }
      else if(s.afterTap && need){ try{ s.afterTap(); }catch(e){} }
    }
    if(s.sel){
      for(var k = 0; k < 25 && !target; k++){ target = find(s.sel); if(!target) await wait(100); }
      if(!target){ busy = false; var nx = i + (dir || 1); if(nx > STEPS.length - 1){ finish(); return; } return show(Math.max(1, nx), dir); }   // élément absent (téléphone, droits…) : étape sautée
      try{ var r0 = target.getBoundingClientRect(); if(r0.top < 0 || r0.bottom > w.innerHeight) target.scrollIntoView({ block:'center', behavior:reduced ? 'auto' : 'smooth' }); }catch(e){}
    }
    await wait(reduced ? 0 : 180);
    renderCard(s); place();
    requestAnimationFrame(function(){ card.classList.remove('out'); place(); root.classList.add('is-hit'); });
    ripple(target, s.k === 'hi' || s.k === 'bye' || s.scene);
    setTimeout(place, 380); setTimeout(place, 1000);
    busy = false;
  }
  var tapping = false, queued = 0;
  function next(){ if(tapping){ queued = 1; return; } if(i < STEPS.length - 1) show(i + 1, 1); else finish(); }
  function prev(){ if(tapping){ queued = -1; return; } if(i > 1) show(i - 1, -1); }
  function onKey(e){
    if(!running) return;
    if(e.key === 'Escape'){ e.preventDefault(); finish(); }
    else if(e.key === 'ArrowRight' || (e.key === 'Enter' && !(e.target && e.target.closest && e.target.closest('button')))){ e.preventDefault(); next(); }
    else if(e.key === 'ArrowLeft'){ e.preventDefault(); prev(); }
  }
  // nouveautés : la plus récente vue (ou passée) est retenue sur le profil, donc sur tous les appareils et dans l'overlay
  function NSK(){ return 'cu-news-seen:' + (uid() || '-'); }
  function pendingNews(){
    if(!w.CU_NEWS_PENDING) return [];
    var p = prof(), a = w.CU_NEWS_PENDING(p && p.news_seen || null), b = null;
    try{ b = localStorage.getItem(NSK()); }catch(e){}
    var lb = w.CU_NEWS_PENDING(b);
    var desk = !w.CUArcade || w.CUArcade.desktop();
    return a.filter(function(x){ return lb.indexOf(x) >= 0 && (desk || !x.desktop); });   // nouveautés « ordinateur » (arcade) : pas proposées sur téléphone
  }
  function markNews(){
    var top = (w.CU_NEWS || [])[0]; if(!top) return;
    try{ localStorage.setItem(NSK(), top.id); }catch(e){}
    var id = uid(), p = prof(); if(!id) return;
    if(p) p.news_seen = top.id;
    try{ sb.from('profiles').update({ news_seen:top.id }).eq('id', id).then(function(){}, function(){}); }catch(e){}
  }
  function markDone(){
    markNews();   // la visite complète montre déjà tout : rien de « nouveau » à présenter ensuite
    if(NEWS) return;
    try{ localStorage.setItem(LSK(), '1'); }catch(e){}
    var id = uid(), p = prof(); if(!id) return;
    if(p) p.tour_done_at = new Date().toISOString();
    try{ sb.from('profiles').update({ tour_done_at:new Date().toISOString() }).eq('id', id).then(function(){}, function(){}); }catch(e){}
  }
  function finish(){
    if(!running) return; running = false; markDone(); peek(false); music(false); styles(false);
    d.removeEventListener('keydown', onKey, true); w.removeEventListener('resize', place); w.removeEventListener('scroll', place, true);
    var r = root; root = null; r.classList.remove('on'); r.classList.add('bye'); d.body.classList.remove('cu-tv-on');
    setTimeout(function(){ r.remove(); }, reduced ? 0 : 520);
  }
  function start(news){
    if(running || !uid()) return; running = true;
    NEWS = news && news.length ? news : null;
    STEPS = NEWS ? newsSteps(NEWS) : TOUR_STEPS.filter(function(s){ return !s.news; });
    build(); i = 0;
    d.addEventListener('keydown', onKey, true); w.addEventListener('resize', place); w.addEventListener('scroll', place, true);
    show(0, 1);
    clearInterval(start.t); start.t = setInterval(function(){ if(running) place(); else clearInterval(start.t); }, 600);   // suit l'élément si la page bouge
  }
  // étapes d'une (ou plusieurs) nouveauté(s) : celles de la visite complète, citées par leur clé dans cu-news.js
  function newsSteps(news){
    var keys = [];
    news.slice().reverse().forEach(function(x){ (x.site || []).forEach(function(k){ if(keys.indexOf(k) < 0) keys.push(k); }); });
    return [{ k:'hi' }].concat(keys.map(function(k){ return TOUR_STEPS.filter(function(s){ return s.k === k; })[0]; }).filter(Boolean));
  }
  // lancement automatique : connecté, site prêt (aucun écran par-dessus) ; visite complète si jamais faite, sinon les nouveautés pas encore vues
  function due(){
    var p = prof(); if(!uid() || !p) return null;
    if(!(p.tour_done_at || doneLocal())) return 'tour';
    return pendingNews().length ? 'news' : null;
  }
  function ready(){
    if(!due()) return false;
    if(/^\/overlay/.test(location.pathname) || /[?&]overlay=1\b/.test(location.search) || d.documentElement.classList.contains('cu-ovengine')) return false;
    var block = ['#bootOverlay', '#rsiGateOverlay'].some(function(s){ var el = d.querySelector(s); return el && !el.hidden; });
    if(block || d.hidden) return false;
    if(d.querySelector('.cu-crew-ov, .cu-jmodal, .modal-overlay:not([hidden])')) return false;
    return !!d.querySelector('.spx.sp-nav .navs, .spx.sp-tabbar .tab');
  }
  var okSince = 0;
  setInterval(function(){
    if(running) return;
    if(ready()){ if(!okSince) okSince = Date.now(); else if(Date.now() - okSince > 1400){ if(due() === 'news') start(pendingNews()); else start(); } }
    else okSince = 0;
  }, 400);

  // « Revoir la visite guidée » : la ligne du menu du pilote (cu-me.js, data-me="tour") porte ce libellé
  function label(){ [].forEach.call(d.querySelectorAll('.cu-tour-replay .cu-me-l'), function(b){ if(b.textContent !== T().replay) b.textContent = T().replay; }); }
  setInterval(label, 1500);

  // site affiché dans l'overlay : la visite est celle de l'overlay
  var OV = null; try{ if(w.parent !== w && /[?&]overlay=1\b/.test(location.search)) OV = w.parent.CUOverlay || null; }catch(e){}
  if(OV){ w.CUTour = { start:OV.tour, news:OV.news, stop:function(){}, TX:TX }; return; }
  w.CUTour = { start:function(){ start(); }, news:function(all){ start(all ? (w.CU_NEWS || []).slice(0, 1) : pendingNews()); }, stop:function(){ finish(); }, TX:TX };
})();
