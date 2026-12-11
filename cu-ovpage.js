/* =====================================================================
   COURIERS UNITED · Page « Overlay » (menu, sous la FAQ)
   Présente l'overlay en jeu : ce qu'il apporte, l'installation, les raccourcis.
   Installation : Microsoft Store (lien principal, app signée et mise à jour par Windows),
   ou /download/CouriersUnitedOverlay.exe en secours (~2,5 Mo, non signé).
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var DL = '/download/CouriersUnitedOverlay.exe', VER = '0.5.7';
  var STORE = 'https://apps.microsoft.com/detail/9P38WKDVHFBH?mode=direct';   // ouvre l'app Microsoft Store sous Windows
  var TXT = {
    fr:{
      k:'Overlay en jeu · Windows 10/11', a:'Le site,', b:'sans quitter le jeu.',
      l:'Une fenêtre légère posée par-dessus Star Citizen : jobs, dispo crew, livraisons, messagerie et carrière, à un raccourci de toi. Fini les Alt+Tab au milieu d\'un vol.',
      demo:{ t:'Démo · l\'overlay en vol', play:'Lecture', pause:'Pause', replay:'Revoir', close:'Fermer', dl:'Obtenir', skip:'Étape',
        steps:[
          ['Tu joues', 'L\'overlay reste discret : une petite pastille dans un coin, la souris va au jeu.'],
          ['Un job tombe', 'Une alerte apparaît par-dessus le jeu : escorte vers Pyro, 80 000 aUEC.'],
          ['Alt+J', 'Tu prends le job sans quitter ton cockpit. L\'organisateur est prévenu.'],
          ['Alt+F6', 'Le terminal s\'ouvre : messagerie en haut, suivi de carrière en dessous.'],
          ['Succès débloqué', 'Il s\'affiche à l\'instant où tu l\'obtiens.'],
          ['Échap', 'Tout se replie, retour au vol.']
        ],
        ui:{ job:'NOUVEAU JOB', jobT:'Escorte · Pyro', jobR:'80 000 aUEC', take:'Alt+J pour prendre', taken:'Job accepté', comms:'Messagerie', career:'Carrière jobber', next:'12 / 15 missions', m1:'Kaelith', t1:'On décolle de Ruin Station dans 5 min ?', m2:'Toi', t2:'Ok, je suis en route.', ach:'SUCCÈS DÉBLOQUÉ', achT:'Escorteur fiable', online:'3 en ligne' } },
      dl:'Obtenir sur le Microsoft Store', how:'Voir comment ça marche', meta:'v{v} · gratuit · Windows 10/11', alt:'Pas de Store ? Télécharger le .exe', cap:'Terminal · Alt+F6',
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
      s3:['03','Installer en 1 minute','Depuis le Microsoft Store, comme n\'importe quelle app.'],
      steps:[
        ['Installe-le','Clique sur « Obtenir sur le Microsoft Store », puis « Obtenir » dans le Store. Gratuit, aucun avertissement Windows.'],
        ['Lance-le','Depuis le menu Démarrer : « Couriers United Overlay ». Le Store le garde à jour.'],
        ['Connecte-toi','Avec le même compte Discord que sur le site. Une pastille Couriers United apparaît en jeu.'],
        ['Joue en fenêtré','Star Citizen en Fenêtré ou Plein écran fenêtré, puis Alt+F6 pour ouvrir le terminal.']
      ],
      s4:['04','Raccourcis','Les mains restent sur le clavier.'],
      keys:[['Alt+F6','Ouvrir / fermer le terminal'],['Alt+M','Ouvrir la messagerie'],['Alt+J','Prendre le dernier job alerté'],['Échap','Revenir au jeu']],
      s5:['05','Questions','Les réponses courtes.'],
      faq:[
        ['Est-ce que ça touche au jeu ?','Non. C\'est une fenêtre Windows séparée, comme Discord ou un navigateur : elle n\'injecte rien dans le jeu et ne lit pas sa mémoire. Tu restes responsable de son usage au regard des conditions de Cloud Imperium Games.'],
        ['Ça marche en plein écran exclusif ?','Non : choisis Fenêtré ou Plein écran fenêtré dans les options graphiques de Star Citizen, sinon Windows ne peut rien afficher par-dessus le jeu.'],
        ['Il faut le mettre à jour ?','Non : l\'overlay affiche le contenu du site, donc il suit les nouveautés tout seul, et le Microsoft Store met l\'app à jour quand une nouvelle version sort.'],
        ['Je n\'ai pas accès au Microsoft Store.','Télécharge le fichier .exe juste sous le bouton (2,5 Mo). Il n\'est pas signé : Windows peut afficher « Windows a protégé votre ordinateur », clique sur Informations complémentaires › Exécuter quand même.'],
        ['Et sur Mac ou Linux ?','Pour l\'instant, l\'overlay existe seulement pour Windows 10 et 11.']
      ],
      all:'Toutes les questions', endT:'Prêt à jouer sans Alt+Tab ?', endS:'Installe l\'overlay depuis le Microsoft Store, connecte-toi avec Discord, et retrouve Couriers United dans ton cockpit.'
    },
    en:{
      k:'In-game overlay · Windows 10/11', a:'The site,', b:'without leaving the game.',
      l:'A lightweight window on top of Star Citizen: jobs, crew availability, deliveries, messages and career, one shortcut away. No more Alt+Tab mid-flight.',
      demo:{ t:'Demo · the overlay in flight', play:'Play', pause:'Pause', replay:'Replay', close:'Close', dl:'Get it', skip:'Step',
        steps:[
          ['You\'re playing', 'The overlay stays out of the way: a small pill in a corner, your mouse goes to the game.'],
          ['A job drops', 'An alert shows up on top of the game: escort to Pyro, 80,000 aUEC.'],
          ['Alt+J', 'You take the job without leaving your cockpit. The host is notified.'],
          ['Alt+F6', 'The terminal opens: messages on top, career tracking below.'],
          ['Achievement unlocked', 'It shows up the moment you earn it.'],
          ['Esc', 'Everything folds away, back to flying.']
        ],
        ui:{ job:'NEW JOB', jobT:'Escort · Pyro', jobR:'80,000 aUEC', take:'Alt+J to take it', taken:'Job accepted', comms:'Messages', career:'Jobber career', next:'12 / 15 missions', m1:'Kaelith', t1:'Leaving Ruin Station in 5 min?', m2:'You', t2:'Ok, on my way.', ach:'ACHIEVEMENT UNLOCKED', achT:'Trusted escort', online:'3 online' } },
      dl:'Get it from Microsoft Store', how:'See how it works', meta:'v{v} · free · Windows 10/11', alt:'No Store? Download the .exe', cap:'Terminal · Alt+F6',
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
      s3:['03','Install in 1 minute','From Microsoft Store, like any other app.'],
      steps:[
        ['Install it','Click "Get it from Microsoft Store", then "Get" in the Store. Free, no Windows warning.'],
        ['Launch it','From the Start menu: "Couriers United Overlay". The Store keeps it up to date.'],
        ['Sign in','With the same Discord account as on the website. A Couriers United badge appears in game.'],
        ['Play windowed','Star Citizen in Windowed or Borderless, then Alt+F6 to open the terminal.']
      ],
      s4:['04','Shortcuts','Hands stay on the keyboard.'],
      keys:[['Alt+F6','Open / close the terminal'],['Alt+M','Open messages'],['Alt+J','Take the last alerted job'],['Esc','Back to the game']],
      s5:['05','Questions','Short answers.'],
      faq:[
        ['Does it touch the game?','No. It\'s a separate Windows window, like Discord or a browser: it injects nothing into the game and doesn\'t read its memory. You remain responsible for using it within Cloud Imperium Games\' terms.'],
        ['Does it work in exclusive fullscreen?','No: pick Windowed or Borderless in Star Citizen\'s graphics settings, otherwise Windows can\'t draw anything on top of the game.'],
        ['Do I need to update it?','No: the overlay shows the site\'s content, so it follows new features on its own, and Microsoft Store updates the app when a new version ships.'],
        ['I can\'t use Microsoft Store.','Download the .exe file right below the button (2.5 MB). It isn\'t signed: Windows may show "Windows protected your PC", click More info › Run anyway.'],
        ['What about Mac or Linux?','For now, the overlay only exists for Windows 10 and 11.']
      ],
      all:'All questions', endT:'Ready to play without Alt+Tab?', endS:'Install the overlay from Microsoft Store, sign in with Discord, and find Couriers United in your cockpit.'
    }
  };
  var IC = {
    bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20h4"/>',
    form:'<rect x="4" y="3" width="16" height="18"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    crew:'<circle cx="8" cy="8.5" r="2.8"/><circle cx="16.5" cy="9.5" r="2.3"/><path d="M3 19c.6-3.3 2.6-5 5-5s4.4 1.7 5 5"/><path d="M14 14.6c.8-.4 1.6-.6 2.5-.6 2 0 3.7 1.4 4.2 4.5"/>',
    chat:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    rank:'<path d="M12 3 20 7v6c0 4.5-3.4 7.4-8 8-4.6-.6-8-3.5-8-8V7z"/><path d="M8 11l4 2.5 4-2.5M8 14.5l4 2.5 4-2.5"/>',
    shield:'<path d="M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    dl:'<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
    store:'<path d="M4 4h7.2v7.2H4zM12.8 4H20v7.2h-7.2zM4 12.8h7.2V20H4zM12.8 12.8H20V20h-7.2z"/>'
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
        '<div class="cu-ovp-cta"><a class="btn-primary cu-ovp-dl" href="' + STORE + '" target="_blank" rel="noopener">' + svg('store') + '<span>' + esc(t.dl) + '</span></a>' +
        '<button type="button" class="btn-secondary cu-ovp-how" data-ovp="how"><span class="pl">▶</span>' + esc(t.how) + '</button></div>' +
        '<p class="cu-ovp-meta">' + esc(t.meta.replace('{v}', VER)) + '<span class="sep">·</span><a class="cu-ovp-exe" href="' + DL + '" download>' + esc(t.alt) + '</a></p>' +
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
        '<div class="cu-l-cta"><a class="btn-primary cu-ovp-dl" href="' + STORE + '" target="_blank" rel="noopener">' + svg('store') + '<span>' + esc(t.dl) + '</span></a></div></section>';
    el.__lang = L;
  }


  /* ---------------------------------------------------------- démo animée (« Voir comment ça marche ») */
  var DEMO_MS = 3600, demoT = null, demoPrev = null;
  function demoHtml(t){
    var D = t.demo, u = D.ui, esc = window.CU.esc;
    var stars = ''; for(var i = 0; i < 46; i++) stars += '<i style="left:' + ((i * 37) % 100) + '%;top:' + ((i * 53) % 78) + '%;--d:' + (i % 7) + '"></i>';
    var keys = function(k){ return k.split('+').map(function(x){ return '<kbd>' + esc(x) + '</kbd>'; }).join('<b>+</b>'); };
    return '<div class="cu-ovd-box" role="dialog" aria-modal="true" aria-labelledby="cuOvdT">' +
      '<header class="cu-ovd-h"><h2 id="cuOvdT"><i></i>' + esc(D.t) + '</h2><button type="button" class="cu-ovd-x" data-ovd="x" aria-label="' + esc(D.close) + '">✕</button></header>' +
      '<div class="cu-ovd-view"><div class="cu-ovd-stage" data-s="0" aria-hidden="true">' +
        '<div class="ovd-sky">' + stars + '</div><div class="ovd-planet"></div>' +
        '<div class="ovd-ship"><svg viewBox="0 0 120 40"><path d="M6 20 L70 10 L114 20 L70 30 Z"/><path d="M40 14 L56 4 L64 12 M40 26 L56 36 L64 28"/></svg><span class="ovd-trail"></span></div>' +
        '<div class="ovd-hud"><span>QT · PYRO GATE</span><span>SCM 212 m/s</span></div><div class="ovd-ret"></div>' +
        '<div class="ovd-pill"><span class="d"></span><b>CU</b><span>' + esc(u.online) + '</span></div>' +
        '<div class="ovd-alert"><div class="k">' + esc(u.job) + '</div><div class="t">' + esc(u.jobT) + '</div><div class="r">' + esc(u.jobR) + '</div><div class="a"><span class="off">' + keys('Alt+J') + ' <i class="tx">' + esc(u.take) + '</i></span><span class="on">✓ ' + esc(u.taken) + '</span></div><span class="bar"></span></div>' +
        '<div class="ovd-term"><div class="ovd-th">TERMINAL // ALT+F6</div>' +
          '<div class="ovd-col"><section class="ovd-comms"><h4>' + esc(u.comms) + '</h4><p class="m1"><b>' + esc(u.m1) + '</b>' + esc(u.t1) + '</p><p class="m2 me"><b>' + esc(u.m2) + '</b>' + esc(u.t2) + '</p></section>' +
          '<section class="ovd-car"><h4>' + esc(u.career) + '</h4><div class="ovd-bar"><span></span></div><small>' + esc(u.next) + '</small><div class="ovd-rk"><i></i><i></i><i></i><i></i><i></i></div></section></div></div>' +
        '<div class="ovd-ach"><span class="ic">★</span><div><small>' + esc(u.ach) + '</small><b>' + esc(u.achT) + '</b></div></div>' +
        '<div class="ovd-keys">' + ['', '', 'Alt+J', 'Alt+F6', '', 'Esc'].map(function(k, i){ return k ? '<span class="k' + i + '">' + keys(k) + '</span>' : ''; }).join('') + '</div>' +
      '</div>' +
        '<div class="ovd-cap"><span class="n">01</span><div><b></b><p></p></div></div></div>' +
      '<footer class="cu-ovd-f"><button type="button" class="cu-ovd-pp" data-ovd="pp" aria-label="' + esc(D.pause) + '"><span class="i-pause">❚❚</span><span class="i-play">▶</span></button>' +
        '<ol class="cu-ovd-tl">' + D.steps.map(function(st, i){ return '<li><button type="button" data-ovd="go" data-v="' + i + '" aria-label="' + esc(D.skip + ' ' + (i + 1) + ' : ' + st[0]) + '"><span class="fill"></span><em>' + esc(st[0]) + '</em></button></li>'; }).join('') + '</ol>' +
        '<a class="btn-primary cu-ovd-dl" href="' + STORE + '" target="_blank" rel="noopener">' + svg('store') + '<span>' + esc(D.dl) + '</span></a></footer>' +
      '<p class="cu-ovd-live" aria-live="polite"></p></div>';
  }
  function openDemo(){
    var t = TXT[window.CU.lang()] || TXT.en, D = t.demo;
    closeDemo();
    demoPrev = d.activeElement;
    var m = d.createElement('div'); m.className = 'cu-ovd'; m.id = 'cuOvd'; m.innerHTML = demoHtml(t);
    d.body.appendChild(m); d.documentElement.classList.add('cu-ovd-open');
    var stage = m.querySelector('.cu-ovd-stage'), cap = m.querySelector('.ovd-cap'), live = m.querySelector('.cu-ovd-live');
    var lis = m.querySelectorAll('.cu-ovd-tl li'), step = 0, playing = true, reduce = false;
    try{ reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
    function show(i){
      step = (i + D.steps.length) % D.steps.length;
      stage.setAttribute('data-s', step);
      cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
      cap.querySelector('.n').textContent = '0' + (step + 1);
      cap.querySelector('b').textContent = D.steps[step][0]; cap.querySelector('p').textContent = D.steps[step][1];
      live.textContent = D.steps[step][0] + '. ' + D.steps[step][1];
      [].forEach.call(lis, function(li, k){ li.className = k < step ? 'done' : k === step ? 'cur' : ''; });
      m.style.setProperty('--ovd-ms', DEMO_MS + 'ms');
      m.classList.toggle('is-paused', !playing);
      clearTimeout(demoT);
      if(playing) demoT = setTimeout(function(){ show(step + 1); }, DEMO_MS);
    }
    function setPlay(on){ playing = on; var b = m.querySelector('.cu-ovd-pp'); b.setAttribute('aria-label', on ? D.pause : D.play); show(step); }
    if(reduce) playing = false;
    m.addEventListener('click', function(e){
      if(e.target === m){ closeDemo(); return; }
      var b = e.target.closest('[data-ovd]'); if(!b) return;
      var a = b.getAttribute('data-ovd');
      if(a === 'x') closeDemo();
      else if(a === 'pp') setPlay(!playing);
      else if(a === 'go') show(+b.getAttribute('data-v'));
    });
    m.__key = function(e){
      if(e.key === 'Escape'){ e.preventDefault(); closeDemo(); }
      else if(e.key === 'ArrowRight') show(step + 1);
      else if(e.key === 'ArrowLeft') show(step - 1);
      else if(e.key === ' ' && e.target === d.body){ e.preventDefault(); setPlay(!playing); }
      else if(e.key === 'Tab'){ var f = m.querySelectorAll('button, a[href]'); if(!f.length) return; var first = f[0], last = f[f.length - 1];
        if(e.shiftKey && d.activeElement === first){ e.preventDefault(); last.focus(); } else if(!e.shiftKey && d.activeElement === last){ e.preventDefault(); first.focus(); } }
    };
    d.addEventListener('keydown', m.__key);
    requestAnimationFrame(function(){ m.classList.add('in'); show(0); var x = m.querySelector('.cu-ovd-x'); if(x) x.focus(); });
  }
  function closeDemo(){
    var m = d.getElementById('cuOvd'); clearTimeout(demoT);
    if(!m) return;
    d.removeEventListener('keydown', m.__key);
    m.classList.remove('in'); d.documentElement.classList.remove('cu-ovd-open');
    setTimeout(function(){ if(m.parentNode) m.parentNode.removeChild(m); }, 260);
    try{ if(demoPrev && demoPrev.focus) demoPrev.focus(); }catch(e){}
  }

  // compteur de téléchargements (console de gestion) : un clic sur le Store ou sur le .exe = un téléchargement, sans bloquer le lien
  d.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href*="CouriersUnitedOverlay"], a[href*="9P38WKDVHFBH"]'); if(!a) return;
    var fp = ''; try{ fp = localStorage.getItem('cu-fp') || ''; if(!fp){ fp = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('cu-fp', fp); } }catch(err){}
    try{ if(typeof sb !== 'undefined') sb.rpc('overlay_download_hit', { p_fp:fp }).then(function(){}, function(){}); }catch(err){}
  }, true);
  function ready(fn){ if(window.CU && window.CU.register) fn(); else setTimeout(function(){ ready(fn); }, 60); }
  ready(function(){
    window.CU.addScene('ovHud', scene);
    var el = d.createElement('div'); el.id = 'cuOvPage'; el.className = 'cu-page cu-ovp-page'; el.hidden = true;
    var anchor = d.getElementById('view-client-dash'); if(!anchor) return;
    anchor.parentNode.insertBefore(el, anchor);
    el.addEventListener('click', function(e){
      var b = e.target.closest('[data-ovp]'); if(!b) return;
      var a = b.getAttribute('data-ovp');
      if(a === 'how') openDemo();
      else if(a === 'faq'){ window.CU.go('faq'); setTimeout(function(){ var s = d.getElementById('cuFaq-overlay'); if(s) window.scrollTo({ top:s.getBoundingClientRect().top + window.scrollY - 96, behavior:'smooth' }); }, 300); }
    });
    window.CU.register('ingame', {
      el:function(){ return el; },
      onShow:function(){ if(el.__lang !== window.CU.lang() || !el.firstChild) build(el); },
      onHide:function(){ closeDemo(); }
    });
    var orig = window.setLang;
    if(typeof orig === 'function') window.setLang = function(){ var r = orig.apply(this, arguments); if(!el.hidden) build(el); else el.__lang = null; return r; };
  });
})();
