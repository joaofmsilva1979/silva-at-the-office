#!/bin/bash
# Construit le jeu et publie dist/ sur la branche gh-pages (GitHub Pages).
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
REMOTE=$(git remote get-url origin)
cd dist
rm -rf .git
git init -q -b gh-pages
git add -A
git commit -q -m "Déploiement $(date '+%Y-%m-%d %H:%M')"
git push -q -f "$REMOTE" gh-pages
rm -rf .git
echo "Publié : https://joaofmsilva1979.github.io/silva-at-the-office/"
