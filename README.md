# Silva @ the office

Jeu de plateforme-puzzle vertical (smartphone) avec João : ramasser les 8 cafés de chaque étage en évitant les ennuis de bureau. Escaliers, portes, cartons à lancer. Installable comme une app (PWA).

Jouer : https://joaofmsilva1979.github.io/silva-at-the-office/ · Installer : https://joaofmsilva1979.github.io/silva-at-the-office/install.html

## Développer
```bash
npm install
npm run dev
```

## Publier
```bash
bash tools/deploy.sh
```

## Sprites
`tools/sprites.py` découpe et détoure les planches des personnages (dossier GDrive `APP_JEUX_JOAO/PERSONNAGES/`) vers `public/sprites/`.

Personnages, plans de niveaux et sons sont originaux. Le genre (pas de saut, escaliers, portes, objets à pousser) est inspiré des jeux de plateforme-puzzle de la fin des années 80.
