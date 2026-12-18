// Bruitages synthétisés en direct : aucun fichier son, donc rien d'emprunté.
let ctx = null;
let master = null;
let muted = localStorage.getItem('jj-muted') === '1';

// iPhone : sans « playback », le bouton silencieux coupe tout le son Web Audio (iOS 17+)
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* navigateur sans cette API */ }

export function unlockAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume();
}

// iOS met le son en pause (« interrupted ») après un appel, l'écran verrouillé ou l'app en arrière-plan :
// chaque toucher le relance.
['pointerdown', 'touchend', 'keydown'].forEach((ev) => window.addEventListener(ev, unlockAudio, { passive: true }));

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  localStorage.setItem('jj-muted', muted ? '1' : '0');
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone({ f = 440, to = null, dur = 0.12, type = 'square', vol = 0.25, at = 0, vib = 0 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  if (vib) {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 9;
    lg.gain.value = vib;
    lfo.connect(lg).connect(o.frequency);
    lfo.start(t0);
    lfo.stop(t0 + dur);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.3, from = 400, to = 2400, vol = 0.2, at = 0 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 3;
  bp.frequency.setValueAtTime(from, t0);
  bp.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(bp).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  cup(n = 0) {
    const base = 660 * Math.pow(2, (n % 8) / 12); // chaque tasse monte d'un demi-ton : la fin du niveau se sent
    tone({ f: base, dur: 0.08, type: 'square', vol: 0.18 });
    tone({ f: base * 1.5, dur: 0.14, type: 'triangle', vol: 0.22, at: 0.06 });
  },
  stairs(up = true) {
    const notes = up ? [392, 494, 587, 784] : [784, 587, 494, 392];
    notes.forEach((f, i) => tone({ f, dur: 0.07, type: 'triangle', vol: 0.15, at: i * 0.06 }));
  },
  door() { noise({ dur: 0.35, from: 300, to: 3000, vol: 0.25 }); tone({ f: 220, to: 660, dur: 0.3, type: 'sine', vol: 0.12 }); },
  kick() { tone({ f: 140, to: 620, dur: 0.28, type: 'sine', vol: 0.35, vib: 30 }); },
  ko() { tone({ f: 1400, to: 180, dur: 0.6, type: 'sine', vol: 0.25 }); noise({ dur: 0.15, from: 2000, to: 600, vol: 0.15 }); },
  hit() {
    tone({ f: 392, to: 370, dur: 0.3, type: 'triangle', vol: 0.3, vib: 12 });
    tone({ f: 330, to: 262, dur: 0.6, type: 'triangle', vol: 0.3, vib: 12, at: 0.32 });
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ f, dur: 0.16, type: 'square', vol: 0.16, at: i * 0.12 }));
    tone({ f: 1047, dur: 0.5, type: 'triangle', vol: 0.25, at: 0.5, vib: 6 });
    tone({ f: 1319, dur: 0.5, type: 'triangle', vol: 0.18, at: 0.5, vib: 6 });
  },
  start() { [392, 523, 659].forEach((f, i) => tone({ f, dur: 0.1, type: 'square', vol: 0.15, at: i * 0.08 })); },
  trapOpen() { tone({ f: 520, to: 180, dur: 0.18, type: 'square', vol: 0.18 }); noise({ dur: 0.08, from: 3000, to: 800, vol: 0.2 }); },
  trapped() { [660, 520, 390].forEach((f, i) => tone({ f, dur: 0.12, type: 'triangle', vol: 0.22, at: i * 0.09 })); },
  copier() { tone({ f: 90, to: 140, dur: 0.45, type: 'sawtooth', vol: 0.12, vib: 18 }); noise({ dur: 0.3, from: 400, to: 1200, vol: 0.1 }); },
  ding() { [1568, 2093].forEach((f, i) => tone({ f, dur: 0.09, type: 'sine', vol: 0.14, at: i * 0.07 })); },
  toss() { noise({ dur: 0.3, from: 600, to: 2400, vol: 0.12 }); },
  espresso() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ f, dur: 0.09, type: 'square', vol: 0.16, at: i * 0.06 })); },
  bip() { tone({ f: 880, dur: 0.05, type: 'square', vol: 0.1 }); },
};
