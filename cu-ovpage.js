/* =====================================================================
   COURIERS UNITED · Page « Overlay » (menu, sous la FAQ)
   Présente l'overlay en jeu : ce qu'il apporte, l'installation, les raccourcis.
   Installation : Microsoft Store (lien principal, app signée et mise à jour par Windows),
   ou /download/CouriersUnitedOverlay.exe en secours (~6,5 Mo, non signé).
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var DL = '/download/CouriersUnitedOverlay.exe', VER = '0.5.8';
  var STORE = 'https://apps.microsoft.com/detail/9P38WKDVHFBH?mode=direct';   // ouvre l'app Microsoft Store sous Windows
  var TXT = {
    fr:{
      k:'Overlay en jeu · Windows 10/11', a:'Le site,', b:'sans quitter le jeu.',
      l:'Une fenêtre légère posée par-dessus Star Citizen : jobs, dispo crew, livraisons, messagerie et carrière, à un raccourci de toi. Fini les Alt+Tab au milieu d\'un vol.',
      dl:'Obtenir sur le Microsoft Store', how:'Voir comment ça marche', meta:'v{v} · gratuit · Windows 10/11', alt:'Pas de Store ? Télécharger le .exe', cap:'Terminal · Alt+F6',
      s1:['01','Ce que ça change','Tout ce que tu fais sur le site, directement dans le cockpit.'],
      feats:[
        ['sos','À terre ? On vient','L\'overlay voit quand tu tombes et te propose un SOS. Le premier pilote qui accepte vient te relever.'],
        ['bell','Alertes en jeu','Nouveau job, message, commande, mission validée : une carte apparaît sur ton écran. Alt+J prend le dernier job alerté.'],
        ['form','Tout faire sans Alt+Tab','Publier un job, organiser un event, accepter une livraison, répondre à un acheteur : les formulaires s\'ouvrent dans l\'overlay.'],
        ['chat','Messagerie en direct','Tes conversations dans la colonne de droite, avec la présence en ligne et des réponses rapides. Alt+M pour l\'ouvrir.'],
        ['rank','Suivi de carrière','Tes rangs jobber, coursier et vendeur, ta progression et ton prochain objectif. Chaque succès débloqué s\'annonce en jeu.'],
        ['shield','Léger et discret','6,5 Mo, basé sur WebView2 (déjà dans Windows). Hors de ses panneaux, la souris reste au jeu. Il ne modifie jamais le jeu.']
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
        ['Est-ce que ça touche au jeu ?','Non. C\'est une fenêtre Windows séparée, comme Discord ou un navigateur : elle n\'injecte rien dans le jeu et ne lit pas sa mémoire. Si tu relies le jeu pour l\'alerte « à terre », il utilise le service officiel de Star Citizen, en lecture seule, et rien ne quitte ton PC. Tu restes responsable de son usage au regard des conditions de Cloud Imperium Games.'],
        ['Ça marche en plein écran exclusif ?','Non : choisis Fenêtré ou Plein écran fenêtré dans les options graphiques de Star Citizen, sinon Windows ne peut rien afficher par-dessus le jeu.'],
        ['Il faut le mettre à jour ?','Non : l\'overlay affiche le contenu du site, donc il suit les nouveautés tout seul, et le Microsoft Store met l\'app à jour quand une nouvelle version sort.'],
        ['Je n\'ai pas accès au Microsoft Store.','Télécharge le fichier .exe juste sous le bouton (6,5 Mo). Il n\'est pas signé : Windows peut afficher « Windows a protégé votre ordinateur », clique sur Informations complémentaires › Exécuter quand même.'],
        ['Et sur Mac ou Linux ?','Pour l\'instant, l\'overlay existe seulement pour Windows 10 et 11.']
      ],
      all:'Toutes les questions', endT:'Prêt à jouer sans Alt+Tab ?', endS:'Installe l\'overlay depuis le Microsoft Store, connecte-toi avec Discord, et retrouve Couriers United dans ton cockpit.'
    },
    en:{
      k:'In-game overlay · Windows 10/11', a:'The site,', b:'without leaving the game.',
      l:'A lightweight window on top of Star Citizen: jobs, crew availability, deliveries, messages and career, one shortcut away. No more Alt+Tab mid-flight.',
      dl:'Get it from Microsoft Store', how:'See how it works', meta:'v{v} · free · Windows 10/11', alt:'No Store? Download the .exe', cap:'Terminal · Alt+F6',
      s1:['01','What it changes','Everything you do on the site, right in the cockpit.'],
      feats:[
        ['sos','Down? We\'re coming','The overlay sees when you go down and offers an SOS. The first pilot to accept comes to get you.'],
        ['bell','In-game alerts','New job, message, order, approved mission: a card pops up on your screen. Alt+J takes the last alerted job.'],
        ['form','No more Alt+Tab','Post a job, host an event, accept a delivery, reply to a buyer: forms open inside the overlay.'],
        ['chat','Live messages','Your conversations in the right column, with online presence and quick replies. Alt+M to open.'],
        ['rank','Career tracker','Your jobber, courier and seller ranks, your progress and your next goal. Every unlocked achievement is announced in game.'],
        ['shield','Light and discreet','6.5 MB, built on WebView2 (already in Windows). Outside its panels, the mouse stays in the game. It never modifies the game.']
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
        ['Does it touch the game?','No. It\'s a separate Windows window, like Discord or a browser: it injects nothing into the game and doesn\'t read its memory. If you link the game for the "you\'re down" alert, it uses Star Citizen\'s official service, read-only, and nothing leaves your PC. You remain responsible for using it within Cloud Imperium Games\' terms.'],
        ['Does it work in exclusive fullscreen?','No: pick Windowed or Borderless in Star Citizen\'s graphics settings, otherwise Windows can\'t draw anything on top of the game.'],
        ['Do I need to update it?','No: the overlay shows the site\'s content, so it follows new features on its own, and Microsoft Store updates the app when a new version ships.'],
        ['I can\'t use Microsoft Store.','Download the .exe file right below the button (6.5 MB). It isn\'t signed: Windows may show "Windows protected your PC", click More info › Run anyway.'],
        ['What about Mac or Linux?','For now, the overlay only exists for Windows 10 and 11.']
      ],
      all:'All questions', endT:'Ready to play without Alt+Tab?', endS:'Install the overlay from Microsoft Store, sign in with Discord, and find Couriers United in your cockpit.'
    }
  };
  var IC = {
    sos:'<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',
    bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20h4"/>',
    form:'<rect x="4" y="3" width="16" height="18"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    chat:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    rank:'<path d="M12 3 20 7v6c0 4.5-3.4 7.4-8 8-4.6-.6-8-3.5-8-8V7z"/><path d="M8 11l4 2.5 4-2.5M8 14.5l4 2.5 4-2.5"/>',
    shield:'<path d="M12 3 20 6v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    dl:'<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
    store:'<path d="M4 4h7.2v7.2H4zM12.8 4H20v7.2h-7.2zM4 12.8h7.2V20H4zM12.8 12.8H20V20h-7.2z"/>'
  };
  function svg(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true">' + IC[k] + '</svg>'; }

  var film = null;   // le film de présentation (cu-ovfilm.js) : il s'arrête seul quand il n'est plus à l'écran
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
      '</div></header><div class="cu-ovp-film" id="cuOvFilm"></div>' +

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
    if(film) film.destroy(); film = window.CUOvFilm ? window.CUOvFilm.mount(d.getElementById('cuOvFilm'), { lang:window.CU.lang }) : null;
  }


  // compteur de téléchargements (console de gestion) : un clic sur le Store ou sur le .exe = un téléchargement, sans bloquer le lien
  d.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href*="CouriersUnitedOverlay"], a[href*="9P38WKDVHFBH"]'); if(!a) return;
    var fp = ''; try{ fp = localStorage.getItem('cu-fp') || ''; if(!fp){ fp = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('cu-fp', fp); } }catch(err){}
    try{ if(typeof sb !== 'undefined') sb.rpc('overlay_download_hit', { p_fp:fp }).then(function(){}, function(){}); }catch(err){}
  }, true);
  function ready(fn){ if(window.CU && window.CU.register) fn(); else setTimeout(function(){ ready(fn); }, 60); }
  ready(function(){
    var el = d.createElement('div'); el.id = 'cuOvPage'; el.className = 'cu-page cu-ovp-page'; el.hidden = true;
    var anchor = d.getElementById('view-client-dash'); if(!anchor) return;
    anchor.parentNode.insertBefore(el, anchor);
    el.addEventListener('click', function(e){
      var b = e.target.closest('[data-ovp]'); if(!b) return;
      var a = b.getAttribute('data-ovp');
      if(a === 'how'){ if(film){ film.seek(0); film.play(); } var fv = d.getElementById('cuOvFilm'); if(fv) fv.scrollIntoView({ behavior:'smooth', block:'center' }); }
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
