# Couriers United Overlay (Windows)

App Windows légère (Go + WebView2, déjà présent dans Windows 10/11) : environ 2,5 Mo.
Elle affiche `/overlay.html` du site par-dessus Star Citizen. Tout le contenu vient du site :
une mise à jour du site met l'overlay à jour, sans réinstaller.

Performances : la fenêtre est découpée à la forme exacte de ce qui est affiché (pastille, alertes,
panneaux). Le reste de l'écran n'appartient pas à la fenêtre : la souris va au jeu et Windows n'a
presque rien à composer par-dessus le jeu. Aucune lecture de la mémoire du jeu, aucune injection.

Raccourcis : Alt+F6 (terminal), Alt+M (messagerie), Alt+J (prendre le dernier job alerté), Échap (retour au jeu).

## Construire l'exe (depuis Linux)

Dépendances (code source public, cloné à côté du repo, dans `../../vendor-go`) :

    git clone --depth 1 https://github.com/jchv/go-webview2.git
    git clone --depth 1 https://github.com/jchv/go-winloader.git
    git clone --depth 1 --branch v0.30.0 https://github.com/golang/sys.git sys

Puis :

    x86_64-w64-mingw32-windres app.rc -O coff -o rsrc_windows_amd64.syso
    GOOS=windows GOARCH=amd64 CGO_ENABLED=0 GOFLAGS=-mod=mod GOPROXY=off \
      go build -trimpath -ldflags "-s -w -H windowsgui" -o dist/CouriersUnitedOverlay.exe .

Avant chaque nouvelle version : changer `version` dans main.go et dans app.rc / app.manifest.
