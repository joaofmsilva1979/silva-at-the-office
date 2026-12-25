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
  if (wantSong && !music) startMusic(wantSong);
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
  stamp() { tone({ f: 180, to: 90, dur: 0.12, type: 'square', vol: 0.16 }); noise({ dur: 0.12, from: 2000, to: 400, vol: 0.16 }); },
bark() { [0, 0.2].forEach((at) => { tone({ f: 520, to: 300, dur: 0.11, type: 'square', vol: 0.14, at }); noise({ dur: 0.08, from: 900, to: 500, vol: 0.12, at }); }); },
creak() { tone({ f: 110, to: 70, dur: 0.3, type: 'sawtooth', vol: 0.07, vib: 12 }); },
toss() { noise({ dur: 0.3, from: 600, to: 2400, vol: 0.12 }); },
  espresso() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ f, dur: 0.09, type: 'square', vol: 0.16, at: i * 0.06 })); },
  jump() { tone({ f: 330, to: 880, dur: 0.18, type: 'square', vol: 0.12 }); },
  bonk() { tone({ f: 520, to: 120, dur: 0.25, type: 'triangle', vol: 0.3 }); [1319, 1568, 1319].forEach((f, i) => tone({ f, dur: 0.07, type: 'sine', vol: 0.1, at: 0.2 + i * 0.08 })); },
  steal() { [880, 660, 440].forEach((f, i) => tone({ f, dur: 0.08, type: 'square', vol: 0.12, at: i * 0.07 })); },
  pole() { tone({ f: 1400, to: 260, dur: 0.75, type: 'sine', vol: 0.14 }); tone({ f: 120, dur: 0.12, type: 'square', vol: 0.15, at: 0.78 }); },
  copy() { for (let i = 0; i < 4; i++) tone({ f: 220 + i * 30, dur: 0.12, type: 'square', vol: 0.06, at: i * 0.15 }); tone({ f: 990, dur: 0.15, type: 'triangle', vol: 0.12, at: 0.65 }); },
  power() { tone({ f: 90, dur: 0.25, type: 'sawtooth', vol: 0.12 }); tone({ f: 880, dur: 0.12, type: 'triangle', vol: 0.16, at: 0.28 }); tone({ f: 1320, dur: 0.2, type: 'triangle', vol: 0.14, at: 0.4 }); },
  rope() { tone({ f: 520, to: 780, dur: 0.22, type: 'triangle', vol: 0.16 }); tone({ f: 780, to: 440, dur: 0.3, type: 'triangle', vol: 0.14, at: 0.25 }); },
  thunder() { noise({ dur: 1.1, from: 300, to: 60, vol: 0.22 }); },
  slide() { noise({ dur: 0.9, from: 500, to: 2600, vol: 0.12 }); tone({ f: 900, to: 260, dur: 0.9, type: 'sine', vol: 0.16 }); },
  slip() { tone({ f: 700, to: 1500, dur: 0.22, type: 'sine', vol: 0.13 }); },
  splash() { noise({ dur: 0.25, from: 1800, to: 500, vol: 0.2 }); },
  drain() { noise({ dur: 1.6, from: 1400, to: 160, vol: 0.18 }); [330, 392, 523].forEach((f, i) => tone({ f, dur: 0.12, type: 'triangle', vol: 0.18, at: 1.5 + i * 0.1 })); },
  flush() { noise({ dur: 0.8, from: 2200, to: 300, vol: 0.14 }); },
  knock() { [0, 0.14].forEach((at) => tone({ f: 190, to: 120, dur: 0.07, type: 'square', vol: 0.18, at })); },
  fall() { tone({ f: 700, to: 160, dur: 0.35, type: 'triangle', vol: 0.18 }); noise({ dur: 0.12, from: 400, to: 120, vol: 0.2, at: 0.33 }); },
  horn() { [330, 415].forEach((f) => tone({ f, dur: 0.22, type: 'square', vol: 0.08 })); },
  tick() { [0, 0.3, 0.6].forEach((at) => tone({ f: 1200, dur: 0.04, type: 'square', vol: 0.1, at })); },
  cut() { tone({ f: 400, to: 60, dur: 0.4, type: 'sawtooth', vol: 0.13 }); },
  bip() { tone({ f: 880, dur: 0.05, type: 'square', vol: 0.1 }); },
};

