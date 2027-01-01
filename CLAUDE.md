# Couriers United — consignes de travail

Site compagnon de Star Citizen : https://www.couriers-united.space
Propriétaire : Victor (Mayco). Hébergement Vercel (plan Hobby), base Supabase (plan gratuit).

## Communication
- Répondre en **français**.
- Tout SQL est **collé dans la conversation** (bloc de code), en plus du fichier `sql/AAAA-MM-JJ-nom.sql`.
- Avant d'écrire une fonction SQL, partir de sa **définition actuelle en base** (lecture seule), pas des anciens fichiers `sql/` : elles ont pu évoluer.
- Toujours **tester**, et dire clairement ce qui n'a pas pu être vérifié.

## Git et mise en prod
- Pousser **uniquement sur `preview`**. Victor fusionne lui-même vers `main`.
- Finir chaque livraison par la procédure de mise en prod :
  1. https://github.com/MaycoVLK/salvagers-united/compare/main...preview
  2. « Create pull request » deux fois, puis « Merge pull request » et « Confirm merge »
  3. Le SQL éventuel, à lancer dans l'éditeur SQL de Supabase
  4. Ctrl+Maj+R, puis fermer et rouvrir l'overlay

## Design
- Se comporter en vrai expert UX/UI (hiérarchie claire, lisible, UX moderne) en gardant la direction artistique du site (Quantum, et Terminal au choix).
- **Un seul jeu de briques** partagé par le site et l'overlay (`cu-ds.css`, `cu-ui.css`, `CUKit`), habillé par deux directions artistiques : **Quantum** (design system 2, par défaut : `cu-q.css` + `cu-q.js`, `html[data-da="quantum"]`) et **Terminal** (historique). Voir `DESIGN-SYSTEM.md`. Un écran doit marcher dans les deux. Réutiliser les composants, supprimer le code devenu obsolète.
- **Styles au choix du joueur** : Terminal, Néon, Matériel de bord, Rétro (`cu-look.js`, `cu-looks.css`, voir `DESIGN-SYSTEM.md`). Un style ne change jamais la construction des pages. Rétro a une palette `couleur` (« Écrans couleur ») : ne pas y supposer une seule encre. Un style a **toutes** ses animations à lui, y compris grand / compact dans l'overlay (jetons `--an-*`, `CULook.turn`, `CULook.morph`). Un nouvel écran se vérifie dans les quatre, sans couleur en dur (`--ks`, `--kd`, `--kw`, `--kon`, `--kink`).
- Textes toujours en **FR et EN**.

