/* =====================================================================
   COURIERS UNITED · Page « Overlay » (menu, sous la FAQ)
   Présente l'overlay en jeu : ce qu'il apporte, l'installation, les raccourcis.
   Téléchargement : /download/CouriersUnitedOverlay.exe (app Windows, ~2,5 Mo).
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var DL = '/download/CouriersUnitedOverlay.exe', VER = '0.5.4';
  var TXT = {
    fr:{
      k:'Overlay en jeu · Windows 10/11', a:'Le site,', b:'sans quitter le jeu.',
      l:'Une fenêtre légère posée par-dessus Star Citizen : jobs, dispo crew, livraisons, messagerie et carrière, à un raccourci de toi. Fini les Alt+Tab au milieu d\'un vol.',
      dl:'Télécharger pour Windows', how:'Voir comment ça marche', meta:'v{v} · 2,5 Mo · gratuit', cap:'Terminal · Alt+F6',
      s1:['01','Ce que ça change','Tout ce que tu fais sur le site, directement dans le cockpit.'],
      feats:[
        ['bell','Alertes en jeu','Nouveau job, message, commande, mission validée : une carte apparaît sur ton écran. Alt+J prend le dernier job alerté.'],
        ['form','Tout faire sans Alt+Tab','Publier un job, organiser un event, accepter une livraison, répondre à un acheteur : les formulaires s\'ouvrent dans l\'overlay.'],
        ['crew','Ma dispo en un clic','Crewman ou coursier : tu passes dispo depuis le jeu, et tu apparais sur le site, dans l\'overlay des autres et sur Discord.'],
        ['chat','Messagerie en direct','Tes conversations dans la colonne de droite, avec la présence en ligne et des réponses rapides. Alt+M pour l\'ouvrir.'],
        ['rank','Suivi de carrière','Tes rangs jobber, coursier et vendeur, ta progression et ton prochain objectif. Chaque succès débloqué s\'annonce en jeu.'],
        ['shield','Léger et discret','2,5 Mo, basé sur WebView2 (déjà dans Windows). Hors de ses panneaux, la souris reste au jeu. Il ne lit ni ne modifie le jeu.']
      ],
      s2:['02','Site ou overlay ?','Les mêmes données, au bon endroit.'],
      cmpH:['Situation','Sur le site','Avec l\'overlay'],
      cmp:[
        ['Un job tombe pendant que tu voles','Tu ne le vois qu\'en revenant sur le navigateur','Une alerte en jeu, Alt+J pour le prendre'],
        ['Un joueur t\'écrit','Alt+Tab, puis retour au jeu','Alt+M, tu réponds, Échap'],
        ['Tu cherches un crew','Tu passes dispo avant de lancer le jeu','Tu passes dispo quand tu veux, en vol'],
        ['Tu débloques un succès','Tu le découvres plus tard','Il s\'affiche au moment où il tombe']
      ],
      s3:['03','Installer en 1 minute','Aucune installation lourde : un seul fichier.'],
      steps:[
        ['Télécharge','Le fichier CouriersUnitedOverlay.exe (2,5 Mo).'],
        ['Lance-le','Windows peut afficher « Windows a protégé votre ordinateur » (l\'app n\'est pas signée) : Informations complémentaires › Exécuter quand même.'],
        ['Connecte-toi','Avec le même compte Discord que sur le site. Une pastille Couriers United apparaît en jeu.'],
        ['Joue en fenêtré','Star Citizen en Fenêtré ou Plein écran fenêtré, puis Alt+F6 pour ouvrir le terminal.']
      ],
      s4:['04','Raccourcis','Les mains restent sur le clavier.'],
      keys:[['Alt+F6','Ouvrir / fermer le terminal'],['Alt+M','Ouvrir la messagerie'],['Alt+J','Prendre le dernier job alerté'],['Échap','Revenir au jeu']],
      s5:['05','Questions','Les réponses courtes.'],
      faq:[
        ['Est-ce que ça touche au jeu ?','Non. C\'est une fenêtre Windows séparée, comme Discord ou un navigateur : elle n\'injecte rien dans le jeu et ne lit pas sa mémoire. Tu restes responsable de son usage au regard des conditions de Cloud Imperium Games.'],
        ['Ça marche en plein écran exclusif ?','Non : choisis Fenêtré ou Plein écran fenêtré dans les options graphiques de Star Citizen, sinon Windows ne peut rien afficher par-dessus le jeu.'],
        ['Il faut le mettre à jour ?','Presque jamais : l\'overlay affiche le contenu du site, donc il suit les nouveautés tout seul. On te prévient si un nouveau fichier est nécessaire.'],
        ['Et sur Mac ou Linux ?','Pour l\'instant, l\'overlay existe seulement pour Windows 10 et 11.']
      ],
      all:'Toutes les questions', endT:'Prêt à jouer sans Alt+Tab ?', endS:'Télécharge l\'overlay, connecte-toi avec Discord, et retrouve Couriers United dans ton cockpit.'
    },
    en:{
      k:'In-game overlay · Windows 10/11', a:'The site,', b:'without leaving the game.',
      l:'A lightweight window on top of Star Citizen: jobs, crew availability, deliveries, messages and career, one shortcut away. No more Alt+Tab mid-flight.',
      dl:'Download for Windows', how:'See how it works', meta:'v{v} · 2.5 MB · free', cap:'Terminal · Alt+F6',
      s1:['01','What it changes','Everything you do on the site, right in the cockpit.'],
      feats:[
        ['bell','In-game alerts','New job, message, order, approved mission: a card pops up on your screen. Alt+J takes the last alerted job.'],
        ['form','No more Alt+Tab','Post a job, host an event, accept a delivery, reply to a buyer: forms open inside the overlay.'],
        ['crew','Availability in one click','Crewman or courier: go available from the game and show up on the site, in other players\' overlay and on Discord.'],
        ['chat','Live messages','Your conversations in the right column, with online presence and quick replies. Alt+M to open.'],
        ['rank','Career tracker','Your jobber, courier and seller ranks, your progress and your next goal. Every unlocked achievement is announced in game.'],
        ['shield','Light and discreet','2.5 MB, built on WebView2 (already in Windows). Outside its panels, the mouse stays in the game. It neither reads nor modifies the game.']
      ],
      s2:['02','Website or overlay?','Same data, in the right place.'],
      cmpH:['Situation','On the website','With the overlay'],
      cmp:[
        ['A job drops while you fly','You only see it back in your browser','An in-game alert, Alt+J to take it'],
        ['A player messages you','Alt+Tab, then back to the game','Alt+M, reply, Esc'],
        ['You\'re looking for a crew','You go available before launching the game','Go available whenever you want, mid-flight'],
        ['You unlock an achievement','You find out later','It shows up the moment it drops']
      ],
      s3:['03','Install in 1 minute','No heavy install: a single file.'],
      steps:[
        ['Download','The CouriersUnitedOverlay.exe file (2.5 MB).'],
        ['Run it','Windows may show "Windows protected your PC" (the app isn\'t signed): More info › Run anyway.'],
        ['Sign in','With the same Discord account as on the website. A Couriers United badge appears in game.'],
        ['Play windowed','Star Citizen in Windowed or Borderless, then Alt+F6 to open the terminal.']
      ],
      s4:['04','Shortcuts','Hands stay on the keyboard.'],
      keys:[['Alt+F6','Open / close the terminal'],['Alt+M','Open messages'],['Alt+J','Take the last alerted job'],['Esc','Back to the game']],
      s5:['05','Questions','Short answers.'],
      faq:[
        ['Does it touch the game?','No. It\'s a separate Windows window, like Discord or a browser: it injects nothing into the game and doesn\'t read its memory. You remain responsible for using it within Cloud Imperium Games\' terms.'],
        ['Does it work in exclusive fullscreen?','No: pick Windowed or Borderless in Star Citizen\'s graphics settings, otherwise Windows can\'t draw anything on top of the game.'],
        ['Do I need to update it?','Hardly ever: the overlay shows the site\'s content, so it follows new features on its own. We\'ll tell you if a new file is needed.'],
        ['What about Mac or Linux?','For now, the overlay only exists for Windows 10 and 11.']
      ],
      all:'All questions', endT:'Ready to play without Alt+Tab?', endS:'Download the overlay, sign in with Discord, and find Couriers United in your cockpit.'
    }
  };
  var IC = {
    bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20h4"/>',
    form:'<rect x="4" y="3" width="16" height="18"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    crew:'<circle cx="8" cy="8.5" r="2.8"/><circle cx="16.5" cy="9.5" r="2.3"/><path d="M3 19c.6-3.3 2.6-5 5-5s4.4 1.7 5 5"/><path d="M14 14.6c.8-.4 1.6-.6 2.5-.6 2 0 3.7 1.4 4.2 4.5"/>',
    chat:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    rank:'<path d="M12 3 20 7v6c0 4.5-3.4 7.4-8 8-4.6-.6-8-3.5-8-8V7z"/><path d="M8 11l4 2.5 4-2.5M8 14.5l4 2.5 4-2.5"/>',
    shield:'<path d="M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    dl:'<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>'
  };
  function svg(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true">' + IC[k] + '</svg>'; }

  // scène : le jeu en fond, le terminal à gauche, une alerte qui arrive
  function scene(){
    var stars = ''; for(var i = 0; i < 34; i++){ stars += '<circle cx="' + ((i * 137) % 480) + '" cy="' + ((i * 71) % 130 + 6) + '" r="' + (i % 5 ? .7 : 1.2) + '" class="ovs-st" style="--i:' + i + '"/>'; }
    return '<defs><linearGradient id="ovsG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".0"/><stop offset="1" stop-color="currentColor" stop-opacity=".16"/></linearGradient></defs>' +
      stars +
      '<path d="M0 168 C 120 150, 220 176, 480 150 L480 200 L0 200 Z" fill="url(#ovsG)"/>' +
      '<path d="M0 168 C 120 150, 220 176, 480 150" class="ovs-hz"/>' +
      '<g class="ovs-ship"><path d="M292 96 l26 -6 l20 6 l-20 6 z"/><path d="M300 96 h-14" class="ovs-tr"/></g>' +
      '<g class="ovs-ret"><circle cx="314" cy="96" r="18"/><path d="M314 72v8M314 112v8M290 96h8M330 96h8"/></g>' +
      '<g class="ovs-pan"><rect x="16" y="28" width="150" height="140"/><rect x="16" y="28" width="150" height="18" class="h"/>' +
        '<text x="24" y="41">TERMINAL // ALT+F6</text>' +
        '<rect x="26" y="58" width="62" height="5" class="l"/><rect x="26" y="70" width="118" height="5" class="l b"/><rect x="26" y="82" width="96" height="5" class="l c"/>' +
        '<rect x="26" y="102" width="130" height="24" class="c1"/><rect x="26" y="132" width="130" height="24" class="c1 b"/></g>' +
      '<g class="ovs-alert"><rect x="330" y="126" width="138" height="44"/><rect x="330" y="126" width="3" height="44" class="bar"/>' +
        '<text x="342" y="142" class="k">NEW JOB · ALT+J</text><text x="342" y="158" class="t">Escort · Pyro</text></g>' +
      '<g class="cs-t"><text x="466" y="22" text-anchor="end">IN-GAME</text></g>';
  }

  function build(el){
    var L = window.CU.lang(), t = TXT[L], esc = window.CU.esc;
    var head = function(a){ return '<header class="cu-sec-h"><span class="cu-sec-k">' + a[0] + '</span><div class="cu-sec-tt"><h2>' + esc(a[1]) + '</h2><p>' + esc(a[2]) + '</p></div></header>'; };
    el.innerHTML =
      '<header class="cu-hero cu-ovp-hero"><div class="cu-hero-copy"><div class="cu-kicker"><i></i>' + esc(t.k) + '</div>' +
        '<h1 class="cu-hero-t">' + esc(t.a) + ' <span>' + esc(t.b) + '</span></h1>' +
        '<p class="cu-hero-l">' + esc(t.l) + '</p>' +
        '<div class="cu-ovp-cta"><a class="btn-primary cu-ovp-dl" href="' + DL + '" download>' + svg('dl') + '<span>' + esc(t.dl) + '</span></a>' +
        '<button type="button" class="btn-secondary" data-ovp="how">' + esc(t.how) + ' ›</button></div>' +
        '<p class="cu-ovp-meta">' + esc(t.meta.replace('{v}', VER)) + '</p>' +
      '</div>' + window.CU.sceneHtml('ovHud', t.cap) + '</header>' +

      '<section class="cu-ovp-sec">' + head(t.s1) + '<div class="cu-ovp-feats">' + t.feats.map(function(f, i){
        return '<article class="cu-ovp-feat" style="--i:' + i + '"><span class="cu-ovp-ic">' + svg(f[0]) + '</span><h3>' + esc(f[1]) + '</h3><p>' + esc(f[2]) + '</p></article>'; }).join('') + '</div></section>' +

      '<section class="cu-ovp-sec">' + head(t.s2) + '<div class="cu-ovp-cmp" role="table">' +
        '<div class="r h" role="row">' + t.cmpH.map(function(h, i){ return '<span role="columnheader" class="c' + i + '">' + esc(h) + '</span>'; }).join('') + '</div>' +
        t.cmp.map(function(r){ return '<div class="r" role="row"><span role="cell" class="c0">' + esc(r[0]) + '</span><span role="cell" class="c1">' + esc(r[1]) + '</span><span role="cell" class="c2">' + esc(r[2]) + '</span></div>'; }).join('') +
      '</div></section>' +

      '<section class="cu-ovp-sec" id="cuOvpHow">' + head(t.s3) + '<ol class="cu-ovp-steps">' + t.steps.map(function(s, i){
        return '<li><span class="n">0' + (i + 1) + '</span><div><b>' + esc(s[0]) + '</b><p>' + esc(s[1]) + '</p></div></li>'; }).join('') + '</ol></section>' +

      '<section class="cu-ovp-sec">' + head(t.s4) + '<div class="cu-ovp-keys">' + t.keys.map(function(k){
        return '<div><span class="ks"><kbd>' + k[0].split('+').map(esc).join('</kbd><i>+</i><kbd>') + '</kbd></span><span>' + esc(k[1]) + '</span></div>'; }).join('') + '</div></section>' +

      '<section class="cu-ovp-sec">' + head(t.s5) + '<div class="cu-faq">' + t.faq.map(function(q){ return '<details><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>'; }).join('') + '</div>' +
        '<button type="button" class="mk-link cu-ovp-all" data-ovp="faq">' + esc(t.all) + ' ›</button></section>' +

      '<section class="cu-l-end cu-ovp-end"><div><h2>' + esc(t.endT) + '</h2><p>' + esc(t.endS) + '</p></div>' +
        '<div class="cu-l-cta"><a class="btn-primary cu-ovp-dl" href="' + DL + '" download>' + svg('dl') + '<span>' + esc(t.dl) + '</span></a></div></section>';
    el.__lang = L;
  }

  function ready(fn){ if(window.CU && window.CU.register) fn(); else setTimeout(function(){ ready(fn); }, 60); }
  ready(function(){
    window.CU.addScene('ovHud', scene);
    var el = d.createElement('div'); el.id = 'cuOvPage'; el.className = 'cu-page cu-ovp-page'; el.hidden = true;
    var anchor = d.getElementById('view-client-dash'); if(!anchor) return;
    anchor.parentNode.insertBefore(el, anchor);
    el.addEventListener('click', function(e){
      var b = e.target.closest('[data-ovp]'); if(!b) return;
      var a = b.getAttribute('data-ovp');
      if(a === 'how'){ var h = d.getElementById('cuOvpHow'); if(h) window.scrollTo({ top:h.getBoundingClientRect().top + window.scrollY - 96, behavior:'smooth' }); }
      else if(a === 'faq'){ window.CU.go('faq'); setTimeout(function(){ var s = d.getElementById('cuFaq-overlay'); if(s) window.scrollTo({ top:s.getBoundingClientRect().top + window.scrollY - 96, behavior:'smooth' }); }, 300); }
    });
    window.CU.register('ingame', {
      el:function(){ return el; },
      onShow:function(){ if(el.__lang !== window.CU.lang() || !el.firstChild) build(el); }
    });
    var orig = window.setLang;
    if(typeof orig === 'function') window.setLang = function(){ var r = orig.apply(this, arguments); if(!el.hidden) build(el); else el.__lang = null; return r; };
  });
})();
