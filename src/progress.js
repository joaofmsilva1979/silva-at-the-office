// Progression gardée sur le téléphone (localStorage) : rien n'est envoyé ailleurs.
const KEY = 'jj-progress';

export function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY));
    if (p && Number.isInteger(p.unlocked)) return { unlocked: p.unlocked, best: p.best ?? {} };
  } catch { /* données absentes ou abîmées : on repart de zéro */ }
  return { unlocked: 0, best: {} };
}

// Aide adaptative 0..3 : +1 à chaque vie perdue, -1 à chaque niveau gagné sans tomber.
// Elle ralentit les ennuis et allonge les trappes : le jeu se cale sur la personne qui joue.
const AKEY = 'jj-assist';
export function getAssist() {
  const a = Number(localStorage.getItem(AKEY));
  return Number.isInteger(a) ? Math.max(0, Math.min(3, a)) : 0;
}
export function bumpAssist(delta) {
  const a = Math.max(0, Math.min(3, getAssist() + delta));
  try { localStorage.setItem(AKEY, String(a)); } catch { /* navigation privée */ }
  return a;
}

export function saveWin(levelIndex, score, levelCount) {
  const p = loadProgress();
  if (!Number.isInteger(levelIndex) || !Number.isFinite(score)) return p;
  p.unlocked = Math.min(levelCount - 1, Math.max(p.unlocked, levelIndex + 1));
  p.best[levelIndex] = Math.max(p.best[levelIndex] ?? 0, score);
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* navigation privée : tant pis */ }
  return p;
}
