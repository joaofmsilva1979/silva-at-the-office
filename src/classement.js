// Classement commun (serveur/worker.js sur Cloudflare, même principe que Super Colette Bros).
// Seuls le pseudo choisi, le score, le niveau et la durée partent ; rien d'autre.
// ?classement=http://127.0.0.1:8787/scores : service local de test (wrangler dev)
const P = new URLSearchParams(location.search);
const URL_CLASSEMENT = (P.get('classement') || '').startsWith('http://127.0.0.1:')
  ? P.get('classement') : 'https://bureau-classement.joaofmsilva1979.workers.dev/scores';

const lire = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* navigation privée */ } };
const echapper = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const pseudoActuel = () => lire('jj-pseudo', '');

// ---------- file d'envoi (hors connexion : on réessaie plus tard) ----------
let envoiEnCours = null;
function viderEnvois() {
  if (!envoiEnCours) envoiEnCours = envoyerFile().finally(() => { envoiEnCours = null; });
  return envoiEnCours;
}
async function envoyerFile() {
  if (!navigator.onLine) return;
  let file = lire('jj-envois', []);
  while (file.length) {
    let r;
    try { r = await fetch(URL_CLASSEMENT, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(file[0]) }); } catch { break; }
    if (r.status === 429 || r.status >= 500) break;
    file = file.slice(1); // envoyé, ou refusé pour de bon : on le retire
    ecrire('jj-envois', file);
  }
}
addEventListener('online', viderEnvois);
setTimeout(viderEnvois, 1500);

function ajouter(envoi) {
  ecrire('jj-envois', [...lire('jj-envois', []), envoi]);
  viderEnvois();
}

// ---------- fenêtres par-dessus le jeu ----------
const css = document.createElement('style');
css.textContent = `
.jj-voile{position:fixed;inset:0;z-index:20;display:none;align-items:center;justify-content:center;background:rgba(13,18,38,.78);
  padding:calc(env(safe-area-inset-top) + 16px) 16px calc(env(safe-area-inset-bottom) + 16px);font-family:system-ui,-apple-system,sans-serif}
.jj-voile.ouvert{display:flex}
.jj-boite{background:#fff6e6;color:#3a1f2b;border:4px solid #f2b84b;border-radius:22px;padding:22px 20px;width:min(360px,100%);max-height:100%;overflow:auto;text-align:center}
.jj-boite h2{margin:0 0 6px;font-size:24px}
.jj-boite p{margin:6px 0 14px;font-size:16px}
.jj-boite input{font-size:18px;width:100%;box-sizing:border-box;padding:12px;border:3px solid #3a1f2b;border-radius:12px;text-align:center}
.jj-err{color:#b3261e;min-height:20px;font-size:15px;margin:6px 0}
.jj-btn{display:block;width:100%;min-height:48px;margin-top:10px;font-size:18px;font-weight:700;border-radius:14px;border:0;background:#f2b84b;color:#172040}
.jj-btn.second{background:transparent;color:#3a1f2b;text-decoration:underline;font-weight:600}
.jj-boite table{width:100%;border-collapse:collapse;font-size:17px;margin:8px 0}
.jj-boite td{padding:7px 4px;border-bottom:1px solid #e8d9c0}
.jj-boite td:first-child{width:2em;font-weight:700}
.jj-boite td:nth-child(2){text-align:left}
.jj-boite td:last-child{text-align:right;font-weight:700}
.jj-boite tr.moi{background:#ffe6a8}
.jj-note{font-size:13px;color:#8a6a55}`;
document.head.appendChild(css);

function voile(html) {
  const v = document.createElement('div');
  v.className = 'jj-voile';
  v.innerHTML = `<div class="jj-boite">${html}</div>`;
  document.body.appendChild(v);
  return v;
}
// le clavier du jeu ne doit pas manger les lettres tapées dans le champ
function clavierJeu(actif) {
  const k = window.jeu?.input?.keyboard;
  if (!k) return;
  k.enabled = actif;
  k.preventDefault = actif; // gestionnaire global : n'avale plus les touches capturées (W, A, S, D…)
}

