/* =====================================================================
   COURIERS UNITED · Nouveautés (« Hey <joueur>, nouvelle fonctionnalité sur le site »)
   Une seule liste, lue par le site (cu-tour.js) et par l'overlay (cu-ov.js).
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
     site    : clés des étapes de cu-tour.js · overlay : clés (k) des étapes de la visite de l'overlay (TSTEPS, cu-ov.js)
   ===================================================================== */
window.CU_NEWS = [
  { id:'2026-12-29-cadres', at:'2026-12-29',
    fr:{ t:'Les cadres animés sortent des boutiques', s:'Survole le pseudo d\'un joueur : son cadre s\'affiche, avec la façon de le gagner et le nombre de joueurs qui l\'ont. Les trois premiers du classement posent sur leur bannière. Et quand tu gagnes un cadre, tu le portes en un clic.' },
    en:{ t:'Animated frames, out in the open', s:'Hover over a player\'s name: their frame shows up, with how to earn it and how many players have it. The top three of the rankings stand on their banner. And when you earn a frame, you wear it in one click.' },
    site:['online', 'podium'], overlay:[] },
  { id:'2026-12-29-explorateur', at:'2026-12-29',
    fr:{ t:'Nouvelle carrière : explorateur', s:'Chaque lieu que tu notes sur la Map te fait grimper, d\'Éclaireur à Pionnier. 14 succès à trouver, et six cadres animés à gagner : bivouac, aurore, lac souterrain, épave, avant-poste et trois soleils. Les cinq cadres des jobs sont redessinés aussi.' },
    en:{ t:'New career: explorer', s:'Every place you save on the Map moves you up, from Scout to Pioneer. 14 achievements to find, and six animated frames to win: bivouac, aurora, underground lake, derelict, outpost and three suns. The five job frames have been redrawn too.' },
    site:['explorer'], overlay:['explorer'] },
  { id:'2026-12-29-map', at:'2026-12-29',
    fr:{ t:'La Map de ton organisation', s:'Un bon coin à garder ? Note-le avec sa photo vue du dessus, ses ressources et ses accès : toute ton organisation le retrouve. Chacun peut y prendre sa parcelle, et l\'overlay t\'y emmène en vol, jusqu\'à la photo du lieu.' },
    en:{ t:'Your organization\'s Map', s:'Found a spot worth keeping? Save it with a photo from above, its resources and its access: your whole organization finds it again. Everyone can claim a plot there, and the overlay flies you to it, right up to the photo of the place.' },
    site:['orgmap'], overlay:['map'] },
  { id:'2026-12-29-arrivee', at:'2026-12-29',
    fr:{ t:'Tu arrives quelque part ? L\'overlay te dit où', s:'L\'air est-il respirable, quelle température, quel hangar au maximum, y a-t-il l\'autoload : la réponse s\'affiche en jeu au moment où tu arrives. Il faut la dernière version de l\'appli, sur le Microsoft Store.' },
    en:{ t:'Arriving somewhere? The overlay tells you where', s:'Is the air breathable, how hot is it, what is the largest hangar, is there autoload: the answer shows in game as you arrive. It needs the latest version of the app, on Microsoft Store.' },
    site:['overlay'], overlay:['arrive'] },
  { id:'2026-12-28-points', at:'2026-12-28',
    fr:{ t:'Couriers United, en points', s:'Le casque est maintenant au cœur du logo, et tout le site s\'anime en nuage de points : tes commandes, tes jobs, ton équipage place par place, et le logo de ton organisation au QG. Ton vaisseau et son nom s\'affichent sur ton profil.' },
    en:{ t:'Couriers United, in points', s:'The helmet now sits at the heart of the logo, and the whole site moves as a point cloud: your orders, your jobs, your crew seat by seat, and your organization\'s logo at the HQ. Your ship and its name show on your profile.' },
    site:['quick', 'jobs', 'org', 'company'], overlay:['quick', 'org', 'profile'] },
  { id:'2026-12-26-profil', at:'2026-12-26',
    fr:{ t:'Ton profil fait peau neuve', s:'Une grande bannière avec ton cadre animé, enfin visible par tous, ton logo, tes insignes de rang et tes chiffres d\'un coup d\'œil. Annonces, blueprints, recherches, carrière et succès sont rangés en onglets, et tout le monde voit la même page que toi.' },
    en:{ t:'Your profile, redesigned', s:'A large banner with your animated frame, finally visible to everyone, your logo, your rank badges and your numbers at a glance. Listings, blueprints, wanted items, career and achievements sit in tabs, and everyone sees the same page as you.' },
    site:['company'], overlay:['profile'] },
  { id:'2026-12-23-orgs-brief', at:'2026-12-23',
    fr:{ t:'L\'ordre du jour de ton organisation', s:'Un titre, un mot, une photo : le chef ou un officier l\'écrit, et tous les membres le voient au QG et sur leur dashboard. Le QG change aussi : la prochaine sortie avec son équipage et ses places libres, et la semaine jour par jour.' },
    en:{ t:'Your organization\'s order of the day', s:'A title, a few words, a photo: the leader or an officer writes it, and every member sees it at the HQ and on their dashboard. The HQ changes too: the next outing with its crew and free seats, and the week day by day.' },
    site:['orgbrief'], overlay:['brief'] },
  { id:'2026-12-23-bord', at:'2026-12-23',
    fr:{ t:'Matériel de bord fait peau neuve', s:'Tôles crème usées, gaines rouges, tubes allumés, radar à lunette de métal et cadran dont l\'aiguille cherche : le style a été entièrement refait d\'après l\'idée d\'un joueur. Sur le site et dans l\'overlay, en trois couleurs.' },
    en:{ t:'Ship hardware, rebuilt', s:'Worn cream panels, red hoses, glowing tubes, a metal-rimmed radar scope and a gauge with a restless needle: the style has been rebuilt from a player\'s idea. On the site and in the overlay, in three colours.' },
    site:['style'], overlay:['look'] },
  { id:'2026-12-23-orgs-color', at:'2026-12-23',
    fr:{ t:'Tes jobs d\'organisation, reconnaissables d\'un coup d\'œil', s:'Un job réservé, ou le SOS d\'un des tiens, porte maintenant la couleur et l\'emblème de ton organisation, sur le site, dans l\'overlay et sur Discord. Et sur votre serveur, le bot peut aussi annoncer tous les jobs publics de Couriers United.' },
    en:{ t:'Spot your organization\'s jobs at a glance', s:'A reserved job, or an SOS from one of your own, now wears your organization\'s colour and emblem, on the site, in the overlay and on Discord. And on your server, the bot can also announce every public Couriers United job.' },
    site:['org'], overlay:['org'] },
  { id:'2026-12-23-orgs-theme', at:'2026-12-23',
    fr:{ t:'Le site aux couleurs de ton organisation', s:'Le chef part d\'un des quatre styles, choisit ses couleurs, et tout le site change en direct, logo compris. Ses membres le trouvent dans le choix du style, sur le site et dans l\'overlay. Et l\'annuaire montre maintenant toutes les organisations, avec leur description.' },
    en:{ t:'The site in your organization\'s colours', s:'The leader starts from one of the four styles, picks the colours, and the whole site changes live, logo included. Members find it in the style picker, on the site and in the overlay. And the directory now shows every organization, with its description.' },
    site:['orgtheme', 'orgdir'], overlay:['look'] },
  { id:'2026-12-23-orgs', at:'2026-12-23',
    fr:{ t:'Ton organisation a son QG', s:'Crée-la en une minute, colle ton lien sur ton Discord et tes membres sont dedans. Un job ou un event peut maintenant être ouvert à tous, ou réservé aux tiens. Et le bot peut l\'annoncer sur votre propre serveur.' },
    en:{ t:'Your organization has its HQ', s:'Create it in a minute, paste your link on your Discord and your members are in. A job or event can now be open to everyone, or reserved for your own. And the bot can announce it on your own server.' },
    site:['org'], overlay:['org'] },
  { id:'2026-12-22-styles', at:'2026-12-22',
    fr:{ t:'Choisis ton style', s:'Néon et sa mégalopole cyberpunk qui vit derrière les pages, trafic et usines compris, Matériel de bord et ses touches, ses vis et ses écrans d\'appareil spatial, Rétro et son terminal cathodique où tout est dessiné en lumière, avec des objets 3D qui tournent, ou Terminal comme avant. Trois couleurs ou plus par style, chacun avec son fond et toutes ses animations, jusqu\'au passage grand / compact de l\'overlay. Rien ne change de place, et l\'overlay suit ton choix.' },
    en:{ t:'Pick your style', s:'Neon and its cyberpunk megacity alive behind the pages, traffic and factories included, Ship hardware with its keys, bolts and device screens, Retro and its cathode-ray terminal drawn entirely in light, with spinning 3D objects, or Terminal as before. Three or more colours per style, each with its own background and all its animations, down to the overlay\'s large / compact switch. Nothing moves, and the overlay follows your choice.' },
    site:['style'], overlay:['look'] },
  { id:'2026-12-22-overlay', at:'2026-12-22',
    fr:{ t:'Un overlay tout neuf', s:'Le site en entier, par-dessus Star Citizen : même menu, mêmes pages, même messagerie. En haut, ton personnage en direct, et ton vaisseau dès que tu prends les commandes. En compact, il se range à droite comme un téléphone.' },
    en:{ t:'A brand new overlay', s:'The whole site on top of Star Citizen: same menu, same pages, same messages. At the top, your character live, and your ship as soon as you take the controls. In compact, it tucks to the right like a phone.' },
    site:['overlay'], overlay:['live', 'fmt'] },
  { id:'2026-12-21-secourisme', at:'2026-12-21',
    fr:{ t:'À terre ? Appelle les secours', s:'Un bouton SOS sur le site et dans l\'overlay : où tu es, combien tu offres, et ton appel part à tous les pilotes en ligne. Le premier qui accepte vient te relever. Dans l\'overlay, relie Star Citizen une fois et il te le propose dès que tu tombes.' },
    en:{ t:'Down? Call for a rescue', s:'An SOS button on the site and in the overlay: where you are, how much you offer, and your call goes out to every pilot online. The first to accept comes to get you. In the overlay, link Star Citizen once and it offers it the moment you go down.' },
    site:['sos'], overlay:['sos', 'link'] },
  { id:'2026-12-14-cu-routes', at:'2026-12-14',
    fr:{ t:'Commerce : des routes rien qu\'à nous', s:'Les routes en tête de UEX, tout le monde les fait : les stocks sont vides à l\'arrivée. L\'achat-revente croise maintenant lui-même les prix de chaque ressource dans chaque terminal, se fie au stock moyen, écarte les stocks presque vides et fait passer les routes de tout le monde après les autres. Et quand un membre prend une route, ce qu\'il va acheter est réservé 90 minutes : on ne vous envoie plus à deux au même terminal.' },
    en:{ t:'Trade: routes of our own', s:'Everyone runs the top UEX routes: stocks are empty when you arrive. Trading now crosses the prices of every commodity at every terminal itself, trusts the average stock, skips nearly empty stocks and puts the routes everyone runs after the others. And when a member takes a route, what they will buy is held for 90 minutes: we no longer send two of you to the same terminal.' },
    site:['trade'], overlay:['sell'] },
  { id:'2026-12-13-trade-routes', at:'2026-12-13',
    fr:{ t:'Commerce : routes à plusieurs arrêts', s:'Un seul terminal remplit rarement ta soute. L\'achat-revente compose maintenant 3 routes à plusieurs arrêts (gain max, gros chargement, petit budget) : on charge sur plusieurs terminaux, souvent sur la même lune, puis on vend au meilleur endroit. Si un autre système rapporte nettement plus (Pyro, par exemple), une des 3 routes t\'y emmène par le portail : « Vaut le voyage ». La route s\'anime sur la carte, zoomable à la molette ou au pincement, avec l\'investissement, la plus-value, les Gm et quoi acheter et vendre à chaque arrêt. Une fois prise, elle reste en tête de ton dashboard, carte et étapes comprises, jusqu\'à « Terminer ».' },
    en:{ t:'Trade: multi-stop routes', s:'One terminal rarely fills your hold. Trading now builds 3 multi-stop routes (max profit, bulk haul, small budget): load up at several terminals, often on the same moon, then sell at the best place. If another system pays much more (Pyro, for example), one of the 3 routes takes you there through the gateway: "Worth the trip". The route animates on the map, zoomable with the scroll wheel or a pinch, with the investment, profit, Gm and what to buy and sell at each stop. Once taken, it stays at the top of your dashboard, map and stops included, until you hit "Done".' },
    site:['trade'], overlay:['sell'] },
  { id:'2026-12-12-hot-cargo', at:'2026-12-12',
    fr:{ t:'Où vendre : cargaison volée', s:'Cargo piraté ? Dans « Où vendre ma cargaison », active « Marchandises volées » : seuls les terminaux qui ne posent pas de questions (comme Devlin Scrap & Salvage) sont proposés, et tout le site passe en mode pirate.' },
    en:{ t:'Where to sell: stolen cargo', s:'Pirated cargo? In "Where to sell my cargo", turn on "Stolen goods": only terminals that ask no questions (like Devlin Scrap & Salvage) are suggested, and the whole site goes pirate mode.' },
    site:['trade'], overlay:['sell'] },
  { id:'2026-12-11-refinery', at:'2026-12-11',
    fr:{ t:'Raffinerie : un timer par minerai', s:'Note ce que tu viens de déposer à la raffinerie (minerai, raffinerie avec son bonus ou malus pour ce minerai, temps restant) : le compte à rebours s\'affiche dans tes Priorités, et une notification reste à l\'écran, sur le site et dans l\'overlay, quand c\'est prêt. Les actions rapides deviennent : Me rendre dispo, Commerce, Raffinerie.' },
    en:{ t:'Refinery: a timer per ore', s:'Note what you just dropped off at the refinery (ore, refinery with its bonus or penalty for that ore, time remaining): the countdown shows in your Priorities, and a notification stays on screen, on the site and in the overlay, when it\'s ready. Quick actions are now: Go available, Trade, Refinery.' },
    site:['quick', 'refinery'], overlay:['quick', 'refinery'] },
  { id:'2026-12-11-create-hub', at:'2026-12-11',
    fr:{ t:'Tout créer au même endroit', s:'Le bouton Créer ouvre maintenant une page avec toutes les créations en tuiles : job, event, équipage, objet à vendre, blueprint, objet recherché, commande… et ta radio, elle aussi en étapes.' },
    en:{ t:'Create everything in one place', s:'The Create button now opens a page with everything as tiles: job, event, crew, item for sale, blueprint, wanted item, order… and your radio, now step by step too.' },
    site:['create'], overlay:[] },
  { id:'2026-12-11-trade-hop', at:'2026-12-11',
    fr:{ t:'Commerce : va charger ailleurs', s:'Rien d\'intéressant à acheter là où tu es ? L\'achat-revente te propose aussi d\'aller charger dans un lieu proche, puis de vendre ailleurs : départ → achat → vente, avec le temps total et le gain par heure.' },
    en:{ t:'Trade: go load up elsewhere', s:'Nothing worth buying where you are? Trading now also suggests loading up at a nearby place, then selling elsewhere: start → buy → sell, with the total time and earnings per hour.' },
    site:['trade'], overlay:['sell'] },
  { id:'2026-12-11-create-steps', at:'2026-12-11',
    fr:{ t:'Publier, étape par étape', s:'Jobs, events, annonces, blueprints, objets recherchés et commandes se créent maintenant une question à la fois, avec l\'aperçu de ton annonce en direct à côté.' },
    en:{ t:'Posting, step by step', s:'Jobs, events, listings, blueprints, wanted items and orders are now created one question at a time, with a live preview of your listing next to it.' },
    site:['create'], overlay:[] },
  { id:'2026-12-11-trade', at:'2026-12-11',
    fr:{ t:'Commerce : achat-revente et où vendre', s:'Nouvelle page Commerce, une question par écran : choisis ton vaisseau et ta position, on te sort les 3 routes d\'achat-revente les plus rentables, calculées sur ce que tu peux vraiment charger et vendre. « Où vendre ma cargaison ? » est passé au même format.' },
    en:{ t:'Trade: trading and where to sell', s:'New Trade page, one question per screen: pick your ship and location, and get the 3 most profitable trading routes, based on what you can really load and sell. "Where to sell my cargo?" now works the same way.' },
    site:['trade'], overlay:['quick', 'sell'] },
  { id:'2026-12-10-player-radios', at:'2026-12-10',
    fr:{ t:'Crée ta propre radio', s:'La radio est maintenant 100 % joueurs. Crée ta station (pochette, nom, jusqu\'à 10 morceaux, tes créations ou Suno), un admin l\'écoute, puis elle passe à l\'antenne pour tout le monde, sur le site et dans l\'overlay.' },
    en:{ t:'Create your own radio', s:'The radio is now 100% players. Create your station (cover, name, up to 10 tracks, your own music or Suno), an admin listens to it, then it goes on air for everyone, on the site and in the overlay.' },
    site:['myradio'], overlay:['myradio'] },
  { id:'2026-12-08-chess', at:'2026-12-08', desktop:true,
    fr:{ t:'Échecs Drake Interplanetary', s:'Dans « Hors service » : un échiquier en 3D aux couleurs de Drake, avec une vue de dessus. Défie un joueur et jouez chacun à votre rythme : la partie reste ouverte des heures ou des jours, ton adversaire est prévenu à chaque coup.' },
    en:{ t:'Drake Interplanetary chess', s:'In "Off duty": a 3D chessboard in Drake colours, with a top view. Challenge a player and you each play at your own pace: the game stays open for hours or days, and your opponent is notified on every move.' },
    site:['chess'], overlay:['chess'] },
  { id:'2026-12-08-ms-store', at:'2026-12-08', desktop:true,
    fr:{ t:'L\'overlay est sur le Microsoft Store', s:'Couriers United Overlay s\'installe maintenant depuis le Microsoft Store : app vérifiée par Microsoft, plus d\'avertissement Windows, et mises à jour automatiques. Lien direct dans la page Overlay du menu.' },
    en:{ t:'The overlay is on Microsoft Store', s:'Couriers United Overlay now installs from Microsoft Store: an app checked by Microsoft, no more Windows warning, and automatic updates. Direct link on the Overlay page in the menu.' },
    site:['overlay'], overlay:[] },
  { id:'2026-12-07-arcade-fx', gone:true, at:'2026-12-07', desktop:true,
    fr:{ t:'Soute et Pyro passent au niveau d\'Assaut au sol', s:'Nouveaux décors (géante gazeuse, naine rouge de Pyro, nébuleuses), éclairage, explosions et faisceau tracteur refaits. Et un vrai son pour les 3 jeux : canon, flak, réacteurs, faisceau qui monte en chauffe, placés à gauche ou à droite selon l\'action.' },
    en:{ t:'Cargo Hold and Pyro get the Ground Assault treatment', s:'New scenery (gas giant, Pyro\'s red dwarf, nebulae), rebuilt lighting, explosions and tractor beam. And real sound for all 3 games: cannon, flak, engines, a beam that whines as it heats up, panned left or right with the action.' },
    site:['arcade'], overlay:['arcade'] },
  { id:'2026-12-07-assaut', gone:true, at:'2026-12-07', desktop:true,
    fr:{ t:'Assaut au sol, jusqu\'à 4 dans le même char', s:'Nouveau jeu dans l\'arcade : un char contre les Nine Tails, seul ou en équipage. Pilote, anti-aérien, tourelle lourde, AA arrière : invite tes amis, ils montent à bord même en pleine partie, et jouer ensemble rapporte gros. La radio tourne en fond.' },
    en:{ t:'Ground Assault, up to 4 in the same tank', s:'New arcade game: one tank against the Nine Tails, solo or as a crew. Driver, anti-air, heavy turret, rear AA: invite your friends, they climb aboard even mid-run, and playing together pays big. The radio plays in the background.' },
    site:['arcade'], overlay:['arcade'] },
  { id:'2026-12-07-arcade-overlay', gone:true, at:'2026-12-07', desktop:true,
    fr:{ t:'L\'arcade arrive en jeu', s:'Soute et Embuscade dans Pyro se jouent maintenant dans le terminal, sans quitter Star Citizen (duels compris). Nouveau classement de tous les temps à côté de celui de la semaine, et 2 nouveaux titres sur la radio.' },
    en:{ t:'The arcade comes in game', s:'Cargo Hold and Pyro Ambush now play right in the terminal, without leaving Star Citizen (duels included). New all-time leaderboard next to the weekly one, and 2 new tracks on the radio.' },
    site:['arcade'], overlay:['arcade'] },
  { id:'2026-12-06-arcade', gone:true, at:'2026-12-06', desktop:true,
    fr:{ t:'Arcade de bord', s:'2 mini-jeux pour les trajets quantum : Soute (en solo ou en duel contre un autre joueur) et Embuscade dans Pyro. Classement de la semaine. Rangée dans « Hors service », sur ordinateur.' },
    en:{ t:'Onboard arcade', s:'2 mini-games for quantum travel: Cargo Hold (solo or head-to-head against another player) and Pyro Ambush. Weekly leaderboard. Tucked in "Off duty", on desktop.' },
    site:['arcade'], overlay:[] },
  { id:'2026-12-04-where-to-sell', at:'2026-12-04',
    fr:{ t:'Où vendre ?', s:'Indique ta ressource, où tu es et tes caisses : 3 routes de vente sortent, la plus proche, la plus rentable et celle qui reprend le plus.' },
    en:{ t:'Where to sell?', s:'Enter your commodity, location and crates: you get 3 selling routes, the closest, the most profitable and the one that takes the most.' },
    site:['quick', 'trade'], overlay:['quick', 'sell'] }
];
/* nouveautés pas encore vues par ce joueur (la plus récente d'abord). seen = id de la dernière vue (profil ou appareil) */
window.CU_NEWS_PENDING = function(seen){
  var list = window.CU_NEWS || [], out = [], limit = Date.now() - 30 * 864e5;
  for(var i = 0; i < list.length; i++){
    if(list[i].id === seen) break;
    if(list[i].gone) continue;   // annonçait une fonction retirée depuis
    if(new Date(list[i].at + 'T00:00:00Z').getTime() >= limit) out.push(list[i]);
  }
  return out;
};
