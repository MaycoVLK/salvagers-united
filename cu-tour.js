/* =====================================================================
   COURIERS UNITED · Visite guidée (première connexion Discord)
   - se lance une seule fois par joueur, une fois le site prêt (écran de démarrage et
     portail « pseudo RSI » terminés) ;
   - mémorisée dans profiles.tour_done_at (sql/2026-11-30-tour.sql) + localStorage en secours ;
   - un projecteur glisse d'un élément à l'autre, une carte explique, « Passer le tutoriel » partout ;
   - clavier : → / Entrée = suivant, ← = précédent, Échap = passer. Respecte prefers-reduced-motion.
   Relancer à la main : window.CUTour.start()
   NOUVEAUTÉS (cu-news.js) : le même moteur rejoue seulement les étapes d'une fonctionnalité qui vient de sortir,
   après une fenêtre « Hey <joueur>, nouvelle fonctionnalité sur le site · Voir / Passer » (window.CUTour.news())
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window;
  var TX = {
    fr:{
      k:'Visite guidée', skip:'Passer le tutoriel', next:'Suivant', prev:'Précédent', end:'Terminer', go:'Lancer la visite', dur:'2 minutes · 15 étapes',
      hiT:'Bienvenue à bord', hiS:'Couriers United, c\'est des jobs entre joueurs, des équipages qui se montent en direct, des coursiers qui livrent et des carrières à faire grimper. On te fait le tour en une minute ?',
      byeT:'Paré au décollage', byeS:'Tu connais l\'essentiel. Mets-toi dispo, accepte ton premier job et commence ta carrière. Tu peux revoir cette visite à tout moment depuis tes réglages.',
      byeGo:'Voir les jobs', replay:'Revoir la visite guidée',
      nwK:'Nouveauté', nwHey:'Hey', nwOne:'Nouvelle fonctionnalité sur le site', nwMany:'{n} nouvelles fonctionnalités sur le site', nwSee:'Voir', nwSkip:'Passer', nwEnd:'Terminer', nwLong:'ça fait longtemps !', nwLongS:'{n} nouveautés depuis ta dernière visite. Tu veux les voir ?', nwLongGo:'Voir les nouveautés', nwLater:'Plus tard', nwMore:'+ {n} autres',
      steps:{
        nav:['Ta navigation','Tout le site tient dans ce menu : Dashboard, Marché, Jobs et Mon entreprise. Il te suit partout.'],
        quick:['Actions rapides','Tes 3 raccourcis depuis le dashboard : te mettre dispo pour un équipage, « Commerce » pour l\'achat-revente et ta cargaison, et « Raffinerie » pour suivre tes minerais. Le reste se crée avec le bouton Créer.'],
        refinery:['Raffinerie','Tu viens de déposer du minerai en jeu ? Note où, quoi et le temps restant : un compte à rebours s\'affiche dans tes Priorités, sur le site et dans l\'overlay. Quand c\'est prêt, une notification reste à l\'écran jusqu\'à ce que tu cliques dessus.'],
        trade:['Commerce','Achat-revente ou cargaison à écouler : choisis ton activité, ton vaisseau ou ta ressource, puis ta position. En achat-revente, on calcule nos propres routes (pas celles que tout le monde fait sur UEX) : 3 routes à plusieurs arrêts (gain max, gros chargement d\'une seule ressource, petit budget, ou « Vaut le voyage » quand un système voisin rapporte nettement plus) : plusieurs terminaux pour remplir ta soute, puis les meilleures ventes. Clique une route : elle s\'anime sur la carte du système (molette ou pincement pour zoomer) et la feuille de route détaille quoi acheter et vendre à chaque arrêt. « Prendre cette route » en fait ta route en cours, sur le site et dans l\'overlay. Cargo volé ? L\'interrupteur « Marchandises volées » ne garde que les terminaux sans questions (et passe le site en mode pirate).'],
        arcade:['L\'arcade de bord','Trois jeux pour les trajets quantum : Soute (en solo ou en duel), Embuscade dans Pyro (escorte sans fin en F7A Hornet Mk II) et Assaut au sol, un char à piloter seul ou jusqu\'à 4 : pilote, anti-aérien, tourelle lourde, AA arrière. Invite ton équipage depuis « Jouer › Mode équipage ». Classements de la semaine et de tous les temps.'],
        chess:['Échecs Drake Interplanetary','Un échiquier en 3D aux couleurs de Drake, en 1 contre 1 et en différé : défie un joueur avec « Nouvelle partie », puis jouez chacun à votre rythme, même sur plusieurs jours. Ton adversaire est prévenu à chaque coup (site et overlay). Deux vues : 3D et dessus.'],
        music:['La radio de bord','Les stations créées par les joueurs. Ouvre-en une pour voir l\'album et choisir un titre, ou lance-la d\'un clic. Elle est rangée dans le coin « Hors service », en bas de la barre latérale (menu Plus sur téléphone). Ferme le lecteur : la musique continue, et un mini lecteur te suit en bas de l\'écran.'],
        myradio:['Crée ta radio','La radio, c\'est vous : crée ta station avec ta pochette et jusqu\'à 10 morceaux (tes créations, Suno…). Un admin l\'écoute, puis elle passe à l\'antenne pour tous les joueurs, sur le site et dans l\'overlay.'],
        jobs:['Le tableau des jobs','Primes, escortes, taxi, events… Les contrats publiés par les joueurs. Accepte-en un, joue, l\'organisateur valide ta mission.'],
        crew:['Ma dispo','Un clic pour dire « je suis prêt » : crewman ou coursier, de 1 à 4 h. Tu apparais sur le site, dans l\'overlay et sur Discord, puis ça se coupe tout seul.'],
        create:['Créer','Toutes les créations au même endroit, en tuiles : job, event, équipage, objet à vendre, blueprint, objet recherché, commande et ta radio. Puis une question par écran, avec l\'aperçu de ton annonce en direct.'],
        company:['Mon entreprise','Ton profil de pilote : rangs jobber, coursier et vendeur, succès débloqués, cadres animés et ton shop.'],
        online:['Joueurs en ligne','Qui est connecté maintenant, qui est dispo en crew ou en coursier. Un clic sur la bulle pour leur écrire.'],
        msgs:['Messagerie','Tes conversations, les demandes de participation à tes jobs (à approuver d\'un clic) et les échanges avec les vendeurs.'],
        settings:['Profil & réglages','Langue, sons, déconnexion… et le bouton pour revoir cette visite.'],
        overlay:['L\'overlay en jeu','Tout Couriers United par-dessus Star Citizen : alertes de jobs, messagerie, ta dispo et ta carrière, sans Alt+Tab. Installe-le depuis le Microsoft Store, lien dans la page Overlay du menu (Windows).']
      }
    },
    en:{
      k:'Guided tour', skip:'Skip the tutorial', next:'Next', prev:'Back', end:'Finish', go:'Start the tour', dur:'2 minutes · 15 steps',
      hiT:'Welcome aboard', hiS:'Couriers United is player-run jobs, crews that form live, couriers who deliver and careers to climb. Want the one-minute tour?',
      byeT:'Ready for launch', byeS:'You know the essentials. Set yourself available, take your first job and start your career. You can replay this tour any time from your settings.',
      byeGo:'See the jobs', replay:'Replay the guided tour',
      nwK:'What\'s new', nwHey:'Hey', nwOne:'New feature on the site', nwMany:'{n} new features on the site', nwSee:'Show me', nwSkip:'Skip', nwEnd:'Finish', nwLong:'long time no see!', nwLongS:'{n} new features since your last visit. Want to see them?', nwLongGo:'Show me what\'s new', nwLater:'Later', nwMore:'+ {n} more',
      steps:{
        nav:['Your navigation','The whole site lives in this menu: Dashboard, Market, Jobs and My company. It follows you everywhere.'],
        quick:['Quick actions','Your 3 shortcuts from the dashboard: go available for a crew, "Trade" for trading and your cargo, and "Refinery" to track your ores. Everything else is under the Create button.'],
        refinery:['Refinery','Just dropped ore off in game? Note where, what and the time remaining: a countdown shows in your Priorities, on the site and in the overlay. When it\'s ready, a notification stays on screen until you click it.'],
        trade:['Trade','Trading or cargo to offload: pick your activity, your ship or commodity, then your location. For trading, we compute our own routes (not the ones everyone runs on UEX): 3 multi-stop routes (max profit, single-commodity bulk haul, small budget, or "Worth the trip" when a neighbouring system pays much more): several terminals to fill your hold, then the best sales. Click a route: it animates on the system map (scroll or pinch to zoom) and the route sheet details what to buy and sell at each stop. "Take this route" makes it your current route, on the site and in the overlay. Stolen cargo? The "Stolen goods" switch keeps only no-questions-asked terminals (and turns the site into pirate mode).'],
        arcade:['The onboard arcade','Three games for quantum travel: Cargo Hold (solo or head-to-head), Pyro Ambush (endless escort in an F7A Hornet Mk II) and Ground Assault, a tank to drive alone or with up to 4: driver, anti-air, heavy turret, rear AA. Invite your crew from "Play › Crew mode". Weekly and all-time leaderboards.'],
        chess:['Drake Interplanetary chess','A 3D chessboard in Drake colours, 1 vs 1 and by correspondence: challenge a player with "New game", then you each play at your own pace, even over several days. Your opponent is notified on every move (website and overlay). Two views: 3D and top.'],
        music:['The onboard radio','Stations created by players. Open one to see the album and pick a track, or start it in one click. It lives in the "Off duty" corner at the bottom of the sidebar (More menu on phones). Close the player: the music keeps going and a mini player follows you at the bottom of the screen.'],
        myradio:['Create your radio','The radio is yours: create your station with your cover and up to 10 tracks (your own music, Suno…). An admin listens to it, then it goes on air for every player, on the site and in the overlay.'],
        jobs:['The job board','Bounties, escorts, taxi, events… Contracts posted by players. Accept one, play, the host approves your mission.'],
        crew:['My availability','One click to say "I\'m ready": crewman or courier, for 1 to 4 h. You show up on the site, in the overlay and on Discord, then it turns itself off.'],
        create:['Create','Everything you can create, in one place as tiles: job, event, crew, item for sale, blueprint, wanted item, order and your radio. Then one question per screen, with a live preview of your listing.'],
        company:['My company','Your pilot file: jobber, courier and seller ranks, unlocked achievements, animated frames and your shop.'],
        online:['Players online','Who\'s connected now, who\'s available as crew or courier. Click the bubble to message them.'],
        msgs:['Messages','Your conversations, join requests on your jobs (approve in one click) and chats with sellers.'],
        settings:['Profile & settings','Language, sounds, sign-out… and the button to replay this tour.'],
        overlay:['The in-game overlay','All of Couriers United on top of Star Citizen: job alerts, messages, your availability and your career, no Alt+Tab. Install it from Microsoft Store, linked on the Overlay page in the menu (Windows).']
      }
    }
  };
  // étapes : cible = premier sélecteur visible ; prep = navigation avant de viser
  var TOUR_STEPS = [
    { k:'hi' },
    { k:'nav',      sel:['#cuNav'], prep:function(){ go('orders'); } },
    { k:'quick',    sel:['#cuDeck .cu-dk-qa', '.cu-dk-qa'], prep:function(){ go('orders'); } },
    // tap : un curseur clique d'abord le bouton (on comprend comment ouvrir l'outil), puis afterTap le déplie
    // Commerce : on montre le clic sur « Commerce » dans le menu, puis le parcours se joue tout seul (CUTrade.demo)
    { k:'trade',    sel:['#cuTradePage:not([hidden]) .ds-fn-stage', '#cuNav .cu-nav-btn[data-k="trade"]'], tap:['#cuNav .cu-nav-btn[data-k="trade"]'],
      tapIf:function(){ var b = d.querySelector('#cuNav .cu-nav-btn[data-k="trade"]'), pg = d.getElementById('cuTradePage'); return !!(b && b.offsetParent) && !(pg && !pg.hidden); },
      prep:function(){ var b = d.querySelector('#cuNav .cu-nav-btn[data-k="trade"]'); if(!(b && b.offsetParent)){ go('trade'); peek(true); } },
      afterTap:function(){ go('trade'); peek(true); } },
    // Raffinerie : on montre le clic sur l'action rapide du dashboard, puis la page du parcours
    { k:'refinery', sel:['#cuRefPage:not([hidden]) .ds-fn-stage', '#cuDeck .cu-dk-q[data-dk="q-refinery"]'], tap:['#cuDeck .cu-dk-q[data-dk="q-refinery"]'],
      prep:function(){ var pg = d.getElementById('cuRefPage'); if(!(pg && !pg.hidden)) go('orders'); },
      tapIf:function(){ var b = d.querySelector('#cuDeck .cu-dk-q[data-dk="q-refinery"]'), pg = d.getElementById('cuRefPage'); return !!(b && b.offsetParent) && !(pg && !pg.hidden); },
      afterTap:function(){ go('refinery'); } },
    { k:'music',    sel:['.cu-mp-pop:not([hidden])', '#cuNav .cu-off-b[data-k="radio"]', '#cuNav .cu-nav-btn[data-k="more"]'], tap:['#cuNav .cu-off-b[data-k="radio"]'],
      tapIf:function(){ var b = d.querySelector('#cuNav .cu-off-b[data-k="radio"]'); return !!(b && b.offsetParent) && !(w.CUMusic && w.CUMusic.panelOpen()); }, afterTap:function(){ music(true); } },
    // radios des joueurs : la carte « Crée ta radio » (ou « Ma radio ») en bas de la liste des stations
    { k:'myradio',  sel:['.cu-mp-pop:not([hidden]) .cu-mp-mk', '.cu-mp-pop:not([hidden])', '#cuNav .cu-off-b[data-k="radio"]', '#cuNav .cu-nav-btn[data-k="more"]'], tap:['#cuNav .cu-off-b[data-k="radio"]'],
      prep:function(){ if(w.CUMusic && w.CUMusic.panelOpen()) radioCard(); },
      tapIf:function(){ var b = d.querySelector('#cuNav .cu-off-b[data-k="radio"]'); return !!(b && b.offsetParent) && !(w.CUMusic && w.CUMusic.panelOpen()); }, afterTap:function(){ radioCard(); } },
    // arcade : sur ordinateur seulement (sur téléphone, le bouton n'existe pas : l'étape est sautée)
    { k:'arcade',   sel:['#cuArcPage:not([hidden]) .cu-arc-grid', '#cuNav .cu-off-b[data-k="arcade"]'], tap:['#cuNav .cu-off-b[data-k="arcade"]'],
      tapIf:function(){ var b = d.querySelector('#cuNav .cu-off-b[data-k="arcade"]'); return !!(b && b.offsetParent); }, afterTap:function(){ if(w.CUArcade && w.CUArcade.desktop()) go('arcade'); } },
    // échecs : la borne de l'arcade (on montre le clic sur « Arcade » si la page n'est pas déjà affichée, comme pour l'étape précédente)
    { k:'chess',    sel:['#cuArcPage:not([hidden]) .cu-arc-gc.is-chess'], tap:['#cuNav .cu-off-b[data-k="arcade"]'],
      prep:function(){ var pg = d.getElementById('cuArcPage'); if(pg && !pg.hidden && pg.querySelector('.cu-chs') && w.CUArcade) w.CUArcade.lobby(); },
      tapIf:function(){ var b = d.querySelector('#cuNav .cu-off-b[data-k="arcade"]'), pg = d.getElementById('cuArcPage'); return !!(b && b.offsetParent) && !(pg && !pg.hidden && pg.querySelector('.cu-arc-gc.is-chess')); },
      afterTap:function(){ if(w.CUArcade && w.CUArcade.desktop()) go('arcade'); } },
    { k:'jobs',     sel:['#cuNav .cu-nav-btn[data-k="jobs"]'] },
    { k:'crew',     sel:['#cuCrew'], prep:function(){ go('jobs'); try{ w.CUJobs && w.CUJobs.setTab && w.CUJobs.setTab('board'); }catch(e){} } },
    { k:'create',   sel:['.create-wrap:not([hidden]) > .btn-primary:not([hidden])', '#cuCreate', '.cu-create'] },
    { k:'company',  sel:['#cuNav .cu-nav-btn[data-k="company"]'] },
    { k:'online',   sel:['#onlineBadgeBtn'] },
    { k:'msgs',     sel:['#messagesBtn'] },
    { k:'settings', sel:['.avatar-gear-btn'] },
    { k:'overlay',  sel:['#cuNav .cu-nav-btn[data-k="ingame"]', '#cuNav .cu-nav-btn[data-k="more"]'] },
    { k:'bye' }
  ];
  var STEPS = TOUR_STEPS, NEWS = null;   // NEWS = nouveautés en cours de présentation (sinon : visite complète)
  var reduced = (function(){ try{ return w.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } })();
  function lang(){ try{ return LANG === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function T(){ return TX[lang()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function uid(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function prof(){ try{ return profile || null; }catch(e){ return null; } }
  function go(k){ try{ w.CU && w.CU.go(k); }catch(e){} }
  function LSK(){ return 'cu-tour-done:' + (uid() || '-'); }
  function doneLocal(){ try{ return localStorage.getItem(LSK()) === '1'; }catch(e){ return false; } }
  function visible(el){ if(!el || el.hidden) return false; var r = el.getBoundingClientRect(); if(r.width < 4 || r.height < 4) return false; var cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0; }
  function find(sels){ for(var i = 0; i < (sels || []).length; i++){ var list = d.querySelectorAll(sels[i]); for(var j = 0; j < list.length; j++){ if(visible(list[j])) return list[j]; } } return null; }
  function wait(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }

  var root = null, hole = null, card = null, i = 0, target = null, running = false, raf = 0, busy = false;

  function build(){
    root = d.createElement('div'); root.className = 'cu-tour' + (reduced ? ' is-reduced' : ''); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', T().k);
    root.innerHTML = '<div class="cu-tour-hole is-none" aria-hidden="true"><i class="cu-tour-scan"></i><b class="c1"></b><b class="c2"></b><b class="c3"></b><b class="c4"></b></div>' +
      '<div class="cu-tour-card" aria-live="polite"></div>' +
      '<button type="button" class="cu-tour-skip" data-t="skip"><span>' + esc(T().skip) + '</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>';
    hole = root.querySelector('.cu-tour-hole'); card = root.querySelector('.cu-tour-card');
    root.addEventListener('click', function(e){
      var b = e.target.closest('[data-t]'); if(!b) return;
      var a = b.getAttribute('data-t');
      if(a === 'skip') finish(true); else if(a === 'next') next(); else if(a === 'prev') prev(); else if(a === 'end') finish(false);
      else if(a === 'jobs'){ finish(false); go('jobs'); }
    });
    d.body.appendChild(root);
    requestAnimationFrame(function(){ root.classList.add('on'); });
  }
  function count(){ return STEPS.filter(function(s){ return s.k !== 'hi' && s.k !== 'bye'; }).length; }
  function bar(){
    var n = count(), cur = Math.min(Math.max(i, 0), n);
    var h = '<div class="cu-tour-bar" aria-hidden="true">';
    for(var k = 1; k <= n; k++) h += '<i class="' + (k < cur ? 'done' : k === cur ? 'cur' : '') + '"></i>';
    return h + '</div>';
  }
  function hudSvg(){
    return '<svg class="cu-tour-radar" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56"/><circle cx="60" cy="60" r="38"/><circle cx="60" cy="60" r="20"/>' +
      '<path d="M60 2v116M2 60h116" class="ax"/><path class="sw" d="M60 60 L60 4 A56 56 0 0 1 108 32 Z"/><circle class="bl" cx="86" cy="38" r="3"/><circle class="bl b2" cx="38" cy="82" r="2.4"/></svg>';
  }
  function name(){ var p = prof(); return p ? (p.rsi_handle || p.discord_username || '') : ''; }

  function renderCard(s){
    var t = T(), n = count(), last = i === STEPS.length - 1;
    var html;
    if(s.k === 'hi' && NEWS && NEWS.length > 2){
      // retour après une longue absence : une phrase et les titres seulement (pas tous les textes, la fenêtre déborderait) ;
      // la visite qui suit ne montre que les parties nouvelles
      var Ll = lang(), shown = NEWS.slice(0, 5);
      html = '<div class="cu-tour-in cu-tour-hi is-news is-long">' + hudSvg() +
        '<div class="cu-tour-k"><i></i>' + esc(t.nwK) + ' · ' + esc(t.nwMany.replace('{n}', NEWS.length)) + '</div>' +
        '<h2>' + esc(t.nwHey) + (name() ? ' <span>' + esc(name()) + '</span>' : '') + ', ' + esc(t.nwLong) + '</h2>' +
        '<p>' + esc(t.nwLongS.replace('{n}', NEWS.length)) + '</p>' +
        '<ul class="cu-tour-nwl">' + shown.map(function(x, k){ var c = x[Ll] || x.fr; return '<li style="--i:' + k + '">' + esc(c.t) + '</li>'; }).join('') +
          (NEWS.length > shown.length ? '<li class="more" style="--i:' + shown.length + '">' + esc(t.nwMore.replace('{n}', NEWS.length - shown.length)) + '</li>' : '') + '</ul>' +
        '<div class="cu-tour-big"><button type="button" class="btn-primary" data-t="next">' + esc(t.nwLongGo) + ' ›</button>' +
        '<button type="button" class="btn-secondary" data-t="skip">' + esc(t.nwLater) + '</button></div></div>';
    } else if(s.k === 'hi' && NEWS){
      // fenêtre « nouveauté » : on salue le joueur, on nomme la (les) fonctionnalité(s), Voir / Passer
      var L = lang();
      html = '<div class="cu-tour-in cu-tour-hi is-news">' + hudSvg() +
        '<div class="cu-tour-k"><i></i>' + esc(t.nwK) + ' · ' + esc(NEWS.length > 1 ? t.nwMany.replace('{n}', NEWS.length) : t.nwOne) + '</div>' +
        '<h2>' + esc(t.nwHey) + (name() ? ' <span>' + esc(name()) + '</span>' : '') + ',</h2>' +
        NEWS.map(function(x){ var c = x[L] || x.fr; return '<div class="cu-tour-nw"><b>' + esc(c.t) + '</b><p>' + esc(c.s) + '</p></div>'; }).join('') +
        '<div class="cu-tour-big"><button type="button" class="btn-primary" data-t="next">' + esc(t.nwSee) + ' ›</button>' +
        '<button type="button" class="btn-secondary" data-t="skip">' + esc(t.nwSkip) + '</button></div></div>';
    } else if(s.k === 'hi'){
      html = '<div class="cu-tour-in cu-tour-hi">' + hudSvg() +
        '<div class="cu-tour-k"><i></i>' + esc(t.k) + ' · ' + esc(t.dur) + '</div>' +
        '<h2>' + esc(t.hiT) + (name() ? ',<br><span>' + esc(name()) + '</span>' : '') + '</h2><p>' + esc(t.hiS) + '</p>' +
        '<div class="cu-tour-big"><button type="button" class="btn-primary" data-t="next">' + esc(t.go) + ' ›</button>' +
        '<button type="button" class="btn-secondary" data-t="skip">' + esc(t.skip) + '</button></div></div>';
    } else if(s.k === 'bye'){
      html = '<div class="cu-tour-in cu-tour-hi is-bye">' + hudSvg() +
        '<div class="cu-tour-k"><i></i>' + esc(t.k) + ' · ' + n + '/' + n + '</div>' +
        '<h2>' + esc(t.byeT) + '</h2><p>' + esc(t.byeS) + '</p>' + bar() +
        '<div class="cu-tour-big"><button type="button" class="btn-primary" data-t="jobs">' + esc(t.byeGo) + ' ›</button>' +
        '<button type="button" class="btn-secondary" data-t="end">' + esc(t.end) + '</button></div></div>';
    } else {
      var st = t.steps[s.k];
      html = '<div class="cu-tour-in">' +
        '<div class="cu-tour-k"><i></i>' + esc(NEWS ? t.nwK : t.k) + '<em>' + (i < 10 ? '0' : '') + i + ' / ' + (n < 10 ? '0' : '') + n + '</em></div>' +
        '<h3>' + esc(st[0]) + '</h3><p>' + esc(st[1]) + '</p>' + bar() +
        '<div class="cu-tour-nav"><button type="button" class="btn-secondary btn-sm" data-t="prev"' + (i <= 1 ? ' disabled' : '') + '>‹ ' + esc(t.prev) + '</button>' +
        '<button type="button" class="btn-primary btn-sm" data-t="next">' + (last ? esc(t.nwEnd) : esc(t.next) + ' ›') + '</button></div>' +
        '<button type="button" class="cu-tour-skipm" data-t="skip">' + esc(t.skip) + ' ✕</button></div>';
    }
    card.classList.toggle('is-modal', s.k === 'hi' || s.k === 'bye');
    card.innerHTML = html;
    root.classList.toggle('is-modal', s.k === 'hi' || s.k === 'bye');
    var f = card.querySelector('[data-t="next"], [data-t="jobs"]'); if(f) try{ f.focus({ preventScroll:true }); }catch(e){}
  }

  // projecteur + carte autour de la cible
  function place(){
    if(!root) return;
    var vw = w.innerWidth, vh = w.innerHeight, mobile = vw < 700;
    // la page peut redessiner l'élément visé (rendu des Jobs…) : on le retrouve par son sélecteur
    if(target && !target.isConnected){ var st0 = STEPS[i]; target = st0 && st0.sel ? find(st0.sel) : null; }
    if(!target){
      hole.classList.add('is-none');
      hole.style.left = (vw / 2) + 'px'; hole.style.top = (vh / 2) + 'px'; hole.style.width = '0px'; hole.style.height = '0px';
      card.style.left = ''; card.style.top = ''; card.removeAttribute('data-side');
      return;
    }
    var r = target.getBoundingClientRect(), pad = 8;
    var x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), ww = Math.min(vw - 8, r.width + pad * 2), hh = Math.min(vh - 8, r.height + pad * 2);
    hole.classList.remove('is-none');
    hole.style.left = x + 'px'; hole.style.top = y + 'px'; hole.style.width = ww + 'px'; hole.style.height = hh + 'px';
    if(mobile){ card.style.left = ''; card.style.top = ''; card.setAttribute('data-side', (y + hh / 2) > vh * 0.55 ? 'top' : 'bottom'); return; }
    var cw = card.offsetWidth || 360, ch = card.offsetHeight || 220, gap = 18, side, cx, cy;
    if(x + ww + gap + cw < vw - 12){ side = 'right'; cx = x + ww + gap; cy = y + hh / 2 - ch / 2; }
    else if(y + hh + gap + ch < vh - 12){ side = 'bottom'; cx = x + ww / 2 - cw / 2; cy = y + hh + gap; }
    else if(y - gap - ch > 12){ side = 'top'; cx = x + ww / 2 - cw / 2; cy = y - gap - ch; }
    else { side = 'left'; cx = x - gap - cw; cy = y + hh / 2 - ch / 2; }
    cx = Math.max(12, Math.min(vw - cw - 12, cx)); cy = Math.max(12, Math.min(vh - ch - 84, cy));
    card.setAttribute('data-side', side); card.style.left = cx + 'px'; card.style.top = cy + 'px';
  }
  function loop(){ cancelAnimationFrame(raf); raf = requestAnimationFrame(function(){ place(); }); }

  // Commerce : le parcours se joue tout seul le temps de son étape (CUTrade.demo), puis redevient celui du joueur
  var peeked = false;
  // radio : un extrait en fondu pendant l'étape, puis la radio redevient comme le joueur l'avait laissée
  // (le panneau radio s'ouvre depuis « Hors service » ; on le referme seulement si c'est la visite qui l'a ouvert)
  var musicPanel = false;
  function music(on){
    var M = w.CUMusic; if(!M) return;
    try{
      if(on){ if(!M.panelOpen()){ M.panel(true, { lang:function(){ return LANGX(); } }); musicPanel = true; } M.preview(true); }
      else{ M.preview(false); if(musicPanel){ musicPanel = false; M.panel(false); } }
    }catch(e){}
  }
  // panneau radio ouvert sur la liste des stations, carte « Crée ta radio » à l'écran
  function radioCard(){
    var M = w.CUMusic; if(!M) return;
    try{ M.preview(false); if(!M.panelOpen()){ M.panel(true, { lang:function(){ return LANGX(); } }); musicPanel = true; }
      var bk = d.querySelector('.cu-mp-pop [data-mp="back"]'); if(bk) bk.click();
      var c = d.querySelector('.cu-mp-pop .cu-mp-mk'); if(c) c.scrollIntoView({ block:'nearest' }); }catch(e){}
  }
  function LANGX(){ try{ return LANG === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function peek(on){ if(on === peeked) return; peeked = on; try{ w.CUTrade && w.CUTrade.demo(on); }catch(e){} }
  async function show(n, dir){
    if(busy) return; busy = true;
    i = n; var s = STEPS[i];
    card.classList.add('out');
    if(s.k !== 'trade') peek(false);
    if(s.k !== 'music' && s.k !== 'myradio') music(false); else if(s.k === 'myradio' && w.CUMusic) w.CUMusic.preview(false);
    if(s.prep){ try{ s.prep(); }catch(e){} }
    target = null;
    if(s.tap){
      var tp = null, open = s.tapIf ? !s.tapIf() : false;
      for(var k0 = 0; k0 < 20 && !tp; k0++){ tp = find(s.tap); if(!tp) await wait(100); }
      if(tp && !open && w.CUKit && w.CUKit.tap){
        // 1) projecteur + explication sur le bouton, 2) le curseur clique, 3) l'outil se déplie et le projecteur le suit
        try{ var rt = tp.getBoundingClientRect(); if(rt.top < 0 || rt.bottom > w.innerHeight) tp.scrollIntoView({ block:'center', behavior:'auto' }); }catch(e){}
        target = tp; renderCard(s); place(); card.classList.remove('out');
        var mine = i; await wait(reduced ? 0 : 450);
        if(!running || i !== mine){ busy = false; return; }
        tapping = true; await w.CUKit.tap(tp); tapping = false;
        if(!running || i !== mine){ busy = false; return; }
        if(queued){ var q = queued; queued = 0; if(s.afterTap){ try{ s.afterTap(); }catch(e){} } busy = false; return q > 0 ? next() : prev(); }   // Suivant / Précédent cliqué pendant l'animation
      }
    }
    if(s.afterTap){ try{ s.afterTap(); }catch(e){} }
    if(s.tap && target && s.sel && s.sel.length > 1){ target = null; await wait(reduced ? 60 : 400); }   // après le clic : le projecteur passe du bouton au panneau qu'il ouvre
    if(s.sel){
      for(var k = 0; k < 20 && !target; k++){ target = find(s.sel); if(!target) await wait(100); }
      if(!target){ busy = false; if(i + (dir || 1) > STEPS.length - 1){ finish(false); return; } return show(Math.max(1, i + (dir || 1)), dir); }   // élément absent (mobile, droits…) : on saute l'étape
      try{ var r0 = target.getBoundingClientRect(); if(r0.top < 0 || r0.bottom > w.innerHeight) target.scrollIntoView({ block:'center', behavior:reduced ? 'auto' : 'smooth' }); }catch(e){}
    }
    await wait(reduced ? 0 : 160);
    renderCard(s); place();
    requestAnimationFrame(function(){ card.classList.remove('out'); place(); });
    setTimeout(place, 350); setTimeout(place, 900);
    busy = false;
  }
  var tapping = false, queued = 0;
  function next(){ if(tapping){ queued = 1; return; } if(i < STEPS.length - 1) show(i + 1, 1); else finish(false); }
  function prev(){ if(tapping){ queued = -1; return; } if(i > 1) show(i - 1, -1); }
  function onKey(e){
    if(!running) return;
    if(e.key === 'Escape'){ e.preventDefault(); finish(true); }
    else if(e.key === 'ArrowRight' || (e.key === 'Enter' && !(e.target && e.target.closest && e.target.closest('button')))){ e.preventDefault(); next(); }
    else if(e.key === 'ArrowLeft'){ e.preventDefault(); prev(); }
  }
  // nouveautés : la plus récente vue (ou passée) est retenue sur le profil, donc sur tous les appareils et dans l'overlay
  function NSK(){ return 'cu-news-seen:' + (uid() || '-'); }
  function pendingNews(){
    // vue sur le profil OU sur cet appareil (si la colonne news_seen manque encore) = vue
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
    if(!running) return; running = false; markDone(); peek(false); music(false);
    d.removeEventListener('keydown', onKey, true); w.removeEventListener('resize', loop); w.removeEventListener('scroll', loop, true);
    var r = root; root = null; r.classList.remove('on'); r.classList.add('bye');
    setTimeout(function(){ r.remove(); }, reduced ? 0 : 420);
  }
  function start(news){
    if(running || !uid()) return; running = true;
    NEWS = news && news.length ? news : null;
    STEPS = NEWS ? newsSteps(NEWS) : TOUR_STEPS;
    build(); i = 0;
    d.addEventListener('keydown', onKey, true); w.addEventListener('resize', loop); w.addEventListener('scroll', loop, true);
    show(0, 1);
    clearInterval(start.t); start.t = setInterval(function(){ if(running) place(); else clearInterval(start.t); }, 700);   // suit l'élément si la page bouge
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
    return !!d.querySelector('#cuNav');
  }
  var okSince = 0;
  setInterval(function(){
    if(running) return;
    if(ready()){ if(!okSince) okSince = Date.now(); else if(Date.now() - okSince > 1400){ if(due() === 'news') start(pendingNews()); else start(); } }
    else okSince = 0;
  }, 400);

  // « Revoir la visite guidée » dans le panneau réglages
  function addReplay(){
    var panel = d.getElementById('settingsPanel'); if(!panel || panel.querySelector('.cu-tour-replay')) return;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'btn-secondary cu-tour-replay';
    b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 5v3l2 1.5"/></svg><span></span>';
    b.addEventListener('click', function(e){ e.stopPropagation(); panel.hidden = true; start(); });
    var lo = panel.querySelector('.btn-logout'); if(lo) panel.insertBefore(b, lo.previousElementSibling && lo.previousElementSibling.tagName === 'HR' ? lo.previousElementSibling : lo); else panel.appendChild(b);
  }
  function label(){ var b = d.querySelector('.cu-tour-replay span'); if(b) b.textContent = T().replay; }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function(){ addReplay(); label(); }); else { addReplay(); label(); }
  setInterval(label, 1500);

  w.CUTour = { start:function(){ start(); }, news:function(all){ start(all ? (w.CU_NEWS || []).slice(0, 1) : pendingNews()); }, stop:function(){ finish(true); }, TX:TX };
})();
