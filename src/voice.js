// Commandes vocales en option (Web Speech API). La reconnaissance est faite par le navigateur
// (Apple ou Google selon l'appareil) : c'est pour ça qu'elle reste désactivée tant que le joueur ne l'allume pas.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const voiceSupported = !!SR;

let rec = null;
let on = false;
let onCommand = null;
let onStatus = null;

const WORDS = {
  gauche: 'left',
  droite: 'right', droit: 'right',
  stop: 'stop', stoppe: 'stop', arrete: 'stop', arretes: 'stop', pause: 'stop',
  monte: 'up', montes: 'up', monter: 'up', haut: 'up', grimpe: 'up',
  descends: 'down', descend: 'down', descendre: 'down', bas: 'down',
  porte: 'door',
  trappe: 'trap', trap: 'trap', trappes: 'trap',
  lance: 'throw', lances: 'throw', jette: 'throw', jettes: 'throw', lancer: 'throw',
  lumiere: 'light', lumieres: 'light', allume: 'light', allumes: 'light', allumer: 'light',
  vanne: 'valve', vannes: 'valve', eau: 'valve', robinet: 'valve',
  toboggan: 'slide', glisse: 'slide',
  dessous: 'under', escabeau: 'under', rampe: 'under',
  saute: 'jump', sautes: 'jump', sauter: 'jump', hop: 'jump', saut: 'jump',
};

// Variantes entendues par la dictée (« à gauche » collé, accents, homophones approximatifs)
const PREFIX = [['gauch', 'left'], ['agauch', 'left'], ['goch', 'left'], ['adroit', 'right'], ['droit', 'right'], ['stop', 'stop'], ['arret', 'stop'], ['mont', 'up'], ['descen', 'down'], ['desend', 'down'], ['port', 'door'], ['trap', 'trap'], ['saut', 'jump'], ['lanc', 'throw'], ['jet', 'throw'], ['lumi', 'light'], ['allum', 'light']];

export function parseWord(w) {
  const k = w.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  if (!k) return null;
  return WORDS[k] ?? PREFIX.find(([p]) => k.startsWith(p))?.[1] ?? null;
}

export function commandsIn(text) {
  return text.split(/[\s'’,.!?-]+/).map(parseWord).filter(Boolean);
}

export function bindVoice(command, status) { onCommand = command; onStatus = status; }
export function voiceOn() { return on; }

export function toggleVoice() {
  if (!voiceSupported) return false;
  if (on) stop(); else start();
  return on;
}

function start() {
  on = true;
  rec = new SR();
  rec.lang = 'fr-FR';
  rec.continuous = true;
  rec.interimResults = true; // agir sur les résultats provisoires fait gagner ~0,5 s de réaction
  // On compte les COMMANDES déjà exécutées par phrase (et pas les mots) : Safari réécrit souvent
  // la phrase provisoire, mais la suite de commandes reconnues, elle, reste stable.
  const done = new Map();
  rec.onresult = (ev) => {
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const r = ev.results[i];
      const text = r[0].transcript.trim();
      const cmds = commandsIn(text);
      const from = done.get(i) ?? 0;
      cmds.slice(from).forEach((c) => onCommand?.(c));
      done.set(i, Math.max(from, cmds.length));
      onStatus?.(`« ${text.split(/\s+/).slice(-3).join(' ')} »`);
    }
  };
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      on = false;
      onStatus?.('micro refusé : autorise-le dans les réglages');
    }
  };
  // Les navigateurs coupent l'écoute après un silence : on relance tant que le joueur n'a pas éteint.
  rec.onend = () => { if (on) setTimeout(() => { try { rec.start(); } catch { /* déjà relancé */ } }, 150); };
  try { rec.start(); onStatus?.('j’écoute : gauche, droite, monte, descends, porte, trappe, lumière, saute, lance, stop'); }
  catch { on = false; onStatus?.('vocal indisponible'); }
}

function stop() {
  on = false;
  try { rec?.stop(); } catch { /* rien */ }
  rec = null;
  onStatus?.('');
}
