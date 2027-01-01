/* =====================================================================
   COURIERS UNITED · Visite guidée en nuage de points (prototype « CU en points », validé le 27/12/2026)
   - proposée une seule fois par joueur : à la fin de la première connexion (cu-start.js), sinon une fois le site prêt ;
   - mémorisée dans profiles.tour_done_at (sql/2026-11-30-tour.sql) + localStorage en secours ;
   - 8 étapes d'une ou deux phrases. Les points encadrent la cible, un fil la relie à la carte, puis ils filent vers la suite
     (CUPts.shape.guide). Les clics sont montrés par le curseur du design system (CUKit.tap).
   - clavier : → / Entrée = suivant, ← = précédent, Échap = passer. Respecte prefers-reduced-motion.
   Relancer à la main : window.CUTour.start()
   NOUVEAUTÉS (cu-news.js) : le même moteur rejoue seulement les étapes d'une fonctionnalité qui vient de sortir (les étapes
   « news:true » ne servent qu'à ça), après une fenêtre « Hey <joueur>, nouvelle fonctionnalité · Voir / Passer » (window.CUTour.news())
   Styles : cu-tour.css (classes .cu-tv-*)
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window;
  var TX = {
    fr:{
      k:'Visite guidée', skip:'Passer la visite', next:'Suivant', prev:'Précédent', end:'Terminer', go:'Lancer la visite', later:'Plus tard',
      hiT:'Bienvenue à bord', hiS:'On te fait faire le tour ? Une minute.',
      byeK:'Fin de la visite', byeT:'Paré au décollage', byeS:'Tu peux revoir cette visite depuis ton profil, en bas du menu.',
      byeGo:'Voir les jobs', replay:'Revoir la visite guidée', target:'Cible', chap:'Chapitre',
      nwK:'Nouveauté', nwHey:'Hey', nwOne:'Nouvelle fonctionnalité sur le site', nwMany:'{n} nouvelles fonctionnalités sur le site', nwSee:'Voir', nwSkip:'Passer', nwEnd:'Terminer', nwLong:'ça fait longtemps !', nwLongS:'{n} nouveautés depuis ta dernière visite. On te montre l\'essentiel en quelques étapes.', nwMore:'et {n} autres', nwLongGo:'Me montrer', nwLater:'Plus tard',
      steps:{
        nav:['Tout part d\'ici','Le menu garde le même ordre partout, sur le site comme dans l\'overlay.'],
        quick:['À faire maintenant','Ta mission en cours, ou la meilleure idée du moment. Un seul bouton.'],
        choice:['Change d\'idée','Chaque trait est une autre proposition. Un clic, ou glisse le doigt sur téléphone. « Autre chose » en montre de nouvelles.'],
        todo:['Ce qui t\'attend','Messages, demandes sur tes annonces, raffinages, départs : tout ce qui a bougé, au même endroit.'],
        data:['Data packages','Les bons coins des joueurs, en vente. Tu vois les ressources ; les positions arrivent sur ta Map quand le vendeur valide ton paiement.'],
        biomes:['Les biomes','L\'interrupteur colore la planète : désert, forêt, glace… Clique un biome dans la légende pour n\'allumer que lui.'],
        maptools:['Mesurer et enchaîner','La règle donne la distance entre deux points. Depuis la fiche d\'un lieu, « Ajouter à l\'itinéraire » : l\'overlay te guide d\'une étape à l\'autre.'],
        market:['Le Market','Ce que les joueurs vendent. Ouvre une caisse pour leur écrire.'],
        jobs:['Les jobs','Des contrats entre joueurs. Maintiens « Rejoindre » pour monter à bord.'],
        org:['Ton organisation','Le QG de ton groupe : vos sorties, vos jobs réservés, vos membres. Votre logo y flotte en points.'],
        orgbrief:['L\'ordre du jour','Un titre, un mot, une photo : le chef ou un officier l\'écrit ici, et il s\'affiche aussi sur le dashboard de chaque membre. Il reste jusqu\'au prochain.'],
        explorer:['Explorateur','Tes lieux notés font monter ton rang. Ici, les 14 succès : ceux marqués d\'un losange donnent un cadre animé.'],
        map:['La Map','Nyx I, Pyro et Stanton en vrai relief. Clique sur le nom de la planète pour en changer, puis n\'importe où dessus, ou colle un /showlocation ou des coordonnées de la starmap : le sol apparaît en 3D. Choisis un point et l\'overlay t\'y emmène, ou note le lieu : pour toi seul, ou pour ton organisation.'],
        orgtheme:['Le thème de l\'organisation','Un des quatre styles, aux couleurs et au logo de ton organisation. Le chef le crée, chaque membre le met ou l\'enlève ici.'],
        orgdir:['L\'annuaire','Toutes les organisations de CU, ce qu\'elles font et comment y entrer.'],
        sos:['À terre ?','Dis où tu es et combien tu offres. Le premier pilote qui accepte vient te relever.'],
        trade:['Trade','Ton vaisseau, ta position, et tes routes sont calculées.'],
        refinery:['Raffinerie','Du minerai déposé en jeu ? Note quoi, où et le temps restant : le compte à rebours s\'affiche sur le site et dans l\'overlay, et une alerte te prévient quand c\'est prêt.'],
        create:['Créer','Un job, une vente, une commande : tout commence avec ce bouton.'],
        msgs:['La messagerie','Tes conversations, les demandes pour rejoindre tes jobs (à accepter d\'un clic) et les échanges avec les vendeurs.'],
        online:['Les joueurs en ligne','Qui est connecté, qui est dispo en équipage ou en coursier. Survole un pseudo : son shop, son cadre animé et le nombre de joueurs qui l\'ont s\'affichent.'],
        podium:['Le podium','Les trois premiers y sont sur leur bannière, avec leur cadre animé. Prends-leur la place : la tienne s\'y verra.'],
        music:['La radio de bord','En bas du menu, « Hors service » : les stations créées par les joueurs. Lance-en une pendant tes trajets quantum.'],
        myradio:['Crée ta radio','La radio, c\'est vous : ta station avec ta pochette et jusqu\'à 10 morceaux. Un admin l\'écoute, puis elle passe à l\'antenne pour tous.'],
        chess:['Échecs Drake Interplanetary','Un échiquier en 3D aux couleurs de Drake, en 1 contre 1 et en différé : défie un joueur, puis jouez chacun à votre rythme.'],
        pilot:['Ton profil','Ton pseudo RSI, la langue, les sons, le style du site… et le bouton pour revoir cette visite.'],
        style:['Ton Couriers United à toi','Quatre styles : Terminal, Néon, Matériel de bord, Rétro. Chacun a ses couleurs, son fond et ses animations. L\'overlay suit ton choix.'],
        company:['Ton profil','Ta bannière, ton vaisseau et son nom, tes chiffres, tes annonces et tes succès. Les autres joueurs voient la même page.'],
      }
    },
    en:{
      k:'Guided tour', skip:'Skip the tour', next:'Next', prev:'Back', end:'Finish', go:'Start the tour', later:'Later',
      hiT:'Welcome aboard', hiS:'Want a quick tour? It takes a minute.',
      byeK:'End of the tour', byeT:'Ready for launch', byeS:'You can replay this tour from your profile, at the bottom of the menu.',
      byeGo:'See the jobs', replay:'Replay the guided tour', target:'Target', chap:'Chapter',
      nwK:'What\'s new', nwHey:'Hey', nwOne:'New feature on the site', nwMany:'{n} new features on the site', nwSee:'Show me', nwSkip:'Skip', nwEnd:'Finish', nwLong:'long time no see!', nwLongS:'{n} new features since your last visit. Here are the essentials in a few steps.', nwMore:'and {n} more', nwLongGo:'Show me', nwLater:'Later',
      steps:{
        nav:['It all starts here','The menu keeps the same order everywhere, on the site and in the overlay.'],
        quick:['What to do now','Your current mission, or the best idea right now. One button.'],
        choice:['Change your mind','Each bar is another suggestion. Click it, or swipe on your phone. "Something else" brings new ones.'],
        todo:['What\'s waiting','Messages, requests on your listings, refining, departures: everything that moved, in one place.'],
        data:['Data packages','Players\' best spots, on sale. You see the resources; the positions land on your Map when the seller confirms your payment.'],
        biomes:['Biomes','The switch colors the planet: desert, forest, ice… Click a biome in the legend to light up only that one.'],
        maptools:['Measure and chain','The ruler gives the distance between two points. From a place\'s page, "Add to route": the overlay guides you from stop to stop.'],
        market:['The Market','What players are selling. Open a crate to message them.'],
        jobs:['Jobs','Contracts between players. Hold "Join" to get aboard.'],
        org:['Your organization','Your group\'s HQ: your outings, your reserved jobs, your members. Your logo floats there in points.'],
        orgbrief:['The order of the day','A title, a few words, a photo: the leader or an officer writes it here, and it also shows on every member\'s dashboard. It stays until the next one.'],
        explorer:['Explorer','The places you save raise your rank. Here are the 14 achievements: the ones with a diamond unlock an animated frame.'],
        map:['The Map','Nyx I, Pyro and Stanton in true relief. Click the planet\'s name to change world, then anywhere on it, or paste a /showlocation or starmap coordinates: the ground appears in 3D. Pick a spot and the overlay takes you there, or save the place: just for you, or for your organization.'],
        orgtheme:['Organization theme','One of the four styles, in your organization\'s colours and logo. The leader creates it, each member turns it on or off here.'],
        orgdir:['The directory','Every organization on CU, what they do and how to get in.'],
        sos:['Down?','Say where you are and how much you offer. The first pilot to accept comes to get you.'],
        trade:['Trade','Your ship, your location, and your routes are computed.'],
        refinery:['Refinery','Dropped ore off in game? Note what, where and the time left: the countdown shows on the site and in the overlay, and an alert tells you when it\'s ready.'],
        create:['Create','A job, a sale, an order: it all starts with this button.'],
        msgs:['Messages','Your conversations, requests to join your jobs (accept in one click) and chats with sellers.'],
        online:['Players online','Who\'s connected, who\'s available as crew or courier. Hover over a name: their shop, their animated frame and how many players have it show up.'],
        podium:['The podium','The top three stand on their banner, with their animated frame. Take their place and yours goes up there.'],
        music:['The onboard radio','At the bottom of the menu, "Off duty": stations made by players. Play one during your quantum jumps.'],
        myradio:['Create your radio','The radio is yours: your station with your cover and up to 10 tracks. An admin listens to it, then it goes on air for everyone.'],
        chess:['Drake Interplanetary chess','A 3D chessboard in Drake colours, 1 vs 1 by correspondence: challenge a player, then you each play at your own pace.'],
        pilot:['Your profile','Your RSI handle, language, sounds, the site style… and the button to replay this tour.'],
        style:['Make Couriers United yours','Four styles: Terminal, Neon, Ship hardware, Retro. Each has its own colours, background and animations. The overlay follows your choice.'],
        company:['Your profile','Your banner, your ship and its name, your numbers, your listings and your achievements. Other players see the same page.'],
      }
    }
  };

  function go(k){ try{ w.CU && w.CU.go(k); }catch(e){} }
  function nav(k){ return ['.sp-navm .navi[data-go="' + k + '"]', '.spx.sp-tabbar .tab[data-go="' + k + '"]']; }
  function on(k){ try{ return w.CU && w.CU.current && w.CU.current() === k; }catch(e){ return false; } }
  // étapes : news = seulement pour présenter une nouveauté ; sel = cible (premier sélecteur visible) ; prep = navigation avant de viser ;
  // tap = le curseur clique d'abord ce bouton (tapIf : seulement si utile), puis afterTap fait ce que le clic ferait
  var TOUR_STEPS = [
    { k:'hi' },
    { k:'nav',      sel:['.spx.sp-nav .navs', '.spx.sp-tabbar'], prep:function(){ go('orders'); } },
    { k:'quick',    sel:['.sp-main .hz-st'], prep:function(){ go('orders'); } },
    { k:'choice', news:true,   sel:['.sp-main .hz-fr'], prep:function(){ go('orders'); }, tap:['.sp-main .hz-fr button:nth-child(2)'], tapIf:function(){ return !!d.querySelector('.hz-fr button:nth-child(2)'); }, afterTap:function(){ var b = d.querySelector('.hz-fr button:nth-child(2)'); if(b) b.click(); } },
    { k:'todo', news:true,     sel:['.sp-main .sp-hz .hz-bl:not([hidden])', '.sp-main .hz-fr'], prep:function(){ go('orders'); } },
    { k:'market',   sel:['.sp-main .sp-crates', '.sp-main .sp-mk'], tap:nav('market'), tapIf:function(){ return !on('market'); }, afterTap:function(){ go('market'); } },
    { k:'data', news:true, sel:['.sp-main .sp-mk'], tap:['.sp-main [data-mkseg="3"]'].concat(nav('market')), tapIf:function(){ return !!w.CUSp && w.CUSp.state().mkSeg !== 3; }, afterTap:function(){ if(w.CUSp) w.CUSp.market(3); } },
    { k:'jobs',     sel:['.sp-main .sp-jlist > .sp-jcard', '.sp-main .sp-jlist'], tap:nav('jobs'), tapIf:function(){ return !on('jobs'); }, afterTap:function(){ go('jobs'); } },
    { k:'sos',      sel:['.sp-main .sp-sos'], prep:function(){ if(!on('jobs')) go('jobs'); } },
    // Commerce : le clic sur « Commerce », puis le parcours se joue tout seul (CUTrade.demo) jusqu'à la carte de la route
    { k:'trade',    sel:['body.sp-tmap .sp-trade .ds-fn-step:not([hidden])', '.sp-trade:not([hidden])'], live:true, tap:nav('trade'), tapIf:function(){ return !on('trade'); }, afterTap:function(){ go('trade'); peek(true); }, prep:function(){ if(on('trade')) peek(true); }, wide:true },
    { k:'org',      sel:['.cu-orgp .og-br', '.cu-orgp .og-h.has-pts', '.cu-orgp .og-duo', '.cu-orgp'], tap:nav('org'), tapIf:function(){ return !on('org'); }, afterTap:function(){ go('org'); } },
    { k:'orgbrief', news:true, sel:['.cu-orgp .og-br', '.cu-orgp .og-next', '.cu-orgp .og-duo', '.cu-orgp'], prep:function(){ if(!on('org')) go('org'); if(w.CUOrg && w.CUOrg.mine()) w.CUOrg.open('qg'); }, tap:['.cu-orgp .og-br [data-og="bedit"]'], tapIf:function(){ return !!d.querySelector('.cu-orgp .og-br [data-og="bedit"]'); }, noClick:true },
    { k:'map', news:true, sel:['#cuMapPage:not([hidden]) .pm-map'], tap:nav('map'), tapIf:function(){ return !on('map'); }, afterTap:function(){ go('map'); }, wide:true },
    { k:'maptools', news:true, sel:['#cuMapPage:not([hidden]) .tr-hd', '#cuMapPage:not([hidden]) .pm-map'], prep:function(){ if(!on('map')) go('map'); } },
    { k:'biomes', news:true, sel:['#cuMapPage:not([hidden]) .tr-bio:not([hidden])', '#cuMapPage:not([hidden]) .pm-map'], prep:function(){ if(!on('map')) go('map'); }, tap:['#cuMapPage .tb-sw'], tapIf:function(){ var b = d.querySelector('#cuMapPage .tb-sw'); return !!b && b.getAttribute('aria-checked') !== 'true'; }, afterTap:function(){ var b = d.querySelector('#cuMapPage .tb-sw'); if(b && b.getAttribute('aria-checked') !== 'true') b.click(); } },
    { k:'orgtheme', news:true, sel:['.cu-orgp .og-tm', '.cu-orgp .og-duo', '.cu-orgp .og-h', '.cu-orgp'], prep:function(){ go('org'); } },
    { k:'orgdir', news:true,   sel:['.cu-orgp .og-list', '.cu-orgp'], prep:function(){ if(!on('org')) go('org'); }, tap:['.cu-orgp [data-ogt="all"]'], tapIf:function(){ var b = d.querySelector('.cu-orgp [data-ogt="all"]'); return !!b && b.getAttribute('aria-pressed') !== 'true'; }, afterTap:function(){ if(w.CUOrg) w.CUOrg.open('all'); } },
    { k:'refinery', news:true, sel:['#cuRefPage:not([hidden]) .ds-fn-rail', '#cuRefPage:not([hidden]) .ds-fn-stage'], tap:nav('refinery'), tapIf:function(){ return !on('refinery'); }, afterTap:function(){ go('refinery'); try{ w.scrollTo(0, 0); }catch(e){} } },
    { k:'create',   sel:['.spx.sp-top [data-act="create"]', '.spx.sp-top .sp-mplus'], prep:function(){ go('orders'); } },
    { k:'msgs', news:true,     sel:['.spx.sp-top .messages-btn'] },
    { k:'online', news:true,   sel:['.spx.sp-top .sp-onl'] },
    { k:'podium', news:true,   sel:['#cuRankPage:not([hidden]) .lr-pod', '#cuRankPage:not([hidden]) .lr-board'], tap:nav('rank'), tapIf:function(){ return !on('rank'); }, afterTap:function(){ go('rank'); }, wide:true },
    { k:'music', news:true,    sel:['.cu-mp-pop:not([hidden])', '.sp-navf .navi[data-go="radio"]'], tap:['.sp-navf .navi[data-go="radio"]'],
      tapIf:function(){ return !(w.CUMusic && w.CUMusic.panelOpen && w.CUMusic.panelOpen()); }, afterTap:function(){ music(true); } },
    { k:'myradio', news:true,  sel:['.cu-mp-pop:not([hidden]) .cu-mp-mk', '.cu-mp-pop:not([hidden])'], prep:function(){ radioCard(); } },
    { k:'chess', news:true,    sel:['#cuArcPage:not([hidden])', '.sp-navf .navi[data-go="arcade"]'], tap:['.sp-navf .navi[data-go="arcade"]'], tapIf:function(){ return !on('arcade'); }, afterTap:function(){ go('arcade'); } },
    { k:'pilot', news:true,    sel:['.sp-navf .sp-me', '.spx.sp-top .sp-mav'], prep:function(){ go('orders'); } },
    { k:'style', news:true,    sel:['#settingsPanel:not([hidden]) .cu-me-view.is-on', '#settingsPanel:not([hidden])'], tap:['.sp-navf .sp-me', '.spx.sp-top .sp-mav'], tapIf:function(){ return !stylesOpen(); }, afterTap:function(){ styles(true); } },
    { k:'explorer', news:true, sel:['.cu-tc-g[data-g="explorer"]', '.sp-cotabs', '.sp-cohost:not([hidden]) .cu-ph'], tap:nav('company'), tapIf:function(){ return !on('company'); }, afterTap:toExplorer, prep:function(){ if(on('company')) toExplorer(); }, wide:true },
    { k:'company', news:true,  sel:['.sp-cohost:not([hidden]) .cu-ph'], tap:nav('company'), tapIf:function(){ return !on('company'); }, afterTap:function(){ go('company'); try{ w.scrollTo(0, 0); }catch(e){} } },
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
  var root = null, hole = null, card = null, E = null, i = 0, target = null, running = false, busy = false, rect = null, scene = false;

  function build(){
    root = d.createElement('div'); root.className = 'cu-tv' + (reduced ? ' is-reduced' : ''); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', T().k);
    root.innerHTML = '<div class="cu-tv-hole is-none" aria-hidden="true"></div><div class="cu-tv-card out" aria-live="polite"></div><canvas aria-hidden="true"></canvas>';
    hole = root.querySelector('.cu-tv-hole'); card = root.querySelector('.cu-tv-card');
    root.addEventListener('click', function(e){
      var b = e.target.closest('[data-t]'); if(!b) return;
      var a = b.getAttribute('data-t');
      if(a === 'skip') finish(); else if(a === 'next') next(); else if(a === 'prev') prev(); else if(a === 'end') finish();
      else if(a === 'jobs'){ finish(); go('jobs'); }
    });
    d.body.appendChild(root); d.body.classList.add('cu-tv-on'); rect = null;
    if(w.CUPts){ E = w.CUPts.engine(root.querySelector('canvas'), { zone:zone }); E.blank(); }
    requestAnimationFrame(function(){ if(root) root.classList.add('on'); });
  }
  // où dessiner : tout l'écran pour le cadre ; au-dessus du texte pour l'accueil et la fin
  function zone(){
    var W = w.innerWidth, H = w.innerHeight; if(!scene) return { left:0, top:0, right:W, bottom:H, width:W, height:H };
    var c = card ? card.getBoundingClientRect() : null, b = c && c.top > 120 ? c.top : H * .5, h = Math.min(b - 44, 560), ww = Math.min(W - 24, 640);
    return { left:(W - ww) / 2, top:b - h - 30, right:(W + ww) / 2, bottom:b - 30, width:ww, height:h };
  }
  function cardBox(){ var c = card.getBoundingClientRect(), s = w.innerWidth < 700; return [c.left, c.top, c.width, c.height, s ? 44 : 60, s ? 42 : 54, s ? 21 : 29]; }
  function points(s){
    if(!E || !w.CUPts) return; var H = w.CUPts.shape;
    if(scene || !target){ E.go(H.mascot({ name:s.k === 'hi' && NEWS ? '' : name().slice(0, 30), free:0 }), { dur:1200 }); return; }
    E.go(H.guide(function(){ return rect || [w.innerWidth / 2, w.innerHeight / 2, 0, 0]; }, cardBox, s.k === 'sos'), { dur:1000 });
  }
  function count(){ return STEPS.filter(function(s){ return s.k !== 'hi' && s.k !== 'bye'; }).length; }
  function bar(){ return '<div class="cu-tv-bar" role="img" aria-label="' + i + ' / ' + count() + '"><i style="width:' + Math.round(i / count() * 100) + '%"></i></div>'; }
  function acts(a, b){ return '<div class="cu-tv-acts"><button type="button" class="btn-primary" data-t="' + a[0] + '">' + esc(a[1]) + '</button>' + (b ? '<button type="button" class="cu-tv-q" data-t="' + b[0] + '">' + esc(b[1]) + '</button>' : '') + '</div>'; }
  function newsHtml(){
    var t = T(), L = lang(), who = name() ? ' <span>' + esc(name()) + '</span>' : '';
    if(NEWS.length > 2){
      // retour après une longue absence : une phrase et les titres seulement ; la visite qui suit ne montre que les parties nouvelles
      var shown = NEWS.slice(0, 5);
      return '<h2>' + esc(t.nwHey) + who + ', ' + esc(t.nwLong) + '</h2><p>' + esc(t.nwLongS.replace('{n}', NEWS.length)) + '</p><ul class="cu-tv-nwl">' + shown.map(function(x){ return '<li>' + esc((x[L] || x.fr).t) + '</li>'; }).join('') +
        (NEWS.length > shown.length ? '<li class="more">' + esc(t.nwMore.replace('{n}', NEWS.length - shown.length)) + '</li>' : '') + '</ul>' + acts(['next', t.nwLongGo], ['skip', t.nwLater]);
    }
    return '<p>' + esc(t.nwHey) + (name() ? ' ' + esc(name()) : '') + ', ' + esc((NEWS.length > 1 ? t.nwMany.replace('{n}', NEWS.length) : t.nwOne).toLowerCase()) + '</p>' +
      NEWS.map(function(x){ var c = x[L] || x.fr; return '<h2 class="is-s">' + esc(c.t) + '</h2><p>' + esc(c.s) + '</p>'; }).join('') + acts(['next', t.nwSee], ['skip', t.nwSkip]);
  }
  function renderCard(s){
    var t = T(), last = i === STEPS.length - 1, html; scene = s.k === 'hi' || s.k === 'bye';
    if(s.k === 'hi') html = NEWS ? newsHtml() : '<h2>' + esc(t.hiT) + '</h2><p>' + esc(t.hiS) + '</p>' + acts(['next', t.go], ['skip', t.later]);
    else if(s.k === 'bye') html = '<h2>' + esc(t.byeT) + '</h2><p>' + esc(t.byeS) + '</p>' + acts(['jobs', t.byeGo], ['end', t.end]);
    else {
      var st = t.steps[s.k];
      html = '<button type="button" class="cu-tv-x" data-t="skip" aria-label="' + esc(t.skip) + '" title="' + esc(t.skip) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><h3>' + esc(st[0]) + '</h3><p>' + esc(st[1]) + '</p>' + bar() + '<div class="cu-tv-nav">' + (i > 1 ? '<button type="button" class="cu-tv-q" data-t="prev">' + esc(t.prev) + '</button>' : '<button type="button" class="cu-tv-q" data-t="skip">' + esc(t.nwSkip) + '</button>') +
        '<button type="button" class="btn-primary" data-t="next">' + esc(last ? t.nwEnd : t.next) + '</button></div>';
    }
    card.classList.toggle('is-scene', scene); root.classList.toggle('is-scene', scene); root.setAttribute('data-k', s.k);
    card.innerHTML = html;
    var f = card.querySelector('.btn-primary'); if(f) try{ f.focus({ preventScroll:true }); }catch(e){}
  }

  // la cible dans la lumière, la carte à côté ; le cadre et le fil sont dessinés en points (points)
  function place(){
    if(!root) return;
    var vw = w.innerWidth, vh = w.innerHeight, st0 = STEPS[i];
    if(target && (!target.isConnected || (st0 && st0.live && !busy))){ var nt = st0 && st0.sel ? find(st0.sel) : null; if(nt || !target.isConnected) target = nt; }   // la page a redessiné l'élément (ou le parcours a avancé) : on le retrouve
    if(E) E.kick();
    if(!target || scene){ hole.classList.add('is-none'); hole.style.cssText = 'left:' + vw / 2 + 'px;top:' + vh / 2 + 'px;width:0;height:0'; card.style.left = card.style.top = ''; card.removeAttribute('data-side'); return; }
    var r = target.getBoundingClientRect(), p = 8, x = Math.max(5, r.left - p), y = Math.max(5, r.top - p), ww = Math.max(10, Math.min(vw - 5, r.right + p) - x), hh = Math.max(10, Math.min(vh - 5, r.bottom + p) - y);
    rect = [x, y, ww, hh]; hole.classList.remove('is-none');
    hole.style.left = x + 'px'; hole.style.top = y + 'px'; hole.style.width = ww + 'px'; hole.style.height = hh + 'px';
    if(vw < 700){ card.style.left = ''; card.style.top = ''; card.setAttribute('data-side', (y + hh / 2) > vh * .55 ? 'top' : 'bottom'); return; }
    var cw = card.offsetWidth || 410, ch = card.offsetHeight || 240, gap = 28, cx, cy;
    if(x + ww + gap + cw < vw - 14){ cx = x + ww + gap; cy = y + hh / 2 - ch / 2; }
    else if(x - gap - cw > 14){ cx = x - gap - cw; cy = y + hh / 2 - ch / 2; }
    else if(y + hh + gap + ch < vh - 14){ cx = x + ww / 2 - cw / 2; cy = y + hh + gap; }
    else if(y - gap - ch > 14){ cx = x + ww / 2 - cw / 2; cy = y - gap - ch; }
    else { cx = vw - cw - 28; cy = vh - ch - 28; }   // cible plein écran : la carte se pose dans un coin
    card.style.left = Math.max(14, Math.min(vw - cw - 14, cx)) + 'px'; card.style.top = Math.max(14, Math.min(vh - ch - 14, cy)) + 'px';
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

  // la boutique s'ouvre, puis le curseur clique l'onglet Succès et le cadre rejoint la ligne Explorateur
  function toExplorer(){
    if(!on('company')) go('company'); var n = 0, me0 = i;
    (function go2(){
      if(!running || i !== me0 || STEPS[i].k !== 'explorer') return; var b = find(['[data-cotab="ach"]']); if(!b){ if(++n < 25) setTimeout(go2, 200); return; }
      function land(){ var m = 0; if(w.CUSp) w.CUSp.coTab('ach'); (function look(){ if(!running || i !== me0) return; var g = find(['.cu-tc-g[data-g="explorer"]']); if(!g){ if(++m < 25) setTimeout(look, 200); return; } g.scrollIntoView({ block:'center' }); target = g; place(); })(); }
      if(b.getAttribute('aria-selected') === 'true'){ land(); return; } target = b; try{ b.scrollIntoView({ block:'center' }); }catch(e){} place(); setTimeout(function(){ w.CUKit && w.CUKit.tap ? w.CUKit.tap(b).then(land, land) : land(); }, reduced ? 0 : 450);
    })();
  }

  async function show(n, dir){
    if(busy) return; busy = true;
    i = n; var s = STEPS[i];
    card.classList.add('out'); 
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
        if(!running || !card){ busy = false; return; }
        renderCard(s); place(); card.classList.remove('out'); points(s);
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
      for(var k = 0; k < 25 && !target; k++){ target = find(k < 14 && s.sel.length > 1 ? s.sel.slice(0, -1) : s.sel); if(!target) await wait(100); }
      if(!running || !card){ busy = false; return; }   // visite refermée pendant l'attente
      if(!target){ busy = false; var nx = i + (dir || 1); if(nx > STEPS.length - 1){ finish(); return; } return show(Math.max(1, nx), dir); }   // élément absent (téléphone, droits…) : étape sautée
      try{ var r0 = target.getBoundingClientRect(); if(r0.top < 0 || r0.bottom > w.innerHeight) target.scrollIntoView({ block:'center', behavior:reduced ? 'auto' : 'smooth' }); }catch(e){}
    }
    await wait(reduced ? 0 : 180);
    if(!running || !card){ busy = false; return; }
    renderCard(s); place();
    requestAnimationFrame(function(){ if(!card) return; card.classList.remove('out'); place(); });
    points(s);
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
    var desk = w.innerWidth >= 900;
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
    if(!running) return; running = false; busy = tapping = false; queued = 0; markDone(); peek(false); music(false); styles(false);
    d.removeEventListener('keydown', onKey, true); w.removeEventListener('resize', place); w.removeEventListener('scroll', place, true);
    var r = root; root = null; r.classList.remove('on'); r.classList.add('bye'); d.body.classList.remove('cu-tv-on');
    var e0 = E; E = null; setTimeout(function(){ if(e0) e0.stop(); r.remove(); }, reduced ? 0 : 520);
  }
  // skip : sans l'écran d'accueil (la première connexion et « Revoir la visite » l'ont déjà proposée)
  function start(news, skip){
    if(running || !uid()) return; running = true;
    NEWS = news && news.length ? news : null;
    STEPS = NEWS ? newsSteps(NEWS) : TOUR_STEPS.filter(function(s){ return !s.news; });
    build(); i = 0;
    d.addEventListener('keydown', onKey, true); w.addEventListener('resize', place); w.addEventListener('scroll', place, true);
    show(skip ? 1 : 0, 1);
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
    if(d.hidden || (w.CUStart && (w.CUStart.isOpen() || w.CUStart.due())) || (w.CUPts && w.CUPts.busy())) return false;   // la première connexion passe d'abord
    if(due() === 'tour' && !on('orders')) return false;   // jamais par-dessus un parcours commencé (créer son organisation)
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
  w.CUTour = { due:due, start:function(){ start(null, true); }, seen:function(){ NEWS = null; markDone(); }, news:function(all){ start(all ? (w.CU_NEWS || []).slice(0, 1) : pendingNews()); }, stop:function(){ finish(); }, TX:TX };
})();
