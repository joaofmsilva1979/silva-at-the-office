// Classement commun de Silva @ the office (Cloudflare Worker + base D1)
// GET  /scores            → top 10, un meilleur score par pseudo
// GET  /scores?pseudo=X   → en plus, le meilleur score et le rang de ce pseudo
// POST /scores            → { pseudo, score, niveau, duree_s } ; contrôles anti-triche ci-dessous

const ORIGINES = ['https://joaofmsilva1979.github.io', 'http://127.0.0.1:4173', 'http://localhost:4173'];
const NIVEAUX = 17; // à monter quand un niveau s'ajoute au jeu
// par niveau gagné : 10 cafés (1 000) + ennemis assommés (3 × 500) + trappes (+200 chacune) ; large marge
const MAX_PAR_NIVEAU = 6000;
const MAX_POINTS_PAR_SECONDE = 150;
const DUREE_MIN_S = 5;
const ATTENTE_ENTRE_ENVOIS_S = 20;
const MOTS_REFUSES = ['con', 'conne', 'connard', 'connasse', 'pute', 'salope', 'encule', 'merde', 'bite', 'nique', 'fdp', 'pd', 'nazi', 'hitler', 'batard', 'couille'];

function entetes(origine) {
  const h = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin' };
  if (ORIGINES.includes(origine)) {
    h['access-control-allow-origin'] = origine;
    h['access-control-allow-methods'] = 'GET, POST, OPTIONS';
    h['access-control-allow-headers'] = 'content-type';
  }
  return h;
}
const reponse = (corps, statut, origine) => new Response(JSON.stringify(corps), { status: statut, headers: entetes(origine) });

function pseudoValide(p) {
  if (typeof p !== 'string') return null;
  const propre = p.trim().replace(/\s+/g, ' ');
  if (!/^[\p{L}\p{N} _-]{2,12}$/u.test(propre)) return null;
  // comparaison sans accents ni séparateurs, pour attraper « m-e-r-d-e » ou « encülé »
  const plat = propre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const mots = plat.split(/[ _-]+/), colle = plat.replace(/[ _-]+/g, '');
  for (const m of MOTS_REFUSES) {
    if (mots.includes(m)) return null;
    if (m.length >= 4 && colle.includes(m)) return null;
  }
  return propre;
}

async function empreinte(ip, sel) {
  const octets = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sel + '|' + ip));
  return [...new Uint8Array(octets)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function top(env, pseudo) {
  const { results } = await env.DB.prepare(
    'SELECT pseudo, MAX(score) AS score, MAX(niveau) AS niveau, cree_le FROM scores GROUP BY pseudo ORDER BY score DESC, cree_le ASC LIMIT 10'
  ).all();
  const corps = { top: results };
  if (pseudo) {
    const moi = await env.DB.prepare('SELECT MAX(score) AS score FROM scores WHERE pseudo = ?').bind(pseudo).first();
    if (moi && moi.score !== null) {
      const devant = await env.DB.prepare(
        'SELECT COUNT(*) AS n FROM (SELECT pseudo, MAX(score) AS s FROM scores GROUP BY pseudo) WHERE s > ?'
      ).bind(moi.score).first();
      corps.moi = { pseudo, score: moi.score, rang: devant.n + 1 };
    }
  }
  return corps;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origine = req.headers.get('origin') || '';
    if (url.pathname !== '/scores') return reponse({ erreur: 'introuvable' }, 404, origine);
    if (origine && !ORIGINES.includes(origine)) return reponse({ erreur: 'origine refusée' }, 403, origine);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: entetes(origine) });

    if (req.method === 'GET') {
      const p = url.searchParams.get('pseudo');
      return reponse(await top(env, p ? pseudoValide(p) : null), 200, origine);
    }

    if (req.method === 'POST') {
      // l'envoi ne vient que du jeu : sans origine (script, curl), il est refusé
      if (!origine) return reponse({ erreur: 'origine manquante' }, 403, origine);
      let d;
      try { d = await req.json(); } catch { return reponse({ erreur: 'JSON invalide' }, 400, origine); }
      const pseudo = pseudoValide(d.pseudo);
      if (!pseudo) return reponse({ erreur: 'pseudo refusé' }, 400, origine);
      const niveau = d.niveau;
      if (!Number.isInteger(niveau) || niveau < 1 || niveau > NIVEAUX) return reponse({ erreur: 'niveau inconnu' }, 400, origine);
      const score = d.score, duree = d.duree_s;
      if (!Number.isInteger(score) || score < 0) return reponse({ erreur: 'score invalide' }, 400, origine);
      if (!Number.isInteger(duree) || duree < DUREE_MIN_S || duree > 6 * 3600) return reponse({ erreur: 'durée invalide' }, 400, origine);
      if (score > MAX_PAR_NIVEAU * niveau) return reponse({ erreur: 'score impossible pour ce niveau' }, 400, origine);
      if (score / duree > MAX_POINTS_PAR_SECONDE) return reponse({ erreur: 'score trop rapide' }, 400, origine);
      if (!env.SEL) return reponse({ erreur: 'serveur mal configuré' }, 500, origine);

      const emp = await empreinte(req.headers.get('cf-connecting-ip') || 'inconnue', env.SEL);
      const recent = await env.DB.prepare(
        `SELECT COUNT(*) AS n FROM scores WHERE empreinte = ? AND cree_le > datetime('now', '-${ATTENTE_ENTRE_ENVOIS_S} seconds')`
      ).bind(emp).first();
      if (recent.n > 0) return reponse({ erreur: 'trop d\'envois, réessaie dans un instant' }, 429, origine);

      await env.DB.prepare('INSERT INTO scores (pseudo, score, niveau, duree_s, empreinte) VALUES (?, ?, ?, ?, ?)')
        .bind(pseudo, score, niveau, duree, emp).run();
      return reponse(await top(env, pseudo), 201, origine);
    }
    return reponse({ erreur: 'méthode refusée' }, 405, origine);
  },

  // l'empreinte ne sert que quelques secondes : on ne la garde pas (promis dans confidentialite.html)
  async scheduled(_evt, env) {
    await env.DB.prepare("UPDATE scores SET empreinte = '' WHERE empreinte <> '' AND cree_le < datetime('now', '-1 hour')").run();
  },
};
