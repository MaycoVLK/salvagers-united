# Couriers United Overlay (Windows)

App Windows légère (Go + WebView2, déjà présent dans Windows 10/11) : environ 6,5 Mo
(dont 4 Mo pour le client HTTP/2 qui lit la télémétrie du jeu).
Elle affiche `/overlay.html` du site par-dessus Star Citizen. Tout le contenu vient du site :
une mise à jour du site met l'overlay à jour, sans réinstaller.

Performances : la fenêtre est découpée à la forme exacte de ce qui est affiché (pastille, alertes,
panneaux). Le reste de l'écran n'appartient pas à la fenêtre : la souris va au jeu et Windows n'a
presque rien à composer par-dessus le jeu. Aucune lecture de la mémoire du jeu, aucune injection.

Raccourcis : Alt+F6 (ouvrir / fermer), Alt+M (messagerie), Alt+J (prendre le dernier job alerté), Échap (retour au jeu).

## Télémétrie du jeu (facultatif ; 0.5.8 : secourisme, 0.5.9 : état en direct)

`telemetry.go` lit le service officiel de Star Citizen 5.0 (`127.0.0.1:2942`, gRPC) : événements « à terre / mort / réapparu »
nom et identifiant du lieu, air et température autour du joueur (`teleEnv`, 0.5.10), et état du personnage ou du vaisseau (`teleHud`), envoyé à la page au rythme qu'elle demande (`tele.hud(ms)`, 0 = rien). `telemetry_windows.go` chiffre le code du joueur (DPAPI) et transmet à la page (`cu:tele`).
Règles de CIG (`LICENSES/LicenseRef-StarCitizen-Developer-Terms.txt` du SDK) : lecture seule, aucune donnée hors du PC,
aucune action automatique, gratuit. Les schémas peuvent changer à chaque patch : comparer `types.proto` aux numéros de `parseFrame`.

Tests (sous Linux, sans Windows) : copier `telemetry.go` et `telemetry_test.go` dans un dossier avec un `go.mod`, puis `go test -race .` ;
`TELE_MOCK=http://127.0.0.1:port` lance aussi l'essai contre le faux serveur officiel (crate `sc-telemetry-mock` du SDK
github.com/cig-oss/starcitizen-sdk).

## Construire l'exe (depuis Linux)

Dépendances (code source public, cloné à côté du repo, dans `../../vendor-go`) :

    git clone --depth 1 https://github.com/jchv/go-webview2.git
    git clone --depth 1 https://github.com/jchv/go-winloader.git
    git clone --depth 1 --branch v0.30.0 https://github.com/golang/sys.git sys

Puis :

    # sans gcc mingw : ajouter --preprocessor=cpp --preprocessor-arg=-E --preprocessor-arg=-xc-header --preprocessor-arg=-DRC_INVOKED
    x86_64-w64-mingw32-windres app.rc -O coff -o rsrc_windows_amd64.syso
    GOOS=windows GOARCH=amd64 CGO_ENABLED=0 GOFLAGS=-mod=mod GOPROXY=off \
      go build -trimpath -ldflags "-s -w -H windowsgui" -o dist/CouriersUnitedOverlay.exe .

Avant chaque nouvelle version : changer `version` dans main.go et dans app.rc / app.manifest.

## Position (0.5.11)
`cuOverlay.loc(true)` écoute le presse-papiers ; `cu:pos` reçoit `{ v:[x, y, z], t:ms }` quand le jeu y met la ligne de `/showlocation`. Tout autre texte est ignoré. La page coupe l'écoute dès qu'elle n'en a plus besoin. `teleShip` ajoute `hd` (cap, -1 = inconnu) et `vs` (vitesse verticale).

## Chemin parcouru (0.5.13)
`odometer.go` additionne la route du vaisseau à chaque trame du jeu. Envoyé seulement au rythme rapide (guidage) : `o` = [est, nord, longueur, dérive] en mètres, `ot` = heure du PC (ms), `af` = altitude exacte. La page ne lit que des différences. Rien n'est enregistré ni envoyé hors du PC.

## Priorité pendant un guidage (0.5.14)
`boost_windows.go` : tant que la page demande le rythme rapide (guidage), l'appli et ses processus WebView2 passent « au-dessus de la normale » (processeur et carte graphique), sans bridage d'énergie. Tout revient à la normale à la fin. La page reçoit `cu:boost` = `{ on, n (processus réglés), gpu (4 haute, 3 au-dessus, 0 refusée) }`, affiché par « Mesures du GPS ». `CalculateNativeWinOcclusion` est coupé : WebView2 croyait parfois la fenêtre cachée par le jeu.