- **Nuage de points = signature de CU** (`cu-points.js`, `CUPts`, voir `DESIGN-SYSTEM.md`) : toute animation d'action, d'équipage, de logo ou de visite passe par là, dans les quatre styles. Pas de mascotte mignonne, pas d'yeux dans la visière, pas de silhouettes humaines. Les vidéos gardent ce style aussi.
- **Briques en points** (`cu-pts-kit.js`, `window.CUDots`, `<cu-pt k="crate">` ou `<cu-pt><svg…></cu-pt>`) : icône de choix, page vide, radar de recherche, compagnon d'un parcours (`pts:{ étape:'objet' }` dans `CUFunnel.create`). **Carte des étoiles** (`cu-star-map.js`, `window.CUStars`) : route de Trade, choix d'un lieu, accueil, film de l'overlay. **Positions des systèmes** : une seule table, `MAP` dans `cu-star-map.js` (astres, Lagrange, portails, stations, relevés sur les cartes données par Victor le 30/12/2026), ordre Nyx, Pyro, Stanton ; toute carte la lit (`CUStars.planets`, `.spot`, `.tube`), jamais une position écrite ailleurs. Une page vide ou un nouveau parcours réutilise ces briques, jamais un nouveau dessin. Dans Matériel de bord, une scène en points est toujours sur un écran sombre, jamais sur la tôle claire.
- **Carte d'un joueur au survol** (`cu-peek.js`, souris seulement) : bannière, cadre animé et comment il se gagne, partout où un pseudo mène à un shop. Un nouvel écran avec des pseudos : mettre `data-peek="<id>"` sur le lien, rien d'autre.
- **Cadre gagné et rareté** (`cu-frames.js`, `window.CUFrameInfo` ; toujours chercher un nom global dans tout le dépôt avant de le prendre, `sql/2026-12-29-cadres.sql`) : `frame_base()` ne renvoie que des nombres et mes propres compteurs ; les règles restent dans `SHOP_FRAMES` (`count()` et `mine()` suivent `unlockRuleMet`, sans le passe-droit admin : une nouvelle sorte de règle s'ajoute aux deux endroits). Le moment « Le porter » s'ouvre une fois par cadre, sur le site seulement, quand rien d'autre n'est ouvert. 
- **Dashboard** (`cu-pont.js` : le haut, « À voir », l'organisation ; `cu-dash-kit.js`, `window.CUDash` : la carrière, la médaille « Nouveau rang » et l'encart overlay). La carrière = 4 onglets, un voyage entre quatre mondes (rangs à 0, 5, 15, 25), le prochain cadre joué sur la bannière du joueur, les trois succès les plus proches. L'encart overlay ne s'affiche ni dans l'overlay, ni à qui l'a déjà.
- **Parcours de création** : un clic à côté ne ferme jamais un formulaire commencé (croix, « Retour » ou Échap).
- **Page Classement** (`cu-rank.js`, classes `.lr-*`, refaite le 29/12/2026) : un seul tableau (jobbers, coursiers, shops), une seule barre de réglages. Le premier en grand, les deux suivants empilés, tous les bords alignés ; égalité en tête = trois cartes égales. Le cadre animé n'est **jamais recouvert** : le joueur est écrit sous sa bannière. Un cadre sans décor (`THIN`, `cu-frames.js`) laisse voir le logo flouté derrière. L'annuaire « Tous les shops » reprend la même carte.
- **Première connexion** : `cu-start.js` (pseudo, vaisseau de la liste de Commerce, nom du vaisseau, envies, organisation : question posée aux joueurs de moins de 14 jours sans organisation ni invitation ; un chef voit ce que CU fait pour elle), `profiles.start_done_at` (`sql/2026-12-28-premiere-connexion.sql`).

## Chaque nouvelle fonctionnalité (pas les correctifs)
1. Une entrée en tête de `cu-news.js` (popup des nouveautés).
2. Des étapes dans la visite guidée du site (`cu-tour.js`) et dans celle de l'overlay (`TSTEPS`/`TOUR`, `cu-ov.js`).
3. La FAQ (`cu-faq.js`) seulement si le joueur ne peut pas deviner : **6 questions au plus par sujet, deux phrases par réponse** (demande de Victor, 30/12/2026). Une nouveauté complète ou remplace une réponse. `CUFaq.open('overlay')` ouvre un sujet.
4. Dans les animations de nouveauté et les visites guidées, chaque clic est montré avec `CUKit.tap`.

## Mise en ligne et poids
- **`build.js`** (lancé par Vercel : `buildCommand`, sortie `dist/`) copie le site et compacte les scripts et les styles. Le dépôt reste lisible ; ne jamais modifier `dist/`. Un nouveau fichier à la racine est copié d'office ; ce qui ne doit pas être en ligne va dans `.vercelignore`.
- **Les écrans du Dashboard et du Market sont dessinés par `cu-sp.js` et `cu-pont.js` seulement** (nettoyage du 31/12/2026). `#view-client-dash` n'est plus qu'un repère invisible : l'onglet affiché, les pastilles, et les cartes de commande en cours. `loadMarketplaceFeed`, `loadBlueprintsFeed` et `loadResourceRequestsFeed` ne font que charger les listes. Ne jamais y remettre d'écran caché.
- Quand un écran est remplacé, retirer l'ancien dans la même livraison : HTML, dessin, requêtes, textes FR/EN et styles.
- Au démarrage : une donnée = une seule requête. Avant d'en ajouter une, chercher qui la charge déjà (`CUFrameInfo`, `CUAch.load`, `CUKit.jobStats`, `CUDash`).
- **Démarrage en un seul appel** (`cu-boot.js`, posé sous supabase-js dans `cu-app.js` et `cu-ov.js` ; `cu_boot()`, `sql/2026-12-31-demarrage.sql`) : une nouvelle lecture au démarrage s'ajoute dans `cu_boot()` **et** dans `KEYS`, jamais en requête de plus. Changer les colonnes, le tri ou la limite d'une de ces lectures = changer les deux. Raison : chaque appel, et sa demande d'autorisation (OPTIONS), est une ligne de log, et Supabase gratuit n'en offre que 1 Go par mois. Un visiteur sans compte n'appelle jamais une table réservée aux connectés.
- Règles d'accès SQL : écrire `(select auth.uid())`, jamais `auth.uid()` seul.

## Cache
- Chaque fichier modifié voit son `?v=N` incrémenté dans `index.html` et `overlay.html` (et dans `cu-look.js` pour `cu-holo.js` et `cu-neon.js`, dans `cu-neon.js` pour `cu-city.js`). **Obligatoire** : avec `?v=`, un fichier est gardé un an par le navigateur (`vercel.json`).
- **Livrer sans prévenir les joueurs** (seulement si Victor le demande) : dans `index.html`, garder le numéro et ajouter une lettre (`cu-funnel.js?v=6b`, puis `6c`) : la carte « Nouvelle version » ne compare que les chiffres. Un nouveau fichier prend deux tirets (`cu-pts-kit.js`). Ne pas toucher `overlay.html` (toute modification y annonce une mise à jour) ni `cu-news.js`. Le numéro suivant reprend à la livraison normale.
- Les échecs (seul jeu gardé, les autres retirés le 30/12/2026) sont chargés par `cu-arcade.js` avec sa propre version `V`. La clé de page reste `arcade`.

## Sécurité
- Les URL de webhook Discord et le token du bot vivent **uniquement en base**, jamais dans le code ni dans le dépôt. Ne jamais manipuler le token du bot.
- Ne jamais remettre de clé UEX dans le code client.
- **Tout texte venu d'un joueur passe par `escHtml` / `esc` avant `innerHTML`** (message, nom, lieu, URL d'image, et aussi les champs JSON libres comme `orders.items[].qty`). Un lien de joueur : `https://` seulement.
- supabase-js est hébergé sur le site (`vendor/supabase-<version>.js`), jamais chargé depuis un CDN. En-têtes de sécurité dans `vercel.json`.
- `sql/2026-12-26-securite.sql` : gardes sur `profiles` (rôle, coursier) et `jobs` ; `sql/2026-12-26-audit-lecture-seule.sql` : état des droits de la base.
- Navigateur de Victor : naviguer et lire seulement, dans des onglets séparés refermés ensuite. Ne jamais saisir d'identifiants, ne jamais publier à sa place.

