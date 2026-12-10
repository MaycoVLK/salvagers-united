/* =====================================================================
   COURIERS UNITED · Nouveautés (« Hey <joueur>, nouvelle fonctionnalité sur le site »)
   Une seule liste, lue par le site (cu-tour.js) et par l'overlay (overlay.html).
   À chaque fonctionnalité mise en ligne (pas pour un correctif) :
     1. ajouter ses étapes à la visite guidée complète (cu-tour.js et la visite de l'overlay) ;
     2. ajouter une entrée EN TÊTE de la liste ci-dessous, en citant ces étapes par leur clé.
   Au prochain chargement, chaque joueur connecté qui a déjà fait la visite voit une fenêtre « Voir / Passer » ;
   « Voir » rejoue seulement ces étapes. Le site retient la dernière vue sur le profil (profiles.news_seen, tous appareils) ;
   l'overlay a sa propre mémoire (il présente ses propres étapes, une fois par installation).
   Une nouveauté de plus de 30 jours n'est plus proposée.
     id      : unique, jamais réutilisé (date + nom)
     at      : date de mise en ligne (AAAA-MM-JJ)
     fr / en : t = nom de la fonctionnalité, s = une phrase qui donne envie
     (la nouveauté est aussi épinglée 7 jours en tête de « Cette semaine dans le 'verse », cu-activity.js)
     site    : clés des étapes de cu-tour.js · overlay : clés (5e colonne) des étapes de la visite de l'overlay
   ===================================================================== */
