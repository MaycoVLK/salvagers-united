# Couriers United Overlay (Windows)

Petite app Windows qui affiche `/overlay.html` du site par-dessus Star Citizen (fenêtre transparente, toujours au premier plan).
Tout le contenu vient du site : une mise à jour du site met l'overlay à jour, sans réinstaller.
On ne reconstruit l'app que si on change ce dossier (raccourcis, fenêtre, icône...).

- Lancer en dev : `npm install` puis `npm start`
- Construire l'exe Windows : `npm run build:win` → `dist/CouriersUnitedOverlay-<version>.exe`
- Avant chaque nouvelle version : augmenter `version` dans `package.json`.

Raccourcis : Alt+F6 (ouvrir le panneau, mode interactif), Alt+M (messagerie), Alt+J (prendre le dernier job alerté).
Star Citizen doit être en mode « Fenêtré sans bordure » (Borderless) pour que l'overlay passe par-dessus.
