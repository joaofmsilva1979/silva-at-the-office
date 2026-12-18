// Progression gardée sur le téléphone (localStorage) : rien n'est envoyé ailleurs.
const KEY = 'jj-progress';

export function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY));
    if (p && Number.isInteger(p.unlocked)) return { unlocked: p.unlocked, best: p.best ?? {} };
  } catch { /* données absentes ou abîmées : on repart de zéro */ }
  return { unlocked: 0, best: {} };
}

export function saveWin(levelIndex, score, levelCount) {
  const p = loadProgress();
  if (!Number.isInteger(levelIndex) || !Number.isFinite(score)) return p;
  p.unlocked = Math.min(levelCount - 1, Math.max(p.unlocked, levelIndex + 1));
  p.best[levelIndex] = Math.max(p.best[levelIndex] ?? 0, score);
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* navigation privée : tant pis */ }
  return p;
}