## Routines
- Audit quotidien de Supabase : erreurs, requêtes lentes, boucles, trafic.
  - Partir de la page **Usage** de l'organisation et de l'**éditeur SQL** (`pg_stat_statements`, tailles des tables et du stockage) : ils ne consomment rien.
  - **Éviter le Logs Explorer** : chaque requête y relit les logs et consomme le quota « Log Query » (100 Go/mois en gratuit, dépassé le 7/12/2026 à cause d'audits trop larges). Si un log précis est indispensable : une seule source, une fenêtre d'une heure, un `LIMIT`.

## Images
- Toute image envoyée par un joueur passe par `CUImg.shrink` / `CUImg.fromCanvas` (`cu-img.js`) : WebP, 1280-1600 px max. Les GIF animés (logos) sont limités à 1 Mo.
- Les photos déjà en ligne trop lourdes se recompressent depuis la console admin (tâche « Photos trop lourdes »).

## Radios des joueurs
- Fichiers audio et pochettes sur **Cloudflare R2**, jamais sur Supabase (egress). Supabase ne garde que la fiche (`player_radios`).
- `/api/radio` délivre des liens d'envoi signés (8 Mo par morceau, 10 morceaux, 1 radio par joueur) ; clés R2 uniquement dans les variables Vercel (`R2_*`).
- Toute radio est validée par un admin (console de gestion) ; toute modification repasse en validation.
- Vercel Hobby : **12 fonctions `/api` maximum**, on en a 12 depuis le relief de la Map (récap hebdo Discord retiré le 24/12/2026). Au-delà, regrouper dans une fonction existante.

## Overlay Windows (`overlay-win/`)
- App Go + WebView2. Version publiée sur le Store : 0.5.13 (confirmé par Victor le 30/12/2026) ; **0.5.14 à publier seulement si son essai en cockpit est bon** (priorité pendant un guidage : `boost_windows.go`, le ruban gelait en vue cockpit quand le jeu saturait le PC ; air et température autour du joueur, position après /showlocation, cap 20 fois par seconde et chemin parcouru pendant un guidage). Pas de droits administrateur (exigence du Microsoft Store).
- Publiée sur le Microsoft Store : ID `9P38WKDVHFBH`, fiche https://apps.microsoft.com/detail/9P38WKDVHFBH
- Paquet MSIX : `overlay-win/msix/pack.ps1` (ou `Fabriquer-le-paquet.bat`), à lancer sur le PC de Victor.
- Le `.exe` de secours est dans `download/`.
- **La page de l'overlay** (`overlay.html`, `cu-ov.js`, `cu-ov.css`, `cu-live.js`) : une fenêtre avec LE SITE dedans (iframe `/?overlay=1`), jamais une copie de ses écrans. L'overlay n'ajoute que la barre d'état en direct, le SOS, les réglages, la pastille et les alertes. Une nouveauté du site y est donc d'office ; la vérifier aussi en « grand » et en « compact » (540-640 px, mise en page téléphone agrandie de 12 %). Radio, SOS et lien avec le jeu vivent dans la page de l'overlay (ils continuent quand le site est déchargé).
- Télémétrie officielle du jeu (`telemetry.go`, `cu-gamelink.js`, `cu-live.js`) : lecture seule. **Ne jamais envoyer, enregistrer ni pré-remplir** ce qui vient du jeu (lieu, état du joueur, vaisseau) : affichage local seulement : conditions développeur de CIG. Le joueur choisit lui-même ce qu'il partage.

- **Arrivée quelque part** (`cu-arrive.js`, 0.5.10+) : carte de 12 s en nuage de points (`CUPts.shape.arrive`) avec l'air, la température, le hangar, l'autoload. La liste entière des lieux (`/api/uex?q=sites`) est cherchée sur le PC : **ne jamais envoyer le lieu du joueur**. Air et températures des astres : table `ASTRES` du fichier, à revoir quand CIG change un astre. UEX ne distingue pas « non » de « non renseigné » : on n'affiche que les « oui ». Inactif tant que l'appli n'annonce pas `tele.env`.

- **Map des lieux** (page à part du menu depuis le 30/12/2026, `CU.go('map')`, plus d'onglet dans Organisation ; réservée aux joueurs connectés) : `cu-map.js` (écran, parcours « Noter un lieu », fiche dans le tiroir partagé `CUSp.sheet`), `cu-worlds.js` (astres, conversion /showlocation → latitude / longitude, heure locale, types de lieux), `cu-guide.js` (boussole dans l'overlay), `sql/2026-12-29-lieux-organisation.sql` (tables fermées, fonctions `org_place*`).
  - **Les astres tournent** (700 m/s à l'équateur de Nyx I) : une position ne vaut rien sans l'heure exacte. L'appli 0.5.11 note l'heure de la copie ; collée sur le site, la position est à 2 km près (`a.approx`). Après un patch de CIG, relancer `node outils/test-worlds.js` et vérifier un lieu connu.
  - **Coordonnées de la starmap du jeu** (31/12/2026) : `CUWorlds.coord(texte, astre affiché)` lit « -13.895°, 69.126° », `CUWorlds.label(p)` les écrit. Même zéro et mêmes signes que nos `la` / `lo`, sans conversion ni heure (vérifié : épave du Javelin de Daymar, à 1,3 m). Un lieu copié porte le nom de l'astre devant.
  - **Types de lieux** : `KINDS` (`cu-worlds.js`) **et** la contrainte `org_places_kind_check` en base. Un point quantum (`qt`) saute conditions, accès et ressources.
  - Le presse-papiers n'est écouté que si la page le demande (guidage, ou étape « Où es-tu ? ») et seule la ligne du jeu est lue. La position du joueur ne quitte pas le PC ; seul un lieu qu'il enregistre lui-même part en base.
  - Boussole = **le ruban** (choisi par Victor le 29/12/2026) : `/showlocation` demandé **à chaque départ** (aucune position gardée d'un trajet à l'autre), jamais pendant le trajet, sauf après un saut quantique. Arrivé (dans le contour dessiné, ou à moins de 400 m) : « Vous êtes arrivé » et la photo du lieu, puis le guidage s'arrête **et ne revient jamais tout seul**.
  - Précision : `overlay-win/odometer.go` additionne le chemin à chaque trame du jeu (cap, vitesse, dérive en virage, accélération 75 m/s²) ; la page ne fait que des différences, recalées à l'instant exact de la commande. Horloge : `cu_now()`, cinq mesures, la plus rapide gagne (`CUWorlds.sync`).
  - Fluidité du ruban : le cap reçu peut se répéter, arriver par paquets ou manquer (vue cockpit). `sample()` / `live()` le rejouent avec un court retard réglé sur son rythme réel ; ne jamais suivre la dernière valeur reçue. Réglages de l'overlay, admins seulement : « Mesures du GPS » affiche les chiffres sous le ruban.
  - Véhicules au sol : le jeu n'envoie **aucune** donnée de véhicule (vitesse, cap), bug côté CIG, ticket https://github.com/cig-oss/starcitizen-sdk/issues/21. Rien à corriger dans l'appli ; la boussole le dit et se recale à chaque /showlocation ; entre deux, `guess()` prolonge la route à la même allure (affichée « ≈ », 2 min au plus, ne valide jamais un lieu).
  - **Partagé ou perso** (`sql/2026-12-30-lieux-perso.sql`) : `vis = 'org'` avec `org_id`, ou `vis = 'me'` sans `org_id` (contrainte en base). Un lieu perso suit le joueur et personne d'autre ne le voit, même pas le chef ; sans organisation, tout est perso et la question n'est pas posée. Seul l'auteur change qui le voit.
  - **« Lieux enregistrés »** (demande de Victor, 30/12/2026) : un bouton en haut à droite, la liste dessous. Le camp le plus voté toujours en tête, le logo de l'organisation à côté de ses lieux, **pas de logo** pour un lieu perso ; plus de lieux prédéfinis en bas de l'écran. La planète se recentre à côté (`TR.cote`). Titre de la planète dans la couleur principale du style.
  - **Survol** : le globe s'arrête tant que la souris est sur la Map, un repère survolé change de couleur sans bouger (seul le lieu choisi se dresse), une étiquette garde son côté.
  - **La liste** (demande de Victor, 31/12/2026) : seulement les lieux de la **planète affichée** (compteur et filtres compris), rangés par type repliable (`types()`, état gardé dans `cu-map-types`). Exceptions voulues : l'itinéraire et la comparaison des camps, qui couvrent toutes les planètes. Crayon (ligne, et étiquette du globe au survol) = modifier sans plonger, et retour à la planète (`S.du`).
  - Site → overlay : canal temps réel `cu-overlay-<joueur>`, événements `go` (identifiant du lieu) et `go-ok`.
  - **Un lieu = son dessin + ses caractéristiques** (demande de Victor, 29/12/2026) : un seul parcours « Noter un lieu », ouvert à tous les membres. Étape 1 « Plan » (`cu-zone.js`, dessinée dans l'entonnoir de `cu-map.js`), puis type, conditions, accès, ressources, camp, photos du sol, nom. `org_zones.place_id` rattache le dessin au lieu ; tout s'enregistre par `org_spot_save(p_place, p_zone, p_id)` (`sql/2026-12-29-lieux-fusion.sql`), les droits sont ceux du lieu, supprimer le lieu supprime dessin et parcelles. Ne plus jamais créer de zone à part.
  - **Le plan** : une vue du dessus (`cu-trace.js` trouve la terre et les lacs dans le navigateur, un clic corrige, « Corriger à la main » montre les points, « Pas de côte ? Prends un carré » pour un continent), ou sans image **un simple carré** autour de `/showlocation`. La commande (attrapée par l'overlay, ou collée sur le site : 2 km près, `approx`) donne la position du lieu ; montrée sur l'image, elle la pose sur l'astre. Un 2e repère précis calcule largeur et nord. `lakes / img / cal` : `cal` = centre, largeur, cap du haut de l'image et repère ; contour de 80 points et 10 km au plus. Un champ non envoyé ne change pas.
  - **Parcelles** : une par joueur et par lieu (carré de 100, 200 ou 300 m, découpable), sur le plan ouvert depuis la fiche. Contours en mètres autour du centre ; la base revérifie tout. La photo entière reste visible autour (`.zn-im.is-bg`) ; zoom molette / deux doigts / boutons (`V.u` = le joueur a zoomé, `fit(…, true)` ne le défait pas).
  - **Le relief** (prototype validé par Victor le 30/12/2026 : « je veux exactement ça sur CU ») : `cu-terre.js` (moteur WebGL 2 : planète, plongeon, île, détourage, survol), `api/relief.js` + `api/_relief.js` (calcul d'un coin de sol, gardé un an par le CDN), `relief/<astre>.webp` (planète vue de loin). 26 astres : Nyx I, et tout Pyro et Stanton sauf ArcCorp, Crusader et Pyro V (`VOL` dans `cu-map.js`, simples repères). Mêmes formules partout, réglages propres à chaque astre dans l'en-tête du paquet ; un astre sans eau (`sec`) est toujours un continent.
    - **Le paysage autour** (demande de Victor, 30/12/2026) : `&l=1` ajoute un second carré plus léger (384 points, 30 km au moins) autour du centre net ; `lit()` raccorde les deux (hauteur, pente, creux). Clic au loin : sur un continent, le point est pris tel quel ; sur une île voisine, on y plonge ; « Noter ce lieu » s'y recentre d'abord. L'overlay garde le centre seul. Coût d'un nouvel endroit : 0,45 s de calcul, 0,7 Mo (limite Vercel gratuite : environ 14 000 par mois).
    - **Changer de planète** (prototype validé le 30/12/2026) : `cu-ciel.js` (`CUCiel`), la vue « Où vas-tu ? » par-dessus le globe : nom de la planète, molette ou pincement arrière pour l'ouvrir ; **pas de flèches** gauche / droite (demande de Victor, 30/12/2026). La Map prend toute la largeur de l'écran (`#cuMapPage`), les pixels dessinés sont plafonnés (3,6 M, 1,6 M dans l'overlay) ; overlay replié : plus rien n'est dessiné. Vignettes : `relief/atlas.webp`, ordre `ATLAS`. Delamar n'est plus un astre (retiré).
    - Les données tirées du jeu sont dans **deux fichiers privés du bucket R2**, `nyxi-<40 caractères>.bin` (67 Mo) et `stanton-pyro-<40 caractères>.bin` (129 Mo), à la racine ou dans `relief/`. **Jamais dans ce dépôt (public), ni son nom, ni l'outil d'extraction.** On ne publie que notre dessin : pas de texture, pas de fichier du jeu, mention « non officiel ».
    - `/api/relief` ne reçoit qu'un lieu de la Map ou un point collé par le joueur pour le voir, arrondi à 350 m, et n'enregistre rien. **Jamais appelé pendant un guidage.** **Un clic sur la planète plonge** (`creuse()`, `CUTerre.pique`), le point cliqué devient la destination. Un point libre part vers l'overlay par le canal **privé** `cu-go-<joueur>` (`sql/2026-12-30-guidage-prive.sql`), jamais par `cu-overlay-<joueur>`, que d'autres pourraient écouter.
    - C'est la **12e et dernière** fonction `/api` du plan Hobby : la prochaine devra se loger dans une fonction existante.
    - Un nouveau lieu prend son contour (76 points) et ses lacs dans le relief (`contour()`), un ancien se recale par « Modifier › Plan › Suivre la côte ». Après un patch de CIG qui touche un astre : refaire l'extraction.
  - **Outils de la Map** (`cu-map-outils.js`, 31/12/2026) : règle (deux clics, distance, cap, dénivelé sur une île), itinéraire (12 lieux au plus, gardé sur l'appareil, l'overlay reçoit les identifiants par l'événement `go`, champ `ids`), pluie d'arrivée. Une seule toile `.tr-cal`, redessinée seulement avec le relief.
  - **Points de saut** : `CUWorlds.oms(astre)` (OM-1 nord, OM-2 sud, OM-3 90°, OM-4 -90°, OM-5 0°, OM-6 180°, altitude 45 % du rayon à 3 % près) et `CUWorlds.hop(p, lieux)` (OM, ou point quantum / station déjà notés). Le joueur saute lui-même. Après chaque étape d'un itinéraire, le ruban attend un nouveau `/showlocation`.
  - **D'abord le saut** (demande de Victor, 01/01/2027) : à la première position, si un point de saut fait gagner beaucoup (plus de 30 %, à plus de 80 km), le GPS affiche seulement « Saute à … » ; le `/showlocation` suivant affiche la route, saut fait ou non. Les points notés par les joueurs (`qt`, `station`) passent avant les OM s'ils sont plus près : un point cliqué sur le site arrive sans eux, `start()` va donc chercher la liste. `CUWorlds.via` = le repère par lequel passer quand la planète cache le point.
  - **Les biomes** (`cu-biomes.js`, prototype validé le 01/01/2027) : interrupteur sous le nom de la planète, légende, `T.biomes` / `T.seul` / `T.sous` dans `cu-terre.js`, cartes `relief/b-<astre>.png` (1024 × 512, gris = numéro de zone × 16 + 8, chargées à la demande). Calculées hors dépôt à partir du climat du jeu ; **l'outil et les données du jeu n'entrent jamais ici**. Une zone ajoutée ou un ordre changé = refaire l'image **et** la table `A`, et monter `?v=` dans `src()`. Nyx I : température au sol = température de la carte du jeu **moins 3,15 °C par km d'altitude**, pluie et altitude (neige sous 0 °C, forêt de 0 à 19,5 °C et 650 à 1 625 mm, plateaux au-dessus de 2 400 m, désert sous 600 mm) ; contrôlé le 01/01/2027 à 94,5 % contre la carte de VerseGuide, qui sert de contrôle et n'est jamais recopiée. « Noter un lieu » coche le biome tout seul, le joueur corrige.
  - **Biome** (`details.biome`) et **ressources nommées** (`details.what`, 8 au plus) : questions dans `Q` de `cu-map.js`, aucune colonne en base.
  - **Jamais de tracé ni de relief tiré de la télémétrie** : licence du SDK de CIG, § 5 (elle reste sur le PC du joueur, pas de mise en commun). Jamais de `/showlocation` automatique : § 4 interdit macros et automatisation.

## Data packages (`cu-pack.js`, `sql/2026-12-31-data-packages.sql`)
- Une annonce normale avec `marketplace_listings.pack` (fiche publique calculée par la base, un joueur ne peut pas l'écrire). **Jamais de position, de nom de lieu, de note ni de photo dedans** : tout est figé dans `data_packs`, table fermée.
- Une seule sortie : `pack_deliver()`, appelée par le **vendeur** sur une demande acceptée. Ne jamais livrer sur la foi d'un statut : l'acheteur peut écrire sa propre demande. `complete_marketplace_inquiry` refuse un pack. L'annonce reste en vente.
- Chez l'acheteur : lieux `vis = 'me'` avec `src`, `src_place`, `src_by`. Un lieu acheté ne se revend pas et **ne compte pas pour la carrière explorateur** (toute nouvelle fonction qui compte `org_places` par auteur ajoute `src_place is null`). Il peut le modifier et le partager avec son organisation.
- `org_places.packed` (`pk` côté client) : les photos d'un lieu mis en vente ne sont jamais effacées du stockage, les acheteurs les utilisent.
- Arrivée : notification `data_pack`, scène en points, puis `CUMap.arrivee(ids)`. Jamais par-dessus un formulaire commencé ; dans l'overlay, seulement quand la Map est ouverte.

## Carrières, succès, cadres
- Quatre carrières (vendeur, coursier, jobber, explorateur), rangs à 5, 15 et 25. Icônes : `cu-career.js` **et** `cu-custom.js` (mêmes formes) ; médailles : `cu-medal.js`.
- **Explorateur** (`sql/2026-12-29-explorateur.sql`) : rang = lieux notés sur la Map, un par coin d'environ 2 km (`explorer_stats`, `CUKit.explorer`) ; 14 succès (`e_*`) attribués par la base (`explorer_eval`, déclencheurs). Public : le nombre et les succès, **jamais un nom de lieu ni une position**.
- **Cadres jobber et explorateur, et sept cadres vendeur / coursier** (`fifteen`, `hearts`, `ammo`, `coins`, `shield`, `trail`, `crates`, refaits le 29/12/2026) = scènes peintes de `cu-scenes.js` (décor peint une fois, puis ce qui bouge), chargé à la demande par `cu-achv.js` avec sa propre version `SCENES_V` (à incrémenter). Un nouveau cadre doit être une vraie scène complète, dans la famille de « Caverne luminescente » et « Vue sur la ville » : jamais un motif seul sur fond vide.

## Candidature coursier
- Une seule porte : `courier_apply()` (message de 40 caractères au moins et charte), par `CUCourier.apply()`. Le garde `cu_profiles_guard` refuse tout autre chemin (`sql/2026-12-30-candidature-coursier.sql`).

## Secourisme
- Un SOS est un job `category = 'rescue'` (`cu-rescue.js` partagé site + overlay, `sql/2026-12-21-secourisme.sql`) : 1 secouriste, 1 SOS à la fois, fermé après 15 min sans réponse.

## Organisations
- Une organisation par joueur, rôles chef / officier / membre (`cu-org.js`, `sql/2026-12-23-organisations.sql`). Tables fermées : tout passe par les fonctions `org_*` et `admin_org*`.
- Un job réservé = `jobs.org_id` rempli. La règle de lecture est `cu_job_visible` : **toute nouvelle fonction SQL qui lit `jobs` en contournant la RLS doit l'appliquer** (déjà fait : `job_roster`, `public_activity`, `leaderboard_people`, `job_discord_*`). Un job réservé ne part jamais sur le Discord de CU et ne compte pas dans le classement public.
- Le bot annonce sur le serveur de l'organisation, dans le salon qu'elle a choisi. Il faut « Public Bot » activé dans le portail développeur Discord.
- Lien d'invitation : `/o/<nom>-<code>` (réécriture dans `vercel.json`).
- `sql/2026-12-23-organisations-2.sql` (à lancer après le premier, ne plus relancer le premier) : description (`orgs.about`), thème (`orgs.theme`), annuaire complet.
- `sql/2026-12-23-organisations-3.sql` : couleur (`orgs.color`, `cu_private.org_color`), jobs publics chez les organisations (`org_discord.public`, file `org_discord_retry` vidée chaque minute par `org_discord_run`), et le bot à la place du webhook sur le serveur de CU (`discord_hooks.bot_channel`, tout passe par `hook_call` ; le webhook reste le secours).
- `sql/2026-12-23-organisations-4.sql` : ordre du jour (table fermée `org_briefs`, `org_brief()` pour les membres, `org_brief_set()` pour chef et officiers). Affiché au QG et sur le dashboard (`CUOrg.brief()`), il reste jusqu'à ce qu'on le change. Photo dans `marketplace-photos/<joueur>/orgs/brief-…`, supprimée quand son auteur la remplace.
- `sql/2026-12-24-mention-organisation.sql` : `org_discord.role_id` = rôle mentionné dans les annonces réservées à une organisation (vide = aucune mention). Réglé à la main pour le serveur de CU (rôle CREW ALERT), pas encore d'écran pour les autres.
- Repère visuel unique d'un job de mon organisation (réservé, ou SOS d'un membre) : `CULook.kin(job)`, sur les cartes, la fiche, le dashboard et les alertes (`job:` à passer à `show()`).
- **Thème d'organisation** = 5e style, `ui_look = 'org:'`. Le chef part d'un des quatre styles et donne ses couleurs (1 pour Terminal et Rétro, 3 pour Néon et Matériel de bord). Tout est calculé par `palette()` dans `cu-look.js` : un style modifié ou ajouté doit y mettre à jour sa palette. Seul `org_me()` renvoie le thème (membres seulement). Exception : la page Gestion (`admin_orgs()`, admins), qui montre aussi les jobs réservés (`admin_org_jobs()`), `sql/2026-12-26-gestion-organisations.sql`.
- Aux jobs, on n'ajoute rien d'autre que « public ou mon organisation » (demande de Victor, 23/12/2026).
