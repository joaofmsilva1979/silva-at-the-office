# Classement commun — service Cloudflare

Adresse : https://bureau-classement.joaofmsilva1979.workers.dev/scores
Compte : Cloudflare de João (offre gratuite). Base D1 `bureau-classement`, région Europe de l'Ouest. Même principe que Super Colette Bros.

## Ce qui est gardé
Pseudo, score, niveau atteint, durée de la partie, date, et une empreinte salée de l'adresse IP (24 caractères) qui sert seulement à limiter les envois. Jamais l'adresse IP elle-même, ni e-mail, ni compte.

## Règles (worker.js)
- Envoi accepté seulement depuis le jeu (github.io, ou 127.0.0.1:4173 en test).
- Score ≤ 6 000 × niveau ; au moins 5 s de jeu ; au plus 150 points par seconde.
- Un envoi toutes les 20 s par appareil.
- Pseudo : 2 à 12 lettres, chiffres, espaces, tirets ; liste de mots refusés.
- Nouveau niveau dans le jeu : monter `NIVEAUX` dans worker.js puis redéployer.

## Commandes (depuis ce dossier)
Déployer : `npx wrangler deploy`

Voir les 20 meilleurs :

    npx wrangler d1 execute bureau-classement --remote --command "SELECT id, pseudo, score, niveau, cree_le FROM scores ORDER BY score DESC LIMIT 20"

Effacer un score : `npx wrangler d1 execute bureau-classement --remote --command "DELETE FROM scores WHERE id = 12"`
Effacer un pseudo : `npx wrangler d1 execute bureau-classement --remote --command "DELETE FROM scores WHERE pseudo = 'Pseudo'"`
