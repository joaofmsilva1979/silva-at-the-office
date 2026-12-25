# Silva @ the office

Jeu de plateforme-puzzle vertical (smartphone) avec João : ramasser toutes les tasses de café de chaque niveau en évitant les ennuis de bureau. 17 niveaux, installable comme une app (PWA).

Jouer : https://joaofmsilva1979.github.io/silva-at-the-office/ · Installer : https://joaofmsilva1979.github.io/silva-at-the-office/install.html

## Comment jouer
- **◀ ▶** marcher · **▲ ▼** escalier, porte, ascenseur (tout près suffit, João y va seul) · **▼ sur la plaque rayée** : trappe qui coince l'ennui. · **▼ en haut du poteau** : glissade jusqu'en bas. · **CORDE** (HOP près d'un trou) : João se balance de l'autre côté. · **▲ au tableau électrique** : la lumière revient. · **PRENDS** (HOP sur la dernière ramette, niveau 11) : João la prend ; sinon il la laisse (+500 si on finit sans elle).
- **HOP** (espace) : sauter. Retomber sur un ennui le **sonne 4 s** : il ne fait plus mal.
- **Ramette** : marcher dessus pour la prendre ; HOP devient **LANCE** et l'envoie tout droit : le premier ennui touché est sonné 4 s. Elle revient à sa place 5 s après.
- **Carton** : le pousser sur un ennui le sonne. **Double espresso** (Eugénie) : quelques secondes, João sonne tout ce qu'il touche.
- Une fiche présente chaque niveau ; le bouton **?** la rouvre et met le jeu en pause. Commandes vocales en option : gauche, droite, stop, monte, descends, porte, trappe, lumière, saute, lance.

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

Personnages, plans de niveaux et sons sont originaux. Le genre (escaliers, portes, objets à pousser) est inspiré des jeux de plateforme-puzzle de la fin des années 80.