const vPseudo = voile(`
  <h2>Bravo !</h2>
  <p><b id="jj-ps-score"></b> pts. Choisis un pseudo pour entrer au classement de tous les joueurs.</p>
  <input id="jj-ps-champ" maxlength="12" autocomplete="off" autocapitalize="words" placeholder="Ton pseudo">
  <div class="jj-err" id="jj-ps-err"></div>
  <button class="jj-btn" id="jj-ps-ok">Publier mon score</button>
  <button class="jj-btn second" id="jj-ps-non">Pas maintenant</button>
  <p class="jj-note">Pseudo, score, niveau et date sont publics. Pas de vrai nom, pas d'e-mail. Détails : « Confidentialité », sur l’écran titre.</p>`);
const vTop = voile(`
  <h2>🏆 Classement</h2>
  <table><tbody id="jj-top"></tbody></table>
  <div class="jj-note" id="jj-top-etat"></div>
  <button class="jj-btn" id="jj-top-ok">Fermer</button>`);
const $ = (id) => document.getElementById(id);

let enAttente = null;
function fermerPseudo() { vPseudo.classList.remove('ouvert'); clavierJeu(true); enAttente = null; }
$('jj-ps-ok').addEventListener('click', () => {
  const p = $('jj-ps-champ').value.trim().replace(/\s+/g, ' ');
  if (!/^[\p{L}\p{N} _-]{2,12}$/u.test(p)) { $('jj-ps-err').textContent = '2 à 12 lettres, chiffres, espaces ou tirets.'; return; }
  ecrire('jj-pseudo', p);
  if (enAttente) ajouter({ ...enAttente, pseudo: p });
  fermerPseudo();
});
$('jj-ps-non').addEventListener('click', fermerPseudo);
$('jj-ps-champ').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('jj-ps-ok').click(); });
$('jj-top-ok').addEventListener('click', () => { vTop.classList.remove('ouvert'); clavierJeu(true); });

// Après une victoire : pseudo connu → envoi discret ; sinon on le demande une fois.
export function apresVictoire(envoi) {
  const p = pseudoActuel();
  if (p) { ajouter({ ...envoi, pseudo: p }); return; }
  if (lire('jj-pseudo-refuse', 0) >= 2) return; // a dit « pas maintenant » deux fois : on ne harcèle pas
  enAttente = envoi;
  $('jj-ps-score').textContent = envoi.score;
  $('jj-ps-champ').value = '';
  $('jj-ps-err').textContent = '';
  clavierJeu(false);
  vPseudo.classList.add('ouvert');
  $('jj-ps-non').onclick = () => ecrire('jj-pseudo-refuse', lire('jj-pseudo-refuse', 0) + 1);
}

export async function ouvrirClassement() {
  clavierJeu(false);
  vTop.classList.add('ouvert');
  const corps = $('jj-top'), etat = $('jj-top-etat');
  corps.innerHTML = ''; etat.textContent = 'Chargement…';
  await viderEnvois();
  const attente = lire('jj-envois', []).length;
  const pseudo = pseudoActuel();
  try {
    const r = await fetch(URL_CLASSEMENT + (pseudo ? '?pseudo=' + encodeURIComponent(pseudo) : ''));
    const d = await r.json();
    const ligne = (rang, x, moi) => `<tr${moi ? ' class="moi"' : ''}><td>${rang}</td><td>${echapper(x.pseudo)} <span class="jj-note">niv. ${x.niveau ?? ''}</span></td><td>${x.score}</td></tr>`;
    let html = d.top.map((x, i) => ligne(i + 1, x, x.pseudo === pseudo)).join('');
    if (d.moi && d.moi.rang > 10) html += ligne(d.moi.rang, { ...d.moi, niveau: '' }, true);
    corps.innerHTML = html || '<tr><td></td><td>Aucun score pour l’instant. À toi !</td><td></td></tr>';
    etat.textContent = attente ? `${attente} score(s) en attente d’envoi.` : '';
  } catch {
    etat.textContent = 'Pas de connexion : le classement s’affichera au retour du réseau.';
  }
}
