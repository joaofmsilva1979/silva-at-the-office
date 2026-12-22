// « Quoi de neuf ? » : montré une fois par version aux joueurs qui avaient déjà joué.
// À chaque publication : monter VERSION et réécrire NOTES (3 lignes max, mots de joueur).
export const VERSION = '1.20';
const NOTES = [
  '🎸 <b>Niveau 12</b> : le concert sur le toit, fin de la saison 1 !',
  '🔌 Niveau 12 : branche la sono (▲ ou ▼ devant) et le toit s’allume en musique !',
  '🔒 Une page claire sur tes données et l’éthique du jeu, depuis l’écran titre.',
];

export function quoiDeNeuf() {
  const avant = localStorage.getItem('jj-version');
  localStorage.setItem('jj-version', VERSION);
  if (avant === VERSION || (!avant && !localStorage.getItem('jj-progress'))) return;
  const voile = document.createElement('div');
  voile.style.cssText = 'position:fixed;inset:0;z-index:50;background:rgba(10,14,32,.72);display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,sans-serif';
  voile.innerHTML = `<div style="background:#fff6e6;border:4px solid #f2b84b;border-radius:22px;max-width:340px;padding:22px 22px 18px;color:#3a1f2b">
    <div style="font-size:24px;font-weight:800;text-align:center;margin-bottom:12px">Quoi de neuf ?</div>
    ${NOTES.map((n) => `<p style="margin:8px 0;font-size:16px;line-height:1.35">${n}</p>`).join('')}
    <button style="display:block;margin:16px auto 0;background:#f2b84b;border:0;border-radius:12px;padding:10px 26px;font-size:18px;font-weight:800;color:#3a1f2b">C’est parti !</button>
  </div>`;
  voile.querySelector('button').onclick = () => voile.remove();
  document.body.appendChild(voile);
}

// La PWA installée garde l'ancienne version en mémoire : on vérifie à chaque retour dans l'appli,
// et quand la nouvelle version prend la main, on recharge (pas en pleine partie).
export function suivreMisesAJour() {
  if (!('serviceWorker' in navigator)) return;
  const avaitUneVersion = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!avaitUneVersion || window.__recharge) return;
    window.__recharge = true;
    const essai = () => (window.jeu?.scene?.isActive('Game') ? setTimeout(essai, 2000) : location.reload());
    essai();
  });
  const verifier = () => navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') verifier(); });
  setInterval(verifier, 30 * 60 * 1000);
}
