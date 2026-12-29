# Couriers United · Design System

Deux directions artistiques partagent les mêmes briques (mêmes classes, mêmes API) :
- **Quantum** (design system 2, par défaut) : `html[data-da="quantum"]`, fichiers `cu-q.css` + `cu-q.js`. Voir la partie « Design system 2 · Quantum » en bas.
- **Terminal** (historique) : sans `data-da="quantum"`. Le joueur choisit dans Menu › Apparence › Style du site.

Direction artistique « Terminal » : interface HUD de vaisseau, sombre, une couleur d'accent lumineuse, coins biseautés, typo HUD + mono.
**Règle d'or : un nouvel écran assemble les briques ci-dessous. Il n'invente pas un style voisin.**
Le site et l'overlay en jeu utilisent les mêmes fichiers.

Vitrine vivante (toutes les briques rendues) : `/ds.html`

## Fichiers et ordre de chargement

| Fichier | Rôle |
|---|---|
| `cu-app.css` | Ancien socle du site (sorti de `index.html`). À vider progressivement vers les briques ci-dessous. |
| `cu-ui.css` | Thème (couleurs, polices, `:root`) + styles d'écrans. |
| `cu-ds.css` | **Design system** : chargé en dernier, c'est la référence des composants communs. |
| `cu-career.js` | Composants JS partagés : `CUCareer` (cartes carrière), `CUKit` (places, équipage, compte à rebours). |
| `cu-dialog.js` | `cuConfirm()` (confirmation) et `cuAlert()` (bandeau d'info). Jamais `confirm()` / `alert()` natifs. |
| `cu-safety.js` | Menu ⋯ Signaler / Bloquer. |
| `cu-radio.js` | `CURadio` : radios des joueurs. Éditeur « Ma radio » (fenêtre `.cu-dlg.cu-rd` : pochette, nom, genre, 10 morceaux, droits), validation admin (`.cu-rv`), stations validées ajoutées au lecteur (`CUMusic.addStations`, dans la même liste que les stations officielles, + carte « Crée ta radio » `.cu-mp-mk` en dernier). Fichiers sur Cloudflare R2 via `/api/radio` (liens signés), fiche en base `player_radios`. Site : démarrage automatique ; overlay : `CURadio.init({ sb, lang, toast, onCreate })`. |
| `cu-rescue.js` · `cu-rescue.css` | `CURescue` : SOS, suivi, pastille et alertes de secours (site + overlay). Chargé avant `cu-jobs.js`. |
| `cu-ov.js` · `cu-ov.css` | L'overlay en jeu : fenêtre (grand / compact) qui contient le site, pastille, alertes, réglages, visite. |
| `cu-live.js` | `CULive` : personnage ou vaisseau en direct (barre `#deck`, pastille `#mini`), affichage local seulement. |
| `cu-gamelink.js` | `CUGameLink` : écran « Lien avec le jeu » de l'overlay (télémétrie). |
| `cu-ovfilm.js` · `cu-ovfilm.css` | `CUOvFilm.mount(el, { lang })` : le film de présentation de l'overlay (page Overlay). |
| `cu-funnel.js` | `CUFunnel` : parcours en étapes (brique « Funnel » ci-dessous). Chargé avant `cu-trade.js`. |
| `cu-trade.js` | `CUTrade` : page et panneau « Commerce » (achat-revente, où vendre). `cu-sell.js` garde les données UEX et la route en cours (`CUSell`). |
| `cu-route.js` | `CURoute` : routes multi-arrêts de l'achat-revente (`/api/uex?q=multi`, calcul dans le navigateur, carte animée, feuille de route). |
| `cu-admin.js` · `cu-admin.css` | `CUAdmin` : page Gestion (`.cu-adm` dans `.spx`). Quatre écrans (À traiter, Membres, Orgas, Chiffres), tous construits en liste `.ad-list` + fiche `.ad-p` ; sous 1000 px la fiche s'ouvre en plein écran, boutons en bas (`.ad-foot`), Retour du navigateur compris (`cu-history.js`). Une nouvelle demande à traiter = une entrée dans `queue()` + sa fiche dans `todoPane()`. |
| `cu-img.js` | `CUImg` : toute image envoyée par un joueur (`shrink(file, {max, q, alpha})`, `fromCanvas(canvas, nom, opts)`) part en WebP léger ; GIF de logo limité à `CUImg.GIF_MAX` (1 Mo). Chargé avant `cu-app.js`. |
| `cu-music.js` | `CUMusic` : radio de bord, un seul lecteur audio par page ; les stations sont celles des joueurs, ajoutées par `cu-radio.js` (`addStations`). |
| `cu-arcade.js` | `CUArcade` : arcade de bord (site), moteur commun des jeux `cu-game-*.js` chargés à la demande. |

## 1. Jetons

**Couleurs** (thème choisi par le joueur : orange, vert, bleu, violet, blanc, jaune) :
`--accent` · `--on-accent` · `--bg` · `--bg2` · `--panel` · `--line` · `--line-2` · `--text` · `--text-2` · `--muted` · `--faint` · `--glow`
**États** : `--ok` (vert : plein, terminé, validé, en ligne) · `--warn` (en attente) · `--danger` (urgent, pirate, refus, suppression).

**Ton d'un composant** : `--tone` (défaut `--accent`). Classes : `.is-full` / `.tone-ok` → vert, `.tone-warn`, `.tone-danger` / `.is-pirate`.
Un composant colore ses éléments actifs avec `var(--tone)` : il suffit de changer la classe d'état.

**Espacements** : `--s1` 4 · `--s2` 8 · `--s3` 12 · `--s4` 16 · `--s5` 20 · `--s6` 24 · `--s8` 32 px.

**Typographie** (jamais sous 11 px) :
- `--f-hud` : titres, étiquettes, boutons (majuscules espacées `--ls-hud`)
- `--f-mono` : chiffres, compteurs, méta, horodatage
- `--f-body` : texte courant
- tailles : `--fs-xs` .72rem · `--fs-sm` .84rem · `--fs-md` .95rem · `--fs-lg` 1.2rem · `--fs-num` 2rem

**Formes** : pas d'arrondi. Coins biseautés `--clip` (16 px) / `--clip-sm` (12 px).
**Mouvement** : `--ease-out`, entrée `cuDkIn`, lignes `cuDkRow`, places `cuSlotIn`. Tout est coupé si « animations réduites ».

## 2. Composants

| Brique | Classe / API | Où |
|---|---|---|
| Tuile biseautée | `.ds-tile` (alias `.cu-dk-t`, `.cu-act`) | dashboard, overlay, activité |
| Titre de section HUD | `.ds-h` (alias `.cu-dk-t h3`…) | partout |
| Voyant « en direct » | `.ds-live` | activité, aperçu, pouls |
| Places d'un vaisseau | `CUKit.seats(pris, places)` → `.cu-slots` | tableau, fiche, dashboard, overlay, formulaire |
| Équipage par vaisseau | `CUKit.manifest(vaisseaux)` → `.cu-man` | dashboard, overlay, aperçu du formulaire |
| Carte vaisseau | `.cu-jship` (grille fixe : en-tête / places / équipage / pied) | fiche d'event |
| Activité de la semaine | emplacement `.cu-act-slot` rempli par `cu-activity.js` → `.cu-act` | accueil visiteur, tableau vide, dashboard |
| Prochain event du joueur | `CUKit.nextEvent(jobs, inscriptions, uid)` (même règle site + overlay) | dashboard, overlay |
| Carte (annonce, blueprint, objet recherché, gestion du shop) | `CUKit.card({ kind, side, media, tags, title, body, by, acts })` → `.ds-card` (en-tête / visuel / corps / pied) | marketplace, blueprints, objets recherchés, Mon entreprise, aperçu du formulaire |
| Joueurs en ligne | `.ol-sec` / `.ol-row` (groupes Crew / Courier / En ligne) | panneau « en ligne » du site |
| Funnel (une question par écran) | `CUFunnel.create(el, { lang, steps:[{ key, label }], render(key, body, f) })` (cu-funnel.js) → `.ds-fn` : barre d'étapes `.ds-fn-rail` (se remplit, rappelle les choix, retour en arrière au clic), question `.ds-fn-k` + `.ds-fn-q` (mot clé en `<span>` accent), recherche `.ds-fn-search`, grands choix `.ds-fn-choice`, cartes photo `.ds-fn-mc` (image allégée `CUFunnel.img(url, largeur)` → `/_vercel/image`, WebP, rien dans la base), liste `.ds-fn-row`, quantité `.ds-fn-qty` + `.ds-fn-chips`, radar d'attente `.ds-fn-scan`, 3 résultats au plus `.ds-fn-rc` (le 1er `.is-best`, gain en vert qui défile `CUFunnel.count`), liens de bas `.ds-fn-more`. Formulaire existant découpé en étapes : `CUFunnel.paginate(form, { lang, groups:[{ el, label, check, sum }], foot })` → `.ds-fn-part` + `.ds-fn-nav` (Retour / Continuer), aperçu en direct conservé à côté ; `rail:{ host, before }` → page pleine (`.ds-fn-page`) : barre d'étapes en tête de page, sans carte ni ancien titre, aperçu à droite (annonce, blueprint, objet recherché, commande ; job / event en page pleine à côté de la barre latérale). Rien sur toute la largeur : chaque étape tient dans 680 px (notes = trait d'accent à gauche, actions secondaires = lien `.ds-fn-link`). Une seule couleur d'accent, vert réservé aux gains, pas d'étiquettes | Commerce, créations d'annonces |
| Page « Créer » | bouton Créer → page `create` (cu-shell.js) : toutes les créations en tuiles `CUFunnel.choices(list, 'is-grid')`, puis le parcours choisi ; chaque parcours de création affiche « Créer · <type> » en tête de barre (`pre:CU.createStep(clé)`) pour revenir aux tuiles ; titre de la barre du haut = titre du parcours (`data-fn-fr` / `data-fn-en` sur la section) | site |
| Commerce | `CUTrade.mount(el, { lang, onEscort, start:'trade' \| 'sell' })` (cu-trade.js, données `/api/uex` : vehicles, places, commodities, trade, plan) : choix de l'activité, puis Achat-revente (vaisseau → position → 3 routes) ou Où vendre ma cargaison ? (ressource → position → SCU → 3 routes) ; peu à acheter sur place → routes en 2 trajets (`/api/uex?q=hop` : départ → achat dans un lieu voisin → vente, `.ds-fn-path.is-3`) ; page `trade` du site (`CUTrade.open(mode)`), panneau de l'accueil de l'overlay ; exemple joué des visites guidées `CUTrade.demo(true)`. Route choisie : `CUSell.setActive(info)` → bandeau `.cu-sell-now` (`CUSell.now()`, cu-sell.js) sur la page, le dashboard et l'overlay réduit | menu (site), actions rapides (site + overlay) |
| Routes multi-arrêts | Offres = nos propres croisements de prix (`/api/uex`, `commodities_prices_all` : stock moyen, état d'inventaire, routes « crowd » de UEX reléguées) ; achats des membres réservés 90 min (`trade_claim_set` / `trade_claims_recent`, sql/2026-12-14-trade-claims.sql), déduits du stock par `CURoute.plan`. Route prise : `CUSell.setActive(info)` garde aussi `info.plan` (`snap`) ; le dashboard la redessine en tête (`CURoute.restore(plan)` → `CURoute.view(el, { plans:[r], single:true })`, `.cu-dk-route`) jusqu’à « Terminer ». `CURoute.load(from)` + `CURoute.loadFar(from)` (`/api/uex?q=far` : systèmes voisins par les portails) → `CURoute.plan(G, { scu, budget }, far)` (3 routes : `max` gain max, `bulk` gros chargement — 1 ressource, 1 achat + 1 vente, revente en station favorisée (×0,85 sinon), `low` petit budget ou `short` la plus courte, la 3e remplacée par `far` « Vaut le voyage » quand un système voisin rapporte > 15 % de plus — voyage limité à 3 arrêts là-bas, au moins une station spatiale, et 300 000 aUEC mini par arrêt dans un système dangereux (`DANGER`, Pyro) ; jusqu'à 3 terminaux d'achat et 2 de vente, ordre le plus court ) → `CURoute.view(el, { plans, lang, ship, isOn, onTake, onEscort })` (`.update(plans)` quand les voyages arrivent) → `.cu-rt`, fait des briques du funnel : 3 cartes de résultat `.ds-fn-rc` cliquables (la choisie en `.is-best`, gain qui défile `CUFunnel.count`, trajet `.ds-fn-path`, voyage = étiquette info « Portail → Pyro »), colonne : titre `.ds-h`, chiffres `.ds-fn-facts` (investissement, plus-value, trajet, soute), action, feuille de route `.cu-rt-steps` (numéros `.ds-fn-rank`, action en `.ds-tag` via `CUKit.tag`, étape portail `.cu-rt-gate`) ; carte du système `.cu-rt-map` (SVG schématique sur fond d'espace : étoiles et nébuleuse dans le SVG, deux systèmes côte à côte reliés par le couloir du portail pour un voyage ; route tracée puis parcourue par le vaisseau, puis vivante en continu : flux `.cu-rt-flow` + comète `.cu-rt-comet` ; molette, pincement, glisser, double-clic pour recadrer ; pas de boutons de zoom) ; la feuille de route suit l'animation. Achat = accent, vente = vert. Styles : cu-ds.css « ROUTES MULTI-ARRÊTS » | Commerce › Achat-revente (site + overlay) |
| Secourisme | `.cu-rs` (plein écran sur le site, colonne centrale dans l'overlay) : question `.cu-rs-q`, planètes `.cu-rs-map`, montants `.cu-rs-pay`, bouton à maintenir `.cu-rs-hold`, sonar `.cu-rs-sonar` (rouge = appel, vert = secours en route), étapes `.cu-rs-steps`, pastille `.cu-rs-pill`, alerte `.cu-nt.k-sos` | SOS, lien avec le jeu |
| Film | une horloge + `FLAGS` (élément, début, fin) → `data-on` sur `.ovf-view`, le CSS anime ; décor en canvas, arrêté hors écran | page Overlay |
| Raffinerie | `CURefinery.mount(el, { lang, onDone })` (cu-refinery.js, parcours CUFunnel : lieu → minerai → temps restant → lancé, liste « En raffinage » `.cu-rf-list` en tête) ; dans « Priorités » : `CURefinery.prio(lang)` + `.cu-dk-pi.is-rf` (compte à rebours `CURefinery.cd(job)`, progression `CURefinery.bar(job)`, prêt = `.is-rf-ok` vert) ; prêt → notification persistante `.cu-notice.cu-rf-note` (fermée au clic seulement, partout) ; pastille `.cu-rf-pill` | page Raffinerie, dashboard, overlay (panneau + pile en haut à droite) |
| Menu du joueur | `#settingsPanel.cu-me` (cu-me.js) : carte d'identité `.cu-me-id`, raccourcis `.cu-me-quick`, lignes `.cu-me-row` (icône, libellé, valeur `.cu-me-v`, ›) qui ouvrent des sous-menus `.cu-me-view` (Apparence, Sons) ; interrupteurs = `.cu-duty` ; Échap revient puis ferme | avatar en haut à droite (site) |
| Suggestions (saisie) | `CUKit.combo(input, { items(q), onPick, empty })` → `.ds-combo-list` ; ou déclaratif `<input data-combo="nom">` + `window.CU_COMBOS.nom` ; tri : `CUKit.combo.filter(liste, q, clé, max)` | Commerce (recherche), lieux de livraison, objets d'une commande, vaisseau du transporteur, vaisseaux d'un job |
| Clic guidé | `CUKit.tap(el)` → `.ds-tap` (curseur qui vient « cliquer » un bouton, Promise) ; ne clique pas vraiment : l'appelant fait la suite | visites guidées et nouveautés (site + overlay) |
| Radio en fond de partie | `CUMusic.game(true / false)` : un titre au hasard pendant la partie, puis la radio redevient comme avant (titre, position, lecture) | Arcade (Assaut au sol) |
| Radio | `CUMusic.mount(el, { lang })` → `.cu-mp` : écran « stations » (`.cu-mp-sts`, cartes `.cu-mp-sc`) puis détail de l'album (pochette, égaliseur, position, volume, liste) ; mini lecteur `CUMusic.pill(el, { lang, always, onOpen })` → `.cu-mp-pill` ; visites guidées `CUMusic.preview(true/false)` (extrait en fondu, puis état d'avant). Jamais de lecture automatique ; égaliseur piloté en JS (pas d'animation en boucle) | dashboard (site + overlay), mini lecteur : site (hors dashboard), overlay réduit |
| Hors service | barre latérale : titre `.cu-rail-sec` + boutons de navigation standard `.cu-nav-btn.cu-off-b` (radio en panneau `CUMusic.panel`, arcade) ; téléphone : section du menu Plus. Jamais dans la barre d'onglets | site |
| Arcade | accueil : en-tête + bandeau `.cu-strip.cu-arc-strip` (remise à zéro, meilleur rang, échecs à jouer), sections titrées `.ds-h` (`.cu-arc-sec`), bornes = tuiles `.ds-tile.cu-arc-gc` (étiquettes `.ds-tag` posées sur le visuel, statistiques alignées `.cu-arc-st`, bouton Jouer pleine largeur en pied), 3 bornes de front puis une colonne (`@container arc`) ; page `arcade` (site : CU.register, ordinateur uniquement : `CUArcade.desktop()` ; overlay : `CUArcade.mount(el, hôte)`, vue « Arcade » du rail, terminal élargi `html.arc`, pause `CUArcade.left()` quand on replie/quitte) : bornes `.cu-arc-gc`, classement `.cu-arc-row` (semaine / tous les temps, sélecteurs `.lb-seg`), partie `.cu-arc-run` (barre + HUD `.cu-arc-hi` + canvas 960×540) ; un jeu = `window.CUGames[clé] = function(api){ return { update, draw } }` (couleurs du thème `api.col`, vaisseaux communs `api.ship('ironclad' \| 'ironcladTop' \| 'hornet', o)` (coques ombrées en trois tons), kit graphique commun `api.kit` (sprites lumineux `SP`, particules `pool(max)` avec `add` / `step` / `draw` / `boom`, éclairage additif `lights()`, `nebula`, `vignette`, `mix` / `rgb`), sons synthétisés `api.sfx(nom, { x, p, v })` (panoramique selon x, hauteur, volume) et sons continus `api.loop(id, 'beam' \| 'engine' \| 'thrust', volume, fréquence, x)` à rappeler à chaque image, score `api.score`, fin `api.end(score, stats)`) ; duel en direct `.cu-arc-room` / `.cu-arc-vs`, équipage (1 à 4 dans le même véhicule) : salle `.cu-arc-crew`, invitation `::crew::` dans la messagerie, partie en direct entre joueurs (WebRTC, repli canal Supabase), `api.net = { role, seat(), seats(), send, on, fast() }`, classement par taille d'équipage (`arcade_crew_*`), défi dans la messagerie `.cu-duel`, fenêtre « Défier » = `.cu-dlg` (même composant que `cuConfirm`) | site |
| Échecs | borne pleine largeur `.cu-arc-gc.is-chess` (accueil de l'arcade) ; `CUChess.hub(page)` → « Mes parties » (cartes `.cu-chs-card` + miniature, pastilles `.cu-chs-pill` : à toi / en attente / victoire / défaite / nulle) ; `CUChess.open(id)` → partie : échiquier 3D Three.js (`vendor/three-r170.min.js`, chargé à l'ouverture seulement) dans `.cu-chs-stage`, panneau `.cu-chs-side` (joueurs `.cu-chs-pl`, prises, liste des coups `.cu-chs-ml`, nulle proposée `.cu-chs-offer`), vues « 3D » / « Dessus » (sélecteur `.lb-seg`), fin de partie dans `.cu-arc-card-s` ; symboles des pièces `CUChess.glyph(p)` → `.cu-chs-gl` ; règles `cu-chess-engine.js` (`CUChessRules`) ; défi = fenêtre `CUArcade.invite('chess')`, bulle `::chess::` dans la messagerie, notification `chess` ; se replie sous l'échiquier quand la place manque (`@container chs`) | site + overlay |
| Étiquette | `CUKit.tag(texte, ton)` → `.ds-tag` (système d'un shop, qualité, craft, négociable, statut) | cartes marketplace, fiche d'annonce |
| Prix / quantité | `.ds-price` (`.tbd` = à négocier) · `.ds-qty` | cartes |
| Compte à rebours | `CUKit.cd(date)` dans `.cu-dk-cd` | prochain event |
| Cartes carrière | `CUCareer.html(data, opts)` → `.cu-car` | Mon entreprise, dashboard, overlay |
| Confirmation | `await cuConfirm(msg, { danger })` | toute action destructive |
| Bandeau d'info | `cuAlert(msg)` (alert redirigé) | erreurs, confirmations courtes |
| Menu déroulant | `CUKit.menu(ancre, [{ k, label, sub?, icon?, g?, danger? }], { onPick, align })` → `.cu-sfm` (clavier ↑ ↓ Échap, clic à côté ferme) | ⋯ Signaler / Bloquer, Arcade « Jouer ▾ » (Mode solo / Mode versus) |
| Signaler / Bloquer | `CUSafety.menu(bouton, id, opts)` (construit sur `CUKit.menu`) | messagerie, profils |
| Champ (texte, nombre, liste, zone de texte) | `input`, `select`, `textarea` sans classe : 50 px, coin biseauté, fond teinté, soulignement d'accent au focus, `.is-err` en rouge ; recherche (`type=search`, `.mkt-search-input`) avec loupe. Défini une seule fois dans cu-ds.css (« CHAMPS », spécificité nulle) : un composant peut l'ajuster sans `!important` | partout (site + overlay) |
| Boutons | `.btn-primary` · `.btn-secondary` · `.mk-link` · `.gear-btn` · `.btn-sm` | partout |

## 3. Règles d'usage

1. **Plein / terminé = vert**, partout (places, vaisseaux, statut). En attente = jaune. Urgent = rouge.
2. Un compteur s'écrit toujours `pris/total` en mono (ex. `4/7`), à droite de l'élément.
3. Les noms longs tiennent sur une ligne : `white-space:nowrap; text-overflow:ellipsis` + `title` complet.
4. Les cartes d'une même grille ont la même structure de lignes (alignement d'une carte à l'autre).
5. FR + EN pour chaque texte ; pas de texte informatif sous 11 px.
6. Pas de `confirm()` / `alert()` / fenêtres natives, ni de `<datalist>` : les suggestions passent par `CUKit.combo`.
7. Toute animation a son équivalent « mouvement réduit ».
8. Rien ne se superpose au titre d'une carte : étiquettes et pastilles vont dans l'en-tête ou sur le visuel.
9. Étiquette de système (Stanton / Pyro / Nyx) : seulement sur les annonces marketplace et la fiche d'annonce.

## 4. Mettre en ligne une nouvelle fonctionnalité (pas un correctif)

1. Ajouter ses étapes à la visite guidée complète : `cu-tour.js` (site) et `TSTEPS` / `TOUR` dans `cu-ov.js` (`k` = clé).
   **Règle : dès qu'une étape (visite guidée ou nouveauté, site ou overlay) suppose de cliquer sur un onglet ou un bouton,
   on montre le clic avec `CUKit.tap` (options `tap` / `tapIf` / `afterTap` d'une étape de `cu-tour.js` ; overlay : `go`, le bouton du menu est cliqué tout seul)
   avant d'afficher la suite. Jamais de saut direct, jamais une autre animation de clic.**
2. Ajouter une entrée **en tête** de `cu-news.js` (`id` unique, `at`, `fr`/`en` : nom + une phrase, clés `site` / `overlay`).
3. Au prochain chargement, chaque joueur qui a déjà fait la visite voit « Hey <joueur>, nouvelle fonctionnalité » → Voir / Passer.
   Site : mémorisé sur `profiles.news_seen` (tous appareils) ; overlay : mémoire propre au terminal. Plus proposée après 30 jours.
4. Mettre à jour la FAQ (`cu-faq.js`, FR + EN).

## 5. Chantier en cours

`cu-app.css` (ancien socle) et une partie de `cu-ui.css` contiennent encore des règles d'écran écrites avant le design system,
et des `!important` qui les écrasent. À chaque écran retouché : on le passe sur les briques du design system et on supprime l'ancien style.

## Design system 2 · Quantum

« Tu commandes. On saute. » L'espace en profondeur, **une seule couleur** (celle du joueur), du noir et du blanc, le **rouge seulement pour un vrai danger**. Les gestes ont un poids : on vise, on verrouille, on maintient.

**Activation.** `html[data-da="quantum"]`, posé avant les styles par un petit script du `<head>` (site, overlay, `/ds.html`) depuis `localStorage['cu-da']` (défaut `quantum`). Changement : `CUQ.set('quantum' | 'terminal')`, déclenche l'événement `cu-da`. Menu › Apparence › Style du site (`#cuMeDa`, cu-me.js).

**Principe.** `cu-q.css` est chargé après `cu-ds.css`. Il ne crée aucun écran : il redonne une apparence aux briques existantes. Un nouvel écran continue d'assembler les briques du design system ; il fonctionne dans les deux DA sans code en plus.

### Jetons (cu-q.css § 2)
- Fond neutre `--bg #07080a`, encre `--q-ink #ece8e1`, gris `--text-2` / `--muted` / `--faint`, filets `--line` / `--line-2` (blanc transparent). Plus de teinte d'accent dans les fonds.
- `--accent` = couleur du joueur, seule couleur vive. `--ok` = blanc chaud (plein, validé), `--warn` = gris clair (en attente), `--danger #ff4b3e` (danger, pirate, Pyro). Systèmes : Stanton / Nyx en gris, Pyro en rouge.
- Typo : `--f-hud` = **CU Cond** (Barlow Condensed 600/700/800, `/fonts`), titres en majuscules serrées ; `--f-body` Barlow ; `--f-mono` JetBrains Mono pour les chiffres et les étiquettes.
- Formes : coins coupés en haut à gauche et en bas à droite (`--clip`, `--clip-sm`). Pas de `clip-path` ni de `backdrop-filter` sur les panneaux (listes de suggestions, éléments fixes).

### Fond
Ciel étoilé en profondeur (canvas `.q-sky`, lente dérive, **pas de parallaxe souris**) et horizon lumineux d'une planète (`.q-limb`) en bas de l'écran. Jamais dans l'overlay en jeu (`html.q-noski`) ni dans le site chargé par l'overlay (`html.cu-ovengine`).

### Mise en page « Spatioport » (cu-q.css § 13 et § 14)
- **Navigation** (PC) : panneaux de quai de 244 px, logo 2027 (`/cu-logo-2027-live.svg`, inséré par cu-q.js, il suit la couleur du joueur) ; chaque entrée = numéro mono (`data-q-n`) + libellé condensé, l'accent **balaie** l'entrée active ; notification = **voyant qui émet** (`.cu-dot`). Ordre : Le pont · Market · Jobs · Trade · Raffinerie · Mon entreprise · Classement · Gestion. Téléphone : barre d'onglets flottante.
- **Barre de commande** : « QUAI 0N » + titre de l'écran à gauche, **barre « Où vas-tu ? »** au centre (`.q-cmd`, **Ctrl K** / ⌘K, `CUQ.palette()`) : aller à un écran, créer (actions de la page Créer), chercher un objet dans le Market, messagerie, profil. Actions à droite.
- **En-tête d'écran** `.cu-hero` : grand numéro de quai en contour + titre + kicker, actions à droite ; pas de scène ni de texte d'introduction. Le pont : la mission sur une **plaque chaude** (`.cu-home-head`) avec la route à droite.
- **Onglets** : segment, la pastille d'accent glisse sous l'onglet actif (`.q-rail`).
- **Cartes** `.ds-card` : **caisses** (vitrine quadrillée, corps sombre, « Voir → » au survol, montée au survol).
- **Jobs** : le tableau des **départs** (une ligne par job : catégorie · titre et lieu · récompense · places).
- **Parcours** `.ds-fn-rail` : étapes numérotées en contour, l'active s'allume.
- **Chiffres clés** `.mk-stats` / `.cu-strip` : grands chiffres sans boîtes, séparés par des filets ; ils défilent à l'entrée de la page.
- **Sections** `.cu-sec-h` : grand numéro en contour (`.cu-sec-k`), titre 2,3 rem.
- **Boutons** : tailles par jetons (`--b-h`, `--b-px`, `--b-fs`, `--b-ls`).

### Spatioport : l'interface du prototype (cu-sp.js + cu-sp.css)
En DA Quantum, `cu-sp.js` remplace le cadre du site par celui du prototype « Spatioport » (planche Q11) :
- **Menu de quai** (`.sp-nav`), **barre de commande** (`.sp-top` : QUAI 0N + titre, « Où vas-tu ? » → `CUQ.palette()`, messagerie, + Créer), **barre d'onglets** sur téléphone (`.sp-tabbar`, « Plus » en feuille).
- **Écrans refaits** sur les vraies données : Le pont (mission en cours : route Trade › job / event › course client › commande › quai libre animé ; tableau des départs ; prochaine action ; cartes de commande du site déplacées dedans), Market (manifeste, caisses, recherché / blueprints), Jobs (tableau des départs + fiche du contrat), Trade (le parcours `CUTrade` habillé), Mon entreprise (plaque, segments Shop / Carrière / Succès).
- **Autres écrans** (fiches, formulaires, Classement, Gestion, FAQ, Raffinerie…) : contenu du site sous un en-tête de quai (`.sp-ttl`) ; s'ils ont déjà leur `.cu-hero`, pas de doublon.
- **Messagerie** : la fenêtre du prototype (liste + conversation côte à côte, sous le bouton).
- Les classes du prototype sont copiées telles quelles sous `.spx` (cu-sp.css partie 1) ; le cadre est en partie 2. Rien n'est écrit en base : le fichier lit les caches du site et appelle ses fonctions.
- **Boutons à maintenir** (`.hold[data-hold]`, prototype) : la jauge se remplit pendant l'appui, l'action part à 100 % ; au clavier, Entrée valide. Aussi sur « Partir » dans Trade (`[data-take]`).
- **Tiroir d'annonce** (`.sp-dr`) : `openListingDetail` ouvre la fiche sur le côté (photo, prix, quantité ou prix proposé, message, étapes, envoi à maintenir).
- **Menu du pilote** : `#settingsPanel` s'ouvre au-dessus du bloc pilote ; FAQ et overlay y sont, la radio et l'arcade sont en bas du menu.
- **Mode pirate** : seulement depuis « Où vendre ? », à l'étape de la ressource ; l'interrupteur du menu n'apparaît que s'il est actif ou pendant un job / event pirate.
- Style Terminal : rien de tout ça (body sans `.sp-on`).

### Micro-interactions (cu-q.js, `CUQ`)
| Geste | Ce qui se passe | Où |
|---|---|---|
| Survoler une tuile / carte | **Réticule de verrouillage** `.q-lock` : un seul élément qui se resserre sur la cible et glisse d'une cible à l'autre (rouge sur `.is-pirate` / `.tone-danger`). Cibles : `.ds-tile`, `.ds-card`, `.ds-fn-rc`, `.ds-fn-choice`, `.cu-arc-gc`… ou `.q-lockable` | partout |
| Bouger la souris sur une carte | Rien d'incliné par défaut (plaques à plat) ; `.q-tiltable` pour l'activer au cas par cas | — |
| Survoler l'action principale | Reflet qui balaie, enfoncement au clic (bouton magnétique seulement sur `.q-magnet`) | partout |
| Changer d'onglet | **Pastille d'accent** `.q-rail` qui glisse sous l'onglet actif avec un léger dépassement | `.tabs`, `.tabs-client` |
| Ctrl K / ⌘K | **Barre de commande** : chercher un écran, une action, un objet ; ↑↓ Entrée Échap | partout |
| Changer de page | **saut quantique** des étoiles (`CUQ.warp`), **balayage** `.q-scan`, numéro + **titre décrypté** (`CUQ.decrypt`), grands blocs qui **entrent en cascade** (`CUQ.enter` → `.q-rise`, titre qui se resserre, scène qui s'allume), chiffres qui défilent | toutes les pages |
| Confirmer une action dangereuse | **Maintenir** « Confirmer » dans `cuConfirm(…, { danger })` (jauge `.q-hold`) ; Entrée au clavier reste possible | fenêtres de confirmation |

Toutes ont leur équivalent « mouvement réduit » (état final directement, pas de ciel animé). Souris uniquement : rien de tout ça au doigt.

### Règles Quantum
1. Une seule action principale par écran, dans l'accent. Les autres boutons sont neutres.
2. Pas de couleur décorative : accent = agir / actif, blanc = validé, rouge = danger. Les systèmes ne sont plus colorés, sauf Pyro (danger).
3. Pas de « // », pas de pastilles en série : peu de texte, de gros titres, des chiffres en mono.
4. Une animation répond toujours à un geste du joueur ; rien ne clignote pour décorer.

## Styles globaux (skins)

Un style change la palette, les textures (fond, encarts, boutons) et la police des titres, jamais la construction des pages.

- **Quatre styles au choix du joueur** (décision du 22/12/2026) : `Terminal` (d'origine, l'ADN du site), `Néon`, `Matériel de bord`, `Rétro`. Menu › Apparence sur le site, réglages dans l'overlay (`CULook.picker()`, le même composant).
- **Règle absolue : un style ne touche jamais à la construction des pages.** Même menu, mêmes écrans, mêmes positions. Il change les couleurs, le fond, la matière des encarts et des boutons, la typo, la transition de page et l'arrivée des alertes.
- **Base commune** : `html[data-skin="terminal"]` (`cu-skin.css`) est toujours posé. Les trois autres styles se posent par-dessus : `html[data-look="neon" | "bord" | "retro"][data-pal="…"]` (`cu-looks.css`, chargée en dernier).
- **Moteur** : `cu-look.js`, chargé en tête de page (site et overlay) avant les feuilles. `CULook.set(style, palette)`, `CULook.get()`, événement `cu-look`. Fonds animés dans `CULook.frame` (30 images/s, sur le canvas de `cu-q.js`), décor fixe sur son propre calque `.cu-set`, transition de page `CULook.turn()` (`.cu-wipe`).
- **Mémoire** : `localStorage['cu-look']` = `style:palette` (le site affiché dans l'overlay et l'overlay se suivent par l'événement `storage`) et `profiles.ui_look` (`sql/2026-12-22-styles.sql`) : le choix passe du navigateur à l'overlay en direct, par le canal temps réel du profil.
- **Palettes** : Terminal (Ambre, Cobalt, Radar, Soleil : seul l'accent change), Néon (Crépuscule, Miami, Toxique, Électrique), Matériel de bord (Navette, Secours, Nuit), Rétro (Vert, Ambre, Glacier).
- **Néon = mégalopole cyberpunk** (refait le 23/12/2026 ; références : ArcCorp, Lorville, Cyberpunk 2077. La version coucher de soleil / chrome / années 80 a été refusée, seules ses couleurs restent). Décor : `cu-neon.js` (chargé avec Néon seulement, retiré dès qu'on change de style, jamais animé dans l'overlay) : ville dessinée une fois par palette en trois plans, trafic, engins au loin, projecteur, pluie, tout par `transform` ou `opacity`. Elle est peinte par `cu-city.js` **dans un Worker** (jamais dans la page : elle bloquait le démarrage plusieurs secondes sur un petit processeur). Pas d'objet 3D dans le décor : il fantômait entre les encarts. Une vignette de la ville est posée dans `--n-city` pour les encarts et l'overlay. Formes : `corner-shape:bevel` sur tout le style, donc un `border-radius` est un **coin coupé** (`--n-r` pour une plaque, `0 0 12px 0` pour une commande ; `corner-shape:round` pour ce qui doit rester rond). Couleurs (retour de Victor : « un poil trop coloré ») : plaques et traits **noirs et gris neutres**, encre blanche ; l'accent est réservé au bouton principal, à l'élément actif et au mot-clé du titre, jamais en grande surface. La ville est presque noire, la couleur n'y vient que des lumières (`smog`, `glow`, `finish` pour la lumière qui bave et le grain). Mouvements : **lents, fondus et glissements courts, jamais de saut, de tranche ni de glitch** (le changement de page en tranches lui donnait mal à la tête) : un faisceau de projecteur balaie l'écran, chaque bloc s'allume à son passage et la caméra glisse vers un autre quartier (`CUNeon.warp` : il repère les blocs seul, et reprend l'animation si la page est reconstruite entre-temps). Aucune animation continue sur `background-position`, `filter`, `box-shadow` ou `top`. Aucun texte long à nu sur le décor.
- **Rétro = le terminal cathodique** (planche 24 du canvas, validée le 22/12/2026) : une seule couleur (`--l-a`), aucun encart plein, titres posés sur une ligne à deux retours, ligne choisie en plein. Même la couleur d'un shop, Pyro et les alertes prennent la couleur de l'écran. Les photos passent dans cette couleur (`--l-ph`).
- **Matériel de bord** (refait le 23/12/2026 d'après la planche d'un joueur) : trois surfaces, chacune avec son encre : tôle crème (`--b-sh`, `--b-ink`), écran noir (`--bb-glass`, `--b-g`), écran rétro-éclairé (`--bb-lcd`, `--b-li`). Matières dans `/looks/bord2/`, en `border-image` : `sh` tôle, `fr` écran encadré (`.plate`, `.ds-fn-rows`), `mo` module rouge, `sm` petite plaque, `lb` étiquette rivetée, `bez/bezs/bezt` cerclage acier seul, `kw/ko/kd/kr/ky` touches (`…d` enfoncées), `cap` + `bec` capsule de la barre du haut ; suffixe a / b / c = palette. `fr`, `mo` et la tôle de la mission débordent de `--b-fo` autour de l'encart : la page ne bouge pas, mais le contenu commence 23 px à l'intérieur. La teinte de la peinture est toujours posée dessous (`--bb-pc`, `--kc`, ombres de `.plate`), sinon une jointure apparaît quand la page est agrandie. Un encart sans règle à lui est un écran noir. Ces fichiers n'ont pas de `?v=` : une image modifiée change de nom.
- **Matériel de bord, l'appareil** : mur ardoise (`fond.webp`), cadre d'acier (`.cu-frm`, derrière la page), tuyaux, gaines rouges et tubes allumés dans les gouttières (`.cu-dev` : `.g`, `.r`), mur de tuyauterie sur les grands écrans (`.m1`, `.m2`, dès 2640 px), tuyau entre la mission et la suite. Bas du menu : tableau d'essai (`platine.webp`), aiguille animée en CSS. Mission : scope rond (`scope.webp` sur `.radar` ou `.sp-holo`). Hachures orange `///` en CSS, dans la couleur des touches. Rien ne déplace la page. Seuls `transform` et `opacity` sont animés. Transitions **sombres** : volets et repli de l'overlay en acier (`shd.webp`). Pas de texte long à même la tôle. Thème d'organisation : `dye()` ne repeint que le blanc cassé et l'émail rouge, l'acier et les éclats restent.
- **Matériel de bord, le poste de commande** (23/12/2026, bloc « tunnels, formulaires… » de `cu-looks.css`) : la question d'un parcours est sur cristaux liquides, les réponses et les étapes sont des **touches**, la saisie est sur **verre noir ambré**, tout oui / non (`.cu-duty`, `.tog`, case à cocher) est un **interrupteur à bascule** (`basc`, `bascr` rouge pour le risqué, `bascp` petit), un réglage continu est un **curseur** (`curseur.webp`). Jamais de faux bouton : un élément qui ressemble à une commande en est une. **Téléphone et overlay compact** (moins de 900 px) : mêmes couleurs et mêmes touches, plaques lisses (`lsa`… `lbz`), sans cadre, pièces, usure, reflets ni volets. Un écran ajouté se vérifie dans les deux.
- **Animations par style** (section 7 de `cu-looks.css`) : `--an-con`, `--an-pop`, `--an-side`, `--an-nt`, `--an-ntx`, `--an-fwd`, `--an-back`, `--an-item`, `--an-load`, `--an-tap`, `--an-bump`, `--an-face`. Un nouvel élément animé lit ces jetons. Changement de page : `CULook.turn()`. Grand / compact de l'overlay : `CULook.morph()`. Un nouveau style doit remplir les trois.
- **Objets 3D filaires** : `cu-holo.js`, chargé par `cu-look.js` avec les styles qui en montrent (`HOSTS`). Un élément reçoit un objet avec `data-holo="ship"` (liste en tête du fichier) ; les autres styles l'ignorent. Modèles originaux. N'utiliser que des modèles RSI marqués « pour les sites de fans » (Fankit), jamais ceux de sites tiers. Le guide du Fankit (18/12/2026) interdit de recolorer ou de modifier ses éléments : pas de version filaire de ses 14 vaisseaux sans accord écrit de CIG.
- **Objets 3D, règles du moteur** (`cu-holo.js`) : un objet tient toujours dans son cadre, quel que soit l'angle (`fit`) ; il garde son canvas quand la page est reconstruite (sinon il clignote) ; il s'efface si une photo arrive ; 30 images/s, 20 dans l'overlay. Néon : acier pâle, accent sur les faces basses.
- **Animations de Rétro** : allumage de l'écran (`tube`), changement de page (`beam` : décrochage, tracé en fil de fer, faisceau qui imprime), montage des objets pièce par pièce puis éclaté au survol, rémanence du phosphore (allumage immédiat, extinction lente), fenêtres qui s'ouvrent depuis une ligne.
- **Écrire un nouvel écran compatible** : jamais de couleur en dur. Surface sombre `var(--ks, #0e0f12)` ou `rgb(var(--kd, 12 13 16) / .9)`, voile clair `rgb(var(--kw, 236 232 225) / .1)`, texte sur l'accent `var(--kon, #07080a)`, texte clair `var(--kink, #ece8e1)`. La valeur de repli est celle de Terminal.
- **Ajouter un style** : une entrée dans `LOOKS` (`cu-look.js`), un décor dans `SET` et `frame`, un bloc de jetons `--l-*` et de matières dans `cu-looks.css`.
- Le mode pirate garde la main sur l'accent (`:not(.cu-pirate)`).
- Règles : pas de `:has()` ; seul le canvas du fond tourne en boucle, et jamais dans l'overlay.

## Organisations (`cu-org.js`, `cu-org.css`, 23/12/2026)
- Page `org` : accueil sans organisation, fiche d'invitation, création en 3 étapes (`CUFunnel`), QG / Membres / Discord. Encart « Organisations » de la Gestion dans le même fichier.
- `CUOrg.lock(job)` pose l'étiquette cadenas + sigle d'un job réservé : la même partout (cartes, fiche, aperçu). `CUOrg.emblem(org, 'is-s' | 'is-xl')` dessine l'emblème ou le logo.
- Onglets : `.seg` avec sa `<span class="pill">`, placée par `CUSp.pills(el)`.
- Une étape déjà remplie d'un parcours porte `.has-v` (`cu-funnel.js`).
- **Thème d'organisation** (`cu-look.js`) : `data-look` = style de base, `data-pal="org"`, jetons posés dans `<style id="cuOrgPal">`. Toutes les teintes sortent des couleurs choisies et sont éclaircies ou assombries juste assez pour rester lisibles (`read4`). Matériel de bord : les tôles et touches sont repeintes dans le navigateur (`dye`) et gardées en mémoire locale. `CULook.preview(thème)` = essai en direct sans rien enregistrer, `CULook.brand()` = logo et nom à afficher à la place de ceux de CU (menu, barre du téléphone, overlay ; jamais le pied de page).
- **QG d'organisation** (`cu-org.css`, 23/12/2026) : ordre du jour (`.og-br`, photo `.og-cv`), prochaine sortie avec compte à rebours et équipage (`.og-crew` : une place libre se prend en cliquant dessus), en ligne, semaine (`.og-days`). La mise en page est la même partout ; chaque style ne change que la matière de la photo et sa façon d'apparaître (trame, affiche en biais, moniteur encastré, balayage du tube). On écrit l'ordre du jour **dans** la mise en page finale (les textes deviennent des champs), jamais dans un formulaire à part.
- **Médailles des succès** (`cu-medal.js`, `cu-medal.css`, 24/12/2026) : une forme par métier (vendeur hexagone, coursier blason, jobber octogone), un dessin au trait en grille de 32, aucune couleur dans le SVG. La matière est dans `cu-medal.css`, style par style (tube, enseigne, émail, tampon). Gagnée = pleine matière ; à débloquer = le contour seul. Un nouveau succès = un dessin de plus dans `GLYPH`. Annonce : `cuAch(métier, clé, nom)` sur le site, `medal:` à passer à `show()` dans l'overlay. Plus d'icône en pixels ni d'emoji 🏆.

## Profil d'un joueur (« Ma boutique » et page publique)
Un seul en-tête, `.cu-ph` (`cu-company.js`, styles dans `cu-ui.css`), pour soi, les visiteurs, les réglages et l'aperçu de l'éditeur (`cu-custom.js`). En Quantum, `cu-sp.js` l'héberge dans `.sp-cohost` et dessine les onglets (`.sp-cotabs`) et leur contenu avec les données de `CUProfile.data(id)`.
La bannière passe toujours par `CUProfile.cover(el, texture, cadre)` : elle attend d'être visible pour calculer le cadre animé, le refait si sa largeur change, et ne relance jamais les animations pour rien.

## Dashboard (« une scène, puis des lignes », 26/12/2026)
`cu-pont.js` (`window.CUPont`) dessine tout le dashboard dans `.sp-hz`, monté par `cu-sp.js`. Même construction sur PC, téléphone et overlay. **Aucun encadré** : une scène, puis du texte, de l'air et des filets.
- **Scène** `.hz-st` : une seule chose à la fois, un seul bouton plein. Ma mission en cours d'abord, sinon une idée (`ideas()` : route, job, livraison, demande, équipage…). Pour ajouter une idée : une entrée dans `ideas()` avec sa forme d'hologramme `f`, son texte, son action.
- **Frise** `.hz-fr` : les choix suivants, « Autre chose » pour en changer. Au doigt, on glisse la scène.
- **Lignes** `.hz-ln` : « À voir » (mission ou travail en cours) ou « Depuis ta dernière visite ». Une même chose n'apparaît jamais deux fois.
- **Organisation** : question posée aux joueurs sans organisation, ordre du jour pour les membres. Pseudo, vaisseau et envies : voir « Première connexion ».
- **Hologramme** `cu-points.js` : `CUScene(canvas).show('ship' | 'route' | 'rock' | 'crate' | 'helm' | 'crew' | 'gate')`, ou `show('crew', { n:places, t:prises })` pour un équipage réel.

## Le nuage de points, signature du site (28/12/2026)
Prototype validé « CU en points ». Tout passe par `cu-points.js` (`window.CUPts`) et `cu-points.css`, site et overlay : les mêmes points vont d'une forme à l'autre, et chaque style a sa façon de les dessiner (Terminal carrés, Néon deux couleurs décalées, Matériel de bord lunette du radar, Rétro lignes d'écran et phosphore). Couleurs lues dans le style (`--accent`, `--text`, `--danger`, `--l-a2`), donc aussi dans un thème d'organisation.
- **Emblème** : le casque au centre du vrai logo CU, l'engrenage tourne, le sillage et la flèche passent devant. Visière toujours vide : pas d'yeux, rien de mignon. Contour net, intérieur en transparence.
- **Action envoyée** : `CUPts.begin(bouton)` au départ, puis `CUPts.end({ obj, obj2, t, s, land, keep })` ou `CUPts.fail(texte)` ; `CUPts.play(…)` si rien à attendre. `land` = sélecteurs de l'endroit où ça se range (le premier est attendu, les autres servent de secours). Dans `cu-app.js` : `actionStart` / `actionDone` / `actionFail`, table `ACT_FX`. Un geste fréquent (message) = `CUPts.micro`. Un clic passe l'animation. Plus d'écran « BIOS ».
- **Dans une page** : `<cu-crew n taken k me>` (un casque par place, 1 à 200 ; `still` = immobile, pour les cartes), `<cu-emblem st="idle">` (page vide), `<cu-beacon>` (SOS), `<cu-orgpts src glyph k>` (logo d'organisation).
- **Logo d'organisation** (`CUPts.shape.cloud`) : fond uni ou transparent retiré, contour puis trame, 12 couleurs au plus ; un logo clair garde ses aplats sombres en retrait, un logo tout sombre est éclairé, une photo pleine est rendue en trame. Toujours un seul au QG : sur l'ordre du jour, ou dans l'en-tête quand une photo y prend la place.
- **Première connexion** (`cu-start.js`) : pseudo RSI (nouveaux seulement) → vaisseau (liste de Commerce) → son nom → envies → visite. Les joueurs déjà inscrits le voient une fois, sans le pseudo, seulement en arrivant sur le dashboard. `profiles.start_done_at`. `CUStart.edit()` = changer de vaisseau depuis son profil.
- **Visite guidée** (`cu-tour.js`, et celle de l'overlay) : `CUPts.shape.guide`. 8 étapes d'une ou deux phrases ; une étape `news:true` ne sert qu'à présenter une nouveauté.
- **Fluidité** : une scène s'arrête hors écran et onglet caché, passe au ralenti derrière une scène plein écran, tourne à 30 images/s dans l'overlay, et la qualité baisse toute seule si la machine peine (`CUPts.quality()`). `prefers-reduced-motion` : image fixe.

## Aperçus de lien et appli installée (26/12/2026)
- **Aperçus** (Discord, X, WhatsApp) : dessinés par `api/_og/card.js`, 1200 × 630. Fond sombre, une lueur, du texte, aucun encadré ni « // ». À droite, un hologramme du dashboard (`holo-*.png`, tracés de `cu-points.js`) ou le logo de la boutique.
  - Site : `og-cover.png` (rendu de `cover()`, à régénérer si on la change). Job : `/api/ogimg?job=<id>`. Boutique : `/api/ogimg?shop=<id>`, dans la couleur du joueur ; c'est aussi l'image de sa carte de visite.
  - Les logos en WebP sont convertis par `api/_og/logo.js` (resvg ne lit pas ce format). Il ne va chercher que nos propres images Supabase.
  - Après un changement de dessin, incrémenter le `v=` des adresses d'image : Discord les garde en mémoire.
- **Appli installée depuis le navigateur** : `manifest.webmanifest`, icônes dans `icons/` et `apple-touch-icon.png`. La couleur de la fenêtre suit le style du joueur (`bar()` dans `cu-look.js`).

## Tiroir latéral partagé (29/12/2026)
`CUSp.sheet(html, { cls, label, still, click(e), close() })` ouvre le tiroir des annonces avec un autre contenu : visuel `.sp-dk-vis` (avec `.sp-drx`), corps `.sp-dk-body`, sections `.sp-dk-sec` / `.sp-dk-k`, pied `.sp-drfoot.sp-dk-foot`. `still:true` met à jour sur place sans rejouer l'arrivée ; `sheet(null)` ferme. Échap, le voile et la croix ferment déjà. Toute fiche à consulter depuis une liste ou une carte passe par lui.

## Map et boussole (29/12/2026)
- `CUPts.engine(canvas, { n })` : nombre de points au choix (11 200 pour le globe, 3 100 pour la boussole).
- La Map garde une seule scène : globe, pictogramme, photo et nom sont des formes de la même scène.
- Boussole de l'overlay (`#cuGuide`) : sa boîte est la zone découpée dans la fenêtre de l'appli, la garder petite.
- **En jeu, le jeu passe avant** : la bande de la boussole est dessinée une seule fois, en points, puis glissée par `transform` (60 images/s, la carte graphique fait le travail). Le cap est prolongé entre deux envois du jeu (`live()`), jamais affiché par à-coups. La scène de points (`eco`, `edge`, `sig()`) ne sert qu'à l'attente et à l'arrivée. Pas de `filter` CSS sur ce qui bouge.

## Briques « nuage de points » (`cu-pts-kit.js`, `cu-pts-kit.css`, `cu-star-map.js`)
| Brique | Pour | Écriture |
|---|---|---|
| Icône en points | choix d'un parcours, rôle, petite page vide | `CUDots.icon(svg)` ou `<cu-pt><svg…></svg></cu-pt>` |
| Objet en volume | page vide, bloc vide | `<cu-pt k="crate" live>` : crate rock ingot route job tag plan find coins medal bubble wing ship station city outpost |
| Astre | un lieu | `<cu-pt k="astre:Hurston">` |
| Radar | recherche, chargement | `CUDots.scan()` ou `<cu-pt k="scan">` |
| Page vide | un objet, une phrase, une action | `CUDots.empty({ k, t, s, btn })` |
| Compagnon | objet qui se transforme à chaque étape, à droite (1240 px et plus) | `CUFunnel.create(…, { pts:{ étape:'objet' } })` |
| Carte des étoiles | route, choix d'un lieu, visite de l'accueil | `CUStars.scene(canvas)`, `CUStars.atlas(boîte, { places, at, pick, tour })` |

- Une seule horloge pour toutes les icônes ; immobiles au repos, vivantes au survol et au clavier (sauf `live`). Mouvement réduit : image fixe.
- Le SVG reste dans la page tant que les points ne sont pas dessinés : rien ne manque si le script ne charge pas.
- Les couleurs viennent du style du joueur (`--accent`, `--ink`, `--danger` pour Pyro, `--info` pour Nyx) : aucune en dur.
- Dans la carte de Trade, `--rt-inset-r / -t / -b` disent ce qui recouvre la carte ; la route se cadre dans le reste.