// ---------- musique 8-bit ----------
// Composée par le code (accords + motifs d'arpège) : rien d'emprunté. Une humeur par heure de la journée.
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
const SONGS = {
  // tempo, tonique (midi), suite d'accords (demi-tons), instrument, motifs (indices dans l'accord, -1 = silence)
  menu: { tempo: 84, key: 60, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], lead: 'triangle', pat: [[0, -1, 1, 2, 3, -1, 2, 1]] },
  dawn: { tempo: 96, key: 60, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], lead: 'triangle', pat: [[0, 1, 2, 3, 2, 1, 2, -1], [3, -1, 2, 1, 0, 1, 2, 1]] },
  morning: { tempo: 120, key: 67, chords: [[0, 4, 7], [-5, -1, 2], [-3, 0, 4], [-7, -3, 0]], lead: 'square', pat: [[0, 2, 1, 2, 3, 2, 1, 2], [3, 3, 2, -1, 1, 2, 0, -1]] },
  afternoon: { tempo: 112, key: 65, chords: [[2, 5, 9], [-5, -1, 2], [0, 4, 7], [-7, -3, 0]], lead: 'square', pat: [[0, -1, 2, 1, -1, 3, 2, -1], [1, 2, 3, 2, 1, -1, 0, -1]] },
  noon: { tempo: 126, key: 62, chords: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [7, 11, 14]], lead: 'square', pat: [[0, 1, 2, 3, 2, 1, 0, 2], [3, -1, 3, 2, 1, -1, 2, -1]] },
  concert: { tempo: 138, key: 60, chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]], lead: 'square', pat: [[0, 1, 2, 1, 3, 2, 1, 0], [2, 3, 4, 5, 4, 3, 2, 1]] },
  summer: { tempo: 112, key: 62, chords: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], lead: 'square', pat: [[0, -1, 2, 1, 0, -1, 3, -1], [2, 1, 0, -1, 1, 2, 3, -1]] },
  spring: { tempo: 116, key: 64, chords: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [-5, -1, 2]], lead: 'triangle', pat: [[0, 2, 3, 2, 1, -1, 2, 3], [3, 2, 1, 0, 1, 2, -1, 1]] },
  blossom: { tempo: 128, key: 67, chords: [[0, 4, 7], [-3, 0, 4], [2, 5, 9], [-5, -1, 2]], lead: 'square', pat: [[0, -1, 0, 2, 3, -1, 2, -1], [1, 3, 2, -1, 0, 2, 1, -1]] },
  heat: { tempo: 98, key: 60, chords: [[0, 4, 7], [-2, 2, 5], [-7, -3, 0], [0, 4, 7]], lead: 'square', pat: [[0, -1, -1, 2, 1, -1, 3, -1], [2, -1, 1, -1, 0, 1, 2, -1]] },
  september: { tempo: 134, key: 62, chords: [[0, 4, 7], [0, 4, 7], [5, 9, 12], [-5, -1, 2]], lead: 'square', pat: [[0, 0, 2, 0, 3, 0, 2, 1], [3, 2, 3, 1, 2, 1, 0, -1]] },
  dusk: { tempo: 108, key: 59, chords: [[0, 3, 7], [5, 8, 12], [-2, 2, 5], [-5, -1, 2]], lead: 'triangle', pat: [[0, 1, 2, -1, 3, 2, -1, 1], [2, -1, 3, 1, 0, -1, 1, 2]] },
  fog: { tempo: 84, key: 58, chords: [[0, 4, 7, 11], [-3, 0, 4, 7], [2, 5, 9, 12], [-5, -1, 2, 5]], lead: 'triangle', pat: [[0, -1, 2, 4, -1, 2, -1, -1], [4, -1, 2, -1, 1, -1, 0, -1]] },
  blackout: { tempo: 66, key: 60, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], lead: 'triangle', pat: [[0, -1, 2, -1, 4, -1, 2, -1], [1, -1, -1, 0, 2, -1, -1, -1]] },
  night: { tempo: 78, key: 57, chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2]], lead: 'triangle', pat: [[0, -1, 1, -1, 2, -1, 1, -1], [3, -1, 2, -1, 1, 0, -1, -1]] },
  rain: { tempo: 100, key: 62, chords: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]], lead: 'triangle', pat: [[0, 2, -1, 1, 2, -1, 3, 2], [1, -1, 0, 2, -1, 1, 0, -1]] },
  snow: { tempo: 92, key: 64, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], lead: 'triangle', pat: [[0, 1, 2, -1, 2, 1, 0, -1], [2, -1, 1, 2, 0, -1, 1, -1]] },
  autumn: { tempo: 104, key: 65, chords: [[0, 4, 7], [-3, 0, 4], [-5, -1, 2], [-7, -3, 0]], lead: 'square', pat: [[0, 2, 1, -1, 2, 3, 1, -1], [2, 1, 0, -1, 1, 2, 3, -1]] },
  evening: { tempo: 132, key: 57, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], lead: 'square', pat: [[0, 1, 2, 1, 3, 2, 1, 2], [3, 2, 3, 1, 2, 0, 1, -1]] },
};
let music = null;
let wantSong = null;
let musicRate = 1;

export function startMusic(name) {
  stopMusic();
  wantSong = name;
  if (!ctx || !SONGS[name]) return;
  music = { song: SONGS[name], step: 0, next: ctx.currentTime + 0.1 };
  music.timer = setInterval(scheduleMusic, 25);
}
export function stopMusic() {
  if (music) clearInterval(music.timer);
  music = null;
}
// pendant le double espresso la musique s'emballe
export function setMusicRate(r) { musicRate = r; }

function scheduleMusic() {
  if (!music || !ctx || ctx.state !== 'running') return;
  const s = music.song;
  const stepDur = 60 / s.tempo / 2 / musicRate; // croches
  while (music.next < ctx.currentTime + 0.15) {
    const at = Math.max(0, music.next - ctx.currentTime);
    const bar = Math.floor(music.step / 8), i = music.step % 8;
    const chord = s.chords[bar % s.chords.length];
    // au-delà de l'accord on monte d'une octave : sans ça, une note hors accord valait NaN et la musique se taisait
    const note = (n) => chord[n % chord.length] + 12 * Math.floor(n / chord.length);
    const pat = s.pat[Math.floor(bar / s.chords.length) % s.pat.length];
    const n = pat[i];
    if (n >= 0) tone({ f: midi(s.key + 12 + note(n)), dur: stepDur * 0.9, type: s.lead, vol: 0.055, at });
    if (i === 0 || i === 4) tone({ f: midi(s.key - 12 + chord[0]), dur: stepDur * 1.8, type: 'triangle', vol: 0.11, at });
    if (i === 2 || i === 6) tone({ f: midi(s.key - 12 + chord[2]), dur: stepDur * 0.8, type: 'triangle', vol: 0.07, at });
    if (i % 2 === 1) noise({ dur: 0.03, from: 6000, to: 8000, vol: 0.03, at });
    music.step += 1;
    music.next += stepDur;
  }
}
export function musicPlaying() { return music ? wantSong : null; }
