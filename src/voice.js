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
};

export function parseWord(w) {
  return WORDS[w.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '')] ?? null;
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
  const done = new Map();
  rec.onresult = (ev) => {
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const words = ev.results[i][0].transcript.split(/\s+/).filter(Boolean);
      const from = done.get(i) ?? 0;
      for (let k = from; k < words.length; k++) {
        const cmd = parseWord(words[k]);
        if (cmd) { onCommand?.(cmd); onStatus?.(`🎤 « ${words[k]} »`); }
      }
      done.set(i, words.length);
    }
  };
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      on = false;
      onStatus?.('🎤 micro refusé : autorise-le dans les réglages');
    }
  };
  // Les navigateurs coupent l'écoute après un silence : on relance tant que le joueur n'a pas éteint.
  rec.onend = () => { if (on) setTimeout(() => { try { rec.start(); } catch { /* déjà relancé */ } }, 150); };
  try { rec.start(); onStatus?.('🎤 j’écoute : gauche, droite, monte, descends, porte, stop'); }
  catch { on = false; onStatus?.('🎤 vocal indisponible'); }
}

function stop() {
  on = false;
  try { rec?.stop(); } catch { /* rien */ }
  rec = null;
  onStatus?.('');
}