window.CU_NEWS = [
  { id:'2026-12-10-player-radios', at:'2026-12-10',
    fr:{ t:'Crée ta propre radio', s:'Le lecteur accueille maintenant les radios des joueurs. Crée ta station (pochette, nom, jusqu\'à 10 morceaux, tes créations ou Suno), un admin l\'écoute, puis elle passe à l\'antenne pour tout le monde, sur le site et dans l\'overlay.' },
    en:{ t:'Create your own radio', s:'The player now hosts player radios. Create your station (cover, name, up to 10 tracks, your own music or Suno), an admin listens to it, then it goes on air for everyone, on the site and in the overlay.' },
    site:['myradio'], overlay:['myradio'] },
  { id:'2026-12-08-chess', at:'2026-12-08', desktop:true,
    fr:{ t:'Échecs Drake Interplanetary', s:'Nouveau dans l\'arcade : un échiquier en 3D aux couleurs de Drake, avec une vue de dessus. Défie un joueur et jouez chacun à votre rythme : la partie reste ouverte des heures ou des jours, ton adversaire est prévenu à chaque coup.' },
    en:{ t:'Drake Interplanetary chess', s:'New in the arcade: a 3D chessboard in Drake colours, with a top view. Challenge a player and you each play at your own pace: the game stays open for hours or days, and your opponent is notified on every move.' },
    site:['chess'], overlay:['chess'] },
  { id:'2026-12-08-ms-store', at:'2026-12-08', desktop:true,
    fr:{ t:'L\'overlay est sur le Microsoft Store', s:'Couriers United Overlay s\'installe maintenant depuis le Microsoft Store : app vérifiée par Microsoft, plus d\'avertissement Windows, et mises à jour automatiques. Lien direct dans la page Overlay du menu.' },
    en:{ t:'The overlay is on Microsoft Store', s:'Couriers United Overlay now installs from Microsoft Store: an app checked by Microsoft, no more Windows warning, and automatic updates. Direct link on the Overlay page in the menu.' },
    site:['overlay'], overlay:[] },
  { id:'2026-12-07-radio-qj', at:'2026-12-07',
    fr:{ t:'Nouvelle station : Quasi Jazzy Radio', s:'La radio a maintenant deux stations. À côté de Salvage and Riff, voici le jazz spatial de Jon Martel : 7 titres, de Void Drifta à To Theta and Beyond. Choisis ta station, puis ouvre son album pour choisir un titre.' },
    en:{ t:'New station: Quasi Jazzy Radio', s:'The radio now has two stations. Next to Salvage and Riff, here is Jon Martel\'s space jazz: 7 tracks, from Void Drifta to To Theta and Beyond. Pick your station, then open its album to choose a track.' },
    site:['music'], overlay:['music'] },
  { id:'2026-12-07-radio-3', at:'2026-12-07',
    fr:{ t:'Radio : 3 nouveaux titres et un lecteur repensé', s:'S.U Medical Check-up, Nyxian Bikini Chicks et Fill my Hold rejoignent Salvage and Riff : 9 titres à l\'antenne. Le lecteur s\'éclaire aux couleurs de la pochette, la liste montre le titre en cours et celui « À suivre ».' },
    en:{ t:'Radio: 3 new tracks and a redesigned player', s:'S.U Medical Check-up, Nyxian Bikini Chicks and Fill my Hold join Salvage and Riff: 9 tracks on air. The player now glows with the cover\'s colours, and the list shows the current track and the one "Up next".' },
    site:['music'], overlay:['music'] },
  { id:'2026-12-07-arcade-fx', at:'2026-12-07', desktop:true,
    fr:{ t:'Soute et Pyro passent au niveau d\'Assaut au sol', s:'Nouveaux décors (géante gazeuse, naine rouge de Pyro, nébuleuses), éclairage, explosions et faisceau tracteur refaits. Et un vrai son pour les 3 jeux : canon, flak, réacteurs, faisceau qui monte en chauffe, placés à gauche ou à droite selon l\'action.' },
    en:{ t:'Cargo Hold and Pyro get the Ground Assault treatment', s:'New scenery (gas giant, Pyro\'s red dwarf, nebulae), rebuilt lighting, explosions and tractor beam. And real sound for all 3 games: cannon, flak, engines, a beam that whines as it heats up, panned left or right with the action.' },
    site:['arcade'], overlay:['arcade'] },
  { id:'2026-12-07-assaut', at:'2026-12-07', desktop:true,
    fr:{ t:'Assaut au sol, jusqu\'à 4 dans le même char', s:'Nouveau jeu dans l\'arcade : un char contre les Nine Tails, seul ou en équipage. Pilote, anti-aérien, tourelle lourde, AA arrière : invite tes amis, ils montent à bord même en pleine partie, et jouer ensemble rapporte gros. La radio tourne en fond.' },
    en:{ t:'Ground Assault, up to 4 in the same tank', s:'New arcade game: one tank against the Nine Tails, solo or as a crew. Driver, anti-air, heavy turret, rear AA: invite your friends, they climb aboard even mid-run, and playing together pays big. The radio plays in the background.' },
    site:['arcade'], overlay:['arcade'] },
  { id:'2026-12-07-arcade-overlay', at:'2026-12-07', desktop:true,
    fr:{ t:'L\'arcade arrive en jeu', s:'Soute et Embuscade dans Pyro se jouent maintenant dans le terminal, sans quitter Star Citizen (duels compris). Nouveau classement de tous les temps à côté de celui de la semaine, et 2 nouveaux titres sur la radio.' },
    en:{ t:'The arcade comes in game', s:'Cargo Hold and Pyro Ambush now play right in the terminal, without leaving Star Citizen (duels included). New all-time leaderboard next to the weekly one, and 2 new tracks on the radio.' },
    site:['arcade'], overlay:['arcade'] },
  { id:'2026-12-06-arcade', at:'2026-12-06', desktop:true,
    fr:{ t:'Arcade de bord', s:'2 mini-jeux pour les trajets quantum : Soute (en solo ou en duel contre un autre joueur) et Embuscade dans Pyro. Classement de la semaine. Rangée dans « Hors service », sur ordinateur.' },
    en:{ t:'Onboard arcade', s:'2 mini-games for quantum travel: Cargo Hold (solo or head-to-head against another player) and Pyro Ambush. Weekly leaderboard. Tucked in "Off duty", on desktop.' },
    site:['arcade'], overlay:[] },
  { id:'2026-12-05-radio', at:'2026-12-05',
    fr:{ t:'Radio Salvage and Riff', s:'6 titres de synthwave industrielle à écouter en jouant : coin « Hors service » du site et accueil du terminal en jeu. Un mini lecteur te suit partout.' },
    en:{ t:'Salvage and Riff radio', s:'6 industrial synthwave tracks to play while you fly: the "Off duty" corner of the site and the in-game terminal home. A mini player follows you everywhere.' },
    site:['music'], overlay:['music'] },
  { id:'2026-12-04-where-to-sell', at:'2026-12-04',
    fr:{ t:'Où vendre ?', s:'Indique ta ressource, où tu es et tes caisses : 3 routes de vente sortent, la plus proche, la plus rentable et celle qui reprend le plus.' },
    en:{ t:'Where to sell?', s:'Enter your commodity, location and crates: you get 3 selling routes, the closest, the most profitable and the one that takes the most.' },
    site:['quick', 'sell'], overlay:['quick', 'sell'] }
];
/* nouveautés pas encore vues par ce joueur (la plus récente d'abord). seen = id de la dernière vue (profil ou appareil) */
window.CU_NEWS_PENDING = function(seen){
  var list = window.CU_NEWS || [], out = [], limit = Date.now() - 30 * 864e5;
  for(var i = 0; i < list.length; i++){
    if(list[i].id === seen) break;
    if(new Date(list[i].at + 'T00:00:00Z').getTime() >= limit) out.push(list[i]);
  }
  return out;
};
