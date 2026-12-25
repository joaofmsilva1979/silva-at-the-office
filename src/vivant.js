// Saison 2 « L'immeuble vit » : eau, toboggan, WC, serpillière, canapé, escabeau.
// Chaque fonction reçoit la scène Game (s). Règle : un gêneur retarde ou pousse João, il ne coûte jamais de vie.
import Phaser from 'phaser';
import { W, MIN_X, MAX_X } from './levels.js';
import { COL, FONT } from './draw.js';
import { sfx } from './sfx.js';

const SLIDE_T = 0.55; // toboggan : secondes par étage
const CELL = 20; // sol lavé : largeur d'une case
const DRY = 7; // secondes avant qu'une case sèche
const SOFA_HALF = 88;
const LADDER_HALF = 36;

const room = (s, f) => { const F = s.L.floors; return f < F.length - 1 ? F[f] - F[f + 1] : F[f - 1] - F[f]; };

export function bulle(s, x, y, text, ms = 1600) {
  const t = s.add.text(x, y, text, {
    fontFamily: FONT, fontSize: '17px', fontStyle: 'bold', color: '#3a1f2b', backgroundColor: '#fff6e6',
    padding: { x: 9, y: 5 }, align: 'center', wordWrap: { width: 220 },
  }).setOrigin(0.5, 1).setDepth(42);
  t.x = Phaser.Math.Clamp(x, MIN_X + t.width / 2 - 20, MAX_X - t.width / 2 + 20);
  s.tweens.add({ targets: t, alpha: 0, delay: ms, duration: 300, onComplete: () => t.destroy() });
  return t;
}

// Dessins livrés (public/sprites/gens_<nom>.png, 240 px de haut, planches de João découpées par tools/sprites.py).
export const DESSINS = ['dormeur', 'electricien', ...['salarie', 'menage', 'porteur1', 'porteur2', 'accueil', 'costume'].flatMap((n) => [`${n}_1`, `${n}_2`])];

export function texturesVivant(s) {
  if (s.textures.exists('f_vanne')) return;
  const g = s.make.graphics({ add: false });
  // vignettes 60 × 70 pour les fiches
  const fiche = (nom, draw) => { g.clear(); g.lineStyle(3, COL.ink, 1); draw(); g.generateTexture(nom, 60, 70); };
  fiche('f_vanne', () => roue(g, 30, 35, 20));
  fiche('f_toboggan', () => {
    g.lineStyle(13, COL.ink, 1); g.lineBetween(10, 12, 50, 56);
    g.lineStyle(8, 0x3f9bd8, 1); g.lineBetween(10, 12, 50, 56);
  });
  fiche('f_wc', () => {
    g.fillStyle(0xfff6e6, 1); g.fillRoundedRect(12, 6, 36, 60, 5); g.strokeRoundedRect(12, 6, 36, 60, 5);
    g.fillStyle(0xe0453a, 1); g.fillCircle(30, 20, 7); g.strokeCircle(30, 20, 7); g.fillStyle(COL.gold, 1); g.fillCircle(41, 40, 3);
  });
  fiche('f_mop', () => panneau(g, 30, 62));
  fiche('f_sofa', () => canape(g, 30, 52, 54));
  fiche('f_escabeau', () => escabeau(g, 30, 66, 58, 20));
  // chaussons, lancés par Eugénie comme l'espresso
  g.clear();
  g.fillStyle(COL.gold, 0.5); g.fillCircle(40, 40, 38);
  g.lineStyle(4, COL.ink, 1); g.fillStyle(0x4f8fd8, 1);
  for (const x of [12, 42]) { g.fillRoundedRect(x, 32, 26, 20, 8); g.strokeRoundedRect(x, 32, 26, 20, 8); }
  g.generateTexture('chaussons', 80, 80);
  g.destroy();
}

function roue(g, x, y, r) {
  g.lineStyle(6, COL.ink, 1); g.strokeCircle(x, y, r);
  g.lineStyle(9, COL.ink, 1); g.lineBetween(x - r, y, x + r, y); g.lineBetween(x, y - r, x, y + r);
  g.lineStyle(5, 0xe0453a, 1); g.lineBetween(x - r, y, x + r, y); g.lineBetween(x, y - r, x, y + r);
  g.lineStyle(5, 0xe0453a, 1); g.strokeCircle(x, y, r - 1);
  g.fillStyle(COL.gold, 1); g.fillCircle(x, y, 5);
}
function panneau(g, x, y) {
  g.lineStyle(3, COL.ink, 1); g.fillStyle(0xf2c230, 1);
  g.fillTriangle(x - 16, y, x + 16, y, x, y - 44); g.strokeTriangle(x - 16, y, x + 16, y, x, y - 44);
  g.fillStyle(COL.ink, 1); g.fillRect(x - 2, y - 26, 4, 13); g.fillCircle(x, y - 7, 2.5);
}
function canape(g, x, y, w) {
  g.lineStyle(3, COL.ink, 1); g.fillStyle(0xb8432a, 1);
  g.fillRoundedRect(x - w / 2, y - w * 0.36, w, w * 0.3, 7); g.strokeRoundedRect(x - w / 2, y - w * 0.36, w, w * 0.3, 7);
  g.fillStyle(0xd9652b, 1);
  g.fillRoundedRect(x - w / 2 - 3, y - w * 0.2, w + 6, w * 0.2, 6); g.strokeRoundedRect(x - w / 2 - 3, y - w * 0.2, w + 6, w * 0.2, 6);
  g.lineBetween(x, y - w * 0.2, x, y);
}
function escabeau(g, x, y, h, half) {
  const trait = (w, c) => {
    g.lineStyle(w, c, 1);
    g.lineBetween(x - half, y, x - 6, y - h); g.lineBetween(x + half, y, x + 6, y - h);
    g.lineBetween(x - 11, y - h, x + 11, y - h);
    for (const k of [0.45, 0.7]) g.lineBetween(x - half + (half - 6) * k, y - h * k, x - 2, y - h * k);
  };
  trait(8, COL.ink); trait(4, 0xc9cfdb);
}

// ---------- mise en place ----------
export function setupVivant(s) {
  const L = s.L, F = L.floors, h = 240 * s.joaoScale;
  s.slides = L.slides ?? [];
  s.slides.forEach((o) => drawSlide(s, o));
  s.slippers = false; s.slipG = null; s.water = null; s.mop = null; s.wc = null; s.sofa = null; s.ladder = null; s.cut = null; s.sleeper = null; s.lockedCup = null;
  const gens = (nom, x, f, depth = 4) => s.add.image(x, F[f] + 3, `gens_${nom}`).setOrigin(0.5, 1).setScale(s.joaoScale * 0.95).setDepth(depth);

  if (L.water && !s.lit) s.water = { floor: L.water.floor, level: 1, t: 0, g: s.add.graphics().setDepth(12) };
  if (L.lockedCup && !s.lit) {
    s.lockedCup = s.cups.find((c) => c.floor === L.lockedCup[0] && c.x === L.lockedCup[1] && !c.taken) ?? null;
    if (s.lockedCup) { s.lockedCup.locked = true; s.lockedCup.cup.setTint(0x7d8190); s.lockedCup.steam.setTint(0x7d8190); }
  }
  if (L.sleeper) {
    const o = L.sleeper, y = F[o.floor];
    const g = s.add.graphics().setDepth(2);
    g.lineStyle(3, COL.ink, 1); g.fillStyle(0xc98a55, 1);
    g.fillRect(o.x + 18, y - 42 * s.sk, 54, 7); g.strokeRect(o.x + 18, y - 42 * s.sk, 54, 7); g.lineBetween(o.x + 64, y - 36 * s.sk, o.x + 64, y);
    const img = gens('dormeur', o.x, o.floor, 3).setAngle(-8);
    const z = s.add.text(o.x, y - h - 4, 'z z z', { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#fff6e6', stroke: '#3a1f2b', strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(20);
    s.sleeper = { ...o, img, z, sway: s.tweens.add({ targets: img, angle: -14, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' }) };
  }
  if (L.wc) {
    const d = L.doors.find((o) => o.wc && o.floor === L.wc.floor);
    s.wc = { d, busy: true, t: L.wc.busy ?? 5, lights: L.doors.filter((o) => o.wc).map((o) => s.add.circle(o.x, F[o.floor] - 106, 8, 0xe0453a).setStrokeStyle(3, COL.ink).setDepth(4)) };
    if (L.wc.dog) {
      const img = s.add.image(d.x + 48, F[d.floor] + 4, 'popcorn_face').setOrigin(0.5, 1).setScale(s.joaoScale * 0.75).setDepth(3);
      s.wc.dog = img;
      s.tweens.add({ targets: img, angle: { from: -3, to: 3 }, duration: 350, yoyo: true, repeat: -1 });
    }
  }
  if (L.mop) {
    const m = L.mop;
    s.mop = { ...m, x: m.a, dir: 1, cells: new Map(), g: s.add.graphics().setDepth(5), img: gens('menage_1', m.a, m.floor), stick: s.add.graphics().setDepth(5) };
    const g = s.add.graphics().setDepth(2);
    panneau(g, m.a - 6, F[m.floor]); panneau(g, m.b + 6, F[m.floor]);
  }
  if (L.sofa) {
    const c = s.add.container(0, 0).setDepth(9).setVisible(false);
    const a = s.add.image(-62, 3, 'gens_porteur1_1').setOrigin(0.5, 1).setScale(s.joaoScale * 0.95);
    const b = s.add.image(62, 3, 'gens_porteur2_1').setOrigin(0.5, 1).setScale(s.joaoScale * 0.95).setFlipX(true);
    const g = s.add.graphics(); canape(g, 0, -h * 0.42, 104);
    c.add([a, b, g]);
    s.sofa = { floors: L.sofa.floors, i: 0, dir: 1, wait: 3, on: false, x: 0, img: c, a, b, t: 0 };
  }
  if (L.ladder) {
    const o = L.ladder, y = F[o.floor], lh = Math.min(room(s, o.floor) * 0.42, 74);
    const g = s.add.graphics().setDepth(10); escabeau(g, o.x, y, lh, 28);
    const img = gens('electricien', o.x, o.floor, 3); // debout derrière l'escabeau, à la taille des autres
    s.tweens.add({ targets: img, angle: { from: -3, to: 3 }, duration: 500, yoyo: true, repeat: -1 });
    s.ladder = { ...o, img, top: y };
  }
  s.passants = (L.passants ?? []).map((o) => ({ ...o, t: o.every * 0.4, dir: 1, img: gens(`${o.who}_1`, -60, o.floor, 0).setVisible(false) }));
  s.passants.forEach((o) => s.children.moveBelow(o.img, s.player.spr)); // derrière João, qui est à la profondeur 0
  if (L.cuts) s.cut = { ...L.cuts, t: L.cuts.every, off: 0, warned: false };
}

// ---------- toboggan ----------
function drawSlide(s, o) {
  const F = s.L.floors, y1 = F[o.top], y2 = F[o.bottom];
  const g = s.add.graphics();
  const line = (w, c, a = 1) => { g.lineStyle(w, c, a); g.lineBetween(o.x1, y1 - 4, o.x2, y2 - 8); };
  line(34, COL.ink); line(28, 0x3f9bd8); line(16, 0x7cc4ee); line(4, 0xffffff, 0.6);
  for (let f = o.bottom + 1; f < o.top; f++) {
    const x = Phaser.Math.Linear(o.x1, o.x2, (F[f] - y1) / (y2 - y1));
    g.fillStyle(0x0b0f1f, 0.35); g.fillRect(x - 24, F[f], 48, 6);
  }
  // entrée : arche rouge avec une flèche
  g.lineStyle(9, COL.ink, 1); g.strokeRoundedRect(o.x1 - 25, y1 - 56, 50, 56, 14);
  g.lineStyle(5, 0xe0453a, 1); g.strokeRoundedRect(o.x1 - 25, y1 - 56, 50, 56, 14);
  g.fillStyle(COL.gold, 1); g.fillTriangle(o.x1 - 9, y1 - 74, o.x1 + 9, y1 - 74, o.x1, y1 - 62);
  // sortie
  g.lineStyle(4, COL.ink, 1); g.fillStyle(0x3f9bd8, 1);
  const d = Math.sign(o.x2 - o.x1);
  g.fillRoundedRect(o.x2 - 18 + d * 10, y2 - 12, 42, 12, 5); g.strokeRoundedRect(o.x2 - 18 + d * 10, y2 - 12, 42, 12, 5);
}

export const slideAt = (s, p) => s.slides.find((o) => o.top === p.floor && Math.abs(p.x - o.x1) < 20);

export function enterSlide(s, p, o) {
  p.state = 'slide'; p.jump = null; p.lift = 0; p.vel = 0; p.mop = 0;
  p.dir = Math.sign(o.x2 - o.x1);
  p.sl = { o, t: 0 };
  sfx.slide();
}

export function advanceSlide(s, p, dt) {
  const { o } = p.sl, F = s.L.floors;
  p.sl.t = Math.min(1, p.sl.t + dt / (SLIDE_T * (o.top - o.bottom)));
  const k = Math.pow(p.sl.t, 1.35);
  p.x = Phaser.Math.Linear(o.x1, o.x2, k);
  p.y = Phaser.Math.Linear(F[o.top], F[o.bottom], k);
  p.spr.setTexture('joao_eureka').setFlipX(p.dir < 0).setAngle(-24 * p.dir).setPosition(p.x, p.y);
  if (p.sl.t < 1) return;
  p.floor = o.bottom; p.y = F[o.bottom]; p.state = 'walk'; p.sl = null;
  p.spr.setAngle(0).setPosition(p.x, p.y + 4);
  p.vel = p.dir * 230; // il sort lancé
  s.invuln = Math.max(s.invuln, 700);
  s.bowl = 0.5; // une demi-seconde en boule de bowling : il sonne ce qu'il percute
  sfx.kick();
  for (let i = 0; i < 9; i++) {
    const r = s.add.rectangle(p.x, p.y - 20, 12, 15, 0xfffdf6).setStrokeStyle(2, COL.ink).setDepth(9);
    s.tweens.add({ targets: r, x: p.x + p.dir * Phaser.Math.Between(0, 90), y: p.y - Phaser.Math.Between(4, 70), angle: Phaser.Math.Between(-200, 200), alpha: 0, duration: 800, onComplete: () => r.destroy() });
  }
}

// ---------- glissades : eau, sol lavé, élan du toboggan ----------
export function wetAt(s, floor, x) {
  if (s.water && s.water.level > 0.5 && s.water.floor === floor) return 'eau';
  if (s.mop && s.mop.floor === floor && (s.mop.cells.get(Math.floor(x / CELL)) ?? 0) > 0) return 'lave';
  return null;
}

// vitesse réelle de João d'après la vitesse demandée (want) et le sol
export function glide(s, p, want, dt) {
  const wet = p.jump ? null : wetAt(s, p.floor, p.x);
  p.vel ??= 0;
  const vers = (v, a) => { const d = v - p.vel; p.vel += Math.sign(d) * Math.min(Math.abs(d), a * dt); };
  if (wet === 'lave' && !s.slippers) {
    if (!p.mop && (want || Math.abs(p.vel) > 20)) { p.mop = Math.sign(want || p.vel); sfx.slip(); s.tip('mop', 'Sol mouillé : tu files jusqu’au bout ! HOP pour t’en sortir, ou attends que ça sèche.'); }
    p.vel = p.mop ? p.mop * 220 : 0;
    return p.vel;
  }
  p.mop = 0;
  if (wet === 'eau') { vers(want, want ? 480 : 281); return p.vel; }
  if (!want && Math.abs(p.vel) > 4) { vers(0, 420); return p.vel; }
  p.vel = 0;
  return want;
}

export function splash(s, p) {
  sfx.splash();
  for (let i = 0; i < 7; i++) {
    const c = s.add.circle(p.x, p.y - 10, 4, 0x8fd0f2).setDepth(13);
    s.tweens.add({ targets: c, x: p.x + Phaser.Math.Between(-40, 40), y: p.y - Phaser.Math.Between(20, 60), alpha: 0, duration: 450, onComplete: () => c.destroy() });
  }
  s.tip('eau', 'Dans l’eau, impossible de sauter ! Ferme la vanne rouge au sous-sol.');
}

export function drawValve(s) {
  const y = s.L.floors[s.sw.floor], x = s.sw.x, g = s.add.graphics().setDepth(3);
  g.lineStyle(16, COL.ink, 1); g.lineBetween(x, y - 66, x, y - 4); g.lineStyle(10, 0x8d93a6, 1); g.lineBetween(x, y - 66, x, y - 4);
  s.lever = s.add.graphics().setDepth(4).setPosition(x, y - 66);
  roue(s.lever, 0, 0, 21);
}

export function valveClosed(s) {
  s.tweens.add({ targets: s.lever, angle: 360, duration: 900, ease: 'Cubic.out' });
  if (s.water) s.tweens.add({ targets: s.water, level: 0, duration: 2000 });
  sfx.drain();
  const c = s.lockedCup;
  if (c) s.time.delayedCall(2000, () => { c.locked = false; c.cup.clearTint(); c.steam.clearTint(); sfx.bip(); });
}

// ---------- obstacles ----------
// l'escabeau arrête João et Bourrage (trop large) ; on passe dessous avec ▼
export function blockLadder(s, floor, x0, x, half = LADDER_HALF) {
  const o = s.ladder;
  if (!o || o.floor !== floor) return x;
  return x0 < o.x ? Math.min(x, o.x - half) : Math.max(x, o.x + half);
}
export const ladderSide = (s, floor, x1, x2) => !s.ladder || s.ladder.floor !== floor || (x1 < s.ladder.x) === (x2 < s.ladder.x);
export const ladderNear = (s, p) => !!s.ladder && s.ladder.floor === p.floor && Math.abs(p.x - s.ladder.x) < 58;

export function enterCrawl(s, p) {
  const d = p.x < s.ladder.x ? 1 : -1;
  p.state = 'crawl'; p.vel = 0; p.dir = d;
  p.cr = { t: 0, x0: p.x, x1: s.ladder.x + d * (LADDER_HALF + 4) };
}
export function advanceCrawl(s, p, dt) {
  const c = p.cr;
  c.t = Math.min(1, c.t + dt / 0.9);
  p.x = Phaser.Math.Linear(c.x0, c.x1, c.t);
  // à quatre pattes : le dessin couché, au ras du sol
  p.spr.setTexture(`joao_marche_${1 + (Math.floor(c.t * 8) % 6)}`).setFlipX(p.dir < 0).setAngle(p.dir * 78).setPosition(p.x - p.dir * 50 * s.joaoScale * 2, p.y - 18 * s.sk);
  if (c.t < 1) return;
  p.state = 'walk'; p.cr = null;
  p.spr.setAngle(0).setPosition(p.x, p.y + 4);
}

export function wcRefuse(s, d) {
  if (!d.wc || !s.wc?.busy) return false;
  if (!(s.wc.said > s.time.now)) {
    s.wc.said = s.time.now + 1500;
    sfx.knock();
    bulle(s, d.x, s.L.floors[d.floor] - 122, 'Occupé !', 1100);
    s.tip('wc', 'Voyant rouge : occupé. Attends le vert, ou fais le tour par les escaliers.');
  }
  return true;
}

// ---------- à chaque image ----------
export function updateVivant(s, dt) {
  const p = s.player, F = s.L.floors, on = !s.ended;
  if (s.bowl > 0) {
    s.bowl -= dt;
    for (const e of s.enemies) if (!e.out && !e.trapped && !(e.stun > 0) && e.waitFloor == null && e.state === 'walk' && e.floor === p.floor && p.state === 'walk' && Math.abs(e.x - p.x) < 40) s.stunEnemy(e);
  }
  if (s.slipG) {
    s.slipG.clear();
    if (p.state === 'walk' && on) { s.slipG.fillStyle(0x4f8fd8, 1); s.slipG.lineStyle(2, COL.ink, 1); for (const d of [-9, 9]) { s.slipG.fillEllipse(p.x + d, p.spr.y - 4, 18, 9); s.slipG.strokeEllipse(p.x + d, p.spr.y - 4, 18, 9); } }
  }
  if (s.water) updateWater(s, dt);
  if (s.sleeper && !s.sleeper.fell && on && p.state === 'walk' && p.floor === s.sleeper.floor && Math.abs(p.x - s.sleeper.x) < 26) {
    const o = s.sleeper; o.fell = true; o.sway.stop(); o.z.destroy();
    s.tweens.add({ targets: o.img, angle: -84, y: F[o.floor] - 14, duration: 380, ease: 'Bounce.out' });
    sfx.fall(); bulle(s, o.x, F[o.floor] - 70 * s.sk, 'Hein ?!');
  }
  if (s.mop) updateMop(s, dt);
  s.passants?.forEach((o) => updatePassant(s, o, dt, on));
  if (s.wc && on) updateWc(s, dt);
  if (s.sofa) updateSofa(s, dt, on);
  if (s.cut && (on || s.cut.off > 0)) updateCut(s, dt); // une coupure en cours se termine même si le niveau est fini
}

function updateWater(s, dt) {
  const w = s.water, F = s.L.floors, y = F[w.floor], g = w.g;
  w.t += dt; g.clear();
  if (w.level <= 0) {
    // il reste une flaque : on voit que l'eau est vraiment passée par là
    g.fillStyle(0x6fbfe8, 0.6); g.fillEllipse(W / 2 + 60, y + 2, 90, 9);
    if (!w.done) { w.done = true; w.g.setDepth(3); }
    s.water = null; return;
  }
  const h = 24 * w.level;
  g.fillStyle(0x4fa8e0, 0.55); g.beginPath(); g.moveTo(32, y);
  for (let x = 32; x <= W - 32; x += 12) g.lineTo(x, y - h + Math.sin(x / 22 + w.t * 3) * 3);
  g.lineTo(W - 32, y); g.closePath(); g.fillPath();
  g.lineStyle(3, 0xffffff, 0.6); g.beginPath();
  for (let x = 32; x <= W - 32; x += 12) { const yy = y - h + Math.sin(x / 22 + w.t * 3) * 3; if (x === 32) g.moveTo(x, yy); else g.lineTo(x, yy); }
  g.strokePath();
  const top = y - room(s, w.floor) + 20;
  g.fillStyle(0x8fd0f2, 0.9);
  for (let i = 0; i < 6; i++) { const k = (w.t * 0.8 + i * 0.37) % 1; g.fillEllipse(80 + i * 76, top + k * k * (y - h - top), 4, 9); }
}

// deux dessins de marche en alternance
const pas = (img, role, t) => img.setTexture(`gens_${role}_${1 + (Math.floor(t * 5) % 2)}`);

// Les passants traversent un étage derrière João, sans jamais le gêner.
// costume : les ennuis s'écartent, il en sonne un par passage. accueil : +100 à la première rencontre.
function updatePassant(s, o, dt, on) {
  const y = s.L.floors[o.floor], p = s.player;
  if (!o.on) {
    if (!on || (o.t -= dt) > 0) return;
    o.on = true; o.fait = false; o.x = o.dir > 0 ? MIN_X - 6 : MAX_X + 6; o.k = 0;
    o.img.setVisible(true).setAlpha(0).setFlipX(o.dir < 0);
    s.tweens.add({ targets: o.img, alpha: 1, duration: 250 });
  }
  o.k += dt; o.x += o.dir * 62 * dt;
  pas(o.img, o.who, o.k).setPosition(o.x, y + 3);
  const haut = y - 245 * s.joaoScale;
  if (o.who === 'costume' && !o.fait && on) {
    const e = s.enemies.find((q) => !q.out && !q.trapped && !(q.stun > 0) && q.waitFloor == null && q.state === 'walk' && q.floor === o.floor && Math.abs(q.x - o.x) < 34);
    if (e) { o.fait = true; s.stunEnemy(e, 0); bulle(s, o.x, haut, 'Pardon.', 1200); }
  }
  if (o.who === 'accueil' && !o.salut && on && p.floor === o.floor && p.state === 'walk' && Math.abs(p.x - o.x) < 40) {
    o.salut = true; s.score += 100; s.refreshHud(); sfx.bip();
    bulle(s, o.x, haut, 'Bonjour João ! +100', 1600);
  }
  if (o.dir > 0 ? o.x > MAX_X + 6 : o.x < MIN_X - 6) {
    o.on = false; o.t = o.every; o.dir = -o.dir;
    s.tweens.add({ targets: o.img, alpha: 0, duration: 200, onComplete: () => { if (!o.on) o.img.setVisible(false); } });
  }
}

function updateMop(s, dt) {
  const m = s.mop, y = s.L.floors[m.floor];
  m.x += m.dir * 34 * dt;
  if (m.x > m.b) { m.x = m.b; m.dir = -1; } else if (m.x < m.a) { m.x = m.a; m.dir = 1; }
  m.cells.set(Math.floor((m.x - m.dir * 14) / CELL), DRY);
  m.g.clear();
  for (const [c, t] of m.cells) {
    const r = t - dt;
    if (r <= 0) { m.cells.delete(c); continue; }
    m.cells.set(c, r);
    m.g.fillStyle(0x8fd8ff, Math.min(0.85, 0.2 + r / DRY)); m.g.fillRect(c * CELL, y - 4, CELL, 8);
    m.g.fillStyle(0xffffff, Math.min(0.9, r / DRY)); m.g.fillRect(c * CELL + 4, y - 3, 8, 2);
  }
  pas(m.img, 'menage', s.time.now / 2200).setPosition(m.x, y + 3).setFlipX(m.dir < 0);
  const k = Math.sin(s.time.now / 160) * 8, h = 110 * s.joaoScale;
  m.stick.clear(); m.stick.lineStyle(5, COL.ink, 1); m.stick.lineBetween(m.x + m.dir * 8, y - h, m.x + m.dir * (28 + k), y - 5);
  m.stick.lineStyle(3, 0xc98a55, 1); m.stick.lineBetween(m.x + m.dir * 8, y - h, m.x + m.dir * (28 + k), y - 5);
  m.stick.fillStyle(0xfff6e6, 1); m.stick.fillEllipse(m.x + m.dir * (30 + k), y - 4, 24, 9);
  if (!m.said && s.player.floor === m.floor && s.player.state === 'walk') { m.said = true; bulle(s, m.x, y - 245 * s.joaoScale, 'Attention, ça glisse !', 2000); }
  // Bourrage fonce sans regarder : sur le sol lavé, il s'étale
  for (const e of s.enemies) {
    if (e.def.brain !== 'rush' || !e.hunting || e.out || e.stun > 0 || e.trapped || !wetAt(s, e.floor, e.x)) continue;
    const c0 = Math.floor(e.x / CELL);
    for (let c = c0 - 2; c <= c0 + 2; c++) m.cells.delete(c);
    sfx.slip(); s.stunEnemy(e);
  }
}

function updateWc(s, dt) {
  const w = s.wc, y = s.L.floors[w.d.floor], x = w.d.x, p = s.player;
  w.t -= dt;
  if (w.t > 0) return;
  w.busy = !w.busy;
  w.t = w.busy ? 6 : 7;
  w.lights.forEach((l) => l.setFillStyle(w.busy ? 0xe0453a : 0x4cc36b));
  const img = s.add.image(x, y + 3, 'gens_salarie_1').setOrigin(0.5, 1).setScale(s.joaoScale * 0.95).setDepth(8);
  if (w.busy) {
    img.setPosition(x - 60, y + 3).setAlpha(0);
    s.tweens.add({ targets: img, x, alpha: 1, duration: 500, onComplete: () => { sfx.door(); img.destroy(); } });
    return;
  }
  sfx.flush();
  const near = p.floor === w.d.floor && p.state === 'walk' && Math.abs(p.x - x) < 64;
  const d = near ? (p.x < x ? -1 : 1) : -1;
  img.setFlipX(d < 0);
  s.tweens.add({ targets: img, x: x + d * 80, duration: 700, ease: 'Quad.out' });
  s.tweens.add({ targets: img, alpha: 0, delay: 1300, duration: 300, onComplete: () => img.destroy() });
  if (near) {
    // bousculade : João recule de quelques pas, sans perdre de vie
    p.vel = d * 290; p.jump = null; p.lift = 0; s.shove = 0.35;
    s.invuln = Math.max(s.invuln, 1000);
    sfx.bonk(); bulle(s, x, y - 122, 'Oh, pardon João !');
  } else bulle(s, x, y - 122, 'C’est libre !', 1100);
}

function updateSofa(s, dt, on) {
  const o = s.sofa, F = s.L.floors, p = s.player, f = o.floors[o.i];
  if (!o.on) {
    if (on) o.wait -= dt;
    if (o.wait <= 1.3 && !o.said) {
      o.said = true;
      bulle(s, o.dir > 0 ? MIN_X + 60 : MAX_X - 60, F[f] - 200 * s.joaoScale, 'Attention, ça passe !', 1300);
      if (p.floor === f) sfx.horn();
    }
    if (o.wait > 0) return;
    o.on = true; o.x = o.dir > 0 ? MIN_X + 40 : MAX_X - 40;
    o.img.setVisible(true).setAlpha(0);
    s.tweens.add({ targets: o.img, alpha: 1, duration: 250 });
  }
  o.t += dt; o.x += o.dir * 88 * dt;
  o.img.setPosition(o.x, F[f] + Math.abs(Math.sin(o.t * 9)) * -3);
  pas(o.a, 'porteur1', o.t); pas(o.b, 'porteur2', o.t);
  if (on && p.floor === f && p.state === 'walk' && Math.abs(p.x - o.x) < SOFA_HALF) {
    const side = p.x < o.x ? -1 : 1;
    const x = o.x + side * SOFA_HALF;
    p.x = Phaser.Math.Clamp(p.x + Phaser.Math.Clamp(x - p.x, -420 * dt, 420 * dt), MIN_X, MAX_X);
    if (p.jump) { p.jump = null; p.lift = 0; }
    p.spr.setPosition(p.x, p.y + 4);
    if (side === o.dir) { s.invuln = Math.max(s.invuln, 350); s.tip('sofa', 'Le canapé pousse tout devant lui ! Marche derrière : il sonne les ennuis à ta place.'); }
  }
  for (const e of s.enemies) if (!e.out && !e.trapped && !(e.stun > 0) && e.waitFloor == null && e.state === 'walk' && e.floor === f && Math.abs(e.x - o.x) < SOFA_HALF - 10) s.stunEnemy(e, 0);
  if (o.dir > 0 ? o.x > MAX_X - 40 : o.x < MIN_X + 40) {
    o.on = false; o.said = false; o.wait = 3.2; o.i = (o.i + 1) % o.floors.length; o.dir = -o.dir;
    s.tweens.add({ targets: o.img, alpha: 0, duration: 200, onComplete: () => { if (!o.on) o.img.setVisible(false); } });
  }
}

function updateCut(s, dt) {
  const c = s.cut;
  if (c.off > 0) {
    c.off -= dt;
    if (c.off > 0) return;
    const rt = s.darkRT;
    s.dark = null;
    s.tweens.add({ targets: rt, alpha: 0, duration: 200, onComplete: () => rt.destroy() });
    s.enemies.forEach((e) => { e.eyes?.destroy(); e.eyes = null; });
    sfx.bip();
    c.t = c.every; c.warned = false;
    return;
  }
  c.t -= dt;
  if (c.t < 1.5 && !c.warned) {
    c.warned = true;
    bulle(s, s.ladder.x, s.ladder.top - s.ladder.img.displayHeight, `Je coupe ${c.dur} secondes !`, 1300);
    sfx.tick();
  }
  if (c.t <= 0) { c.off = c.dur; s.setupDark(); sfx.cut(); }
}

// ---------- fins de niveau ----------
export function finaleVivant(s, nom) {
  const p = s.player, F = s.L.floors, sc = s.joaoScale;
  s.wc?.dog?.setVisible(false); // Popcorn est déjà dans la scène de fin
  s.sofa?.img.setVisible(false); if (s.sofa) s.sofa = null;
  s.enemies.filter((e) => !e.out && e.floor === p.floor).forEach((e) => { e.out = true; e.stars?.destroy(); s.tweens.add({ targets: e.spr, alpha: 0, duration: 400 }); });
  // sortie par l'ascenseur : João ressort devant les portes pour la scène de fin
  if (s.exit) { p.x = s.exit.x; p.spr.setPosition(p.x, F[p.floor] + 4).setDepth(11).setAlpha(1); s.exit.fam.forEach((i) => i.setVisible(false)); }
  const y = F[p.floor] + 4, side = p.x > W / 2 ? -1 : 1;
  const fam = (xs, depth = 7) => [['eugenie_0', 0.95], ['charlie_0', 0.8], ['popcorn_face', 0.9 * 240 / 150 * 0.62]].map(([k, z], i) => s.add.image(xs[i], y, k).setOrigin(0.5, 1).setScale(sc * z).setDepth(depth));
  const dit = (x, t) => s.time.delayedCall(700, () => bulle(s, x, y - 240 * sc - 12, t, 2600));
  const pop = (a) => a.forEach((img, i) => { const k = img.scale; img.setScale(0); s.tweens.add({ targets: img, scale: k, delay: 150 + i * 160, duration: 350, ease: 'Back.out' }); });
  if (nom === 'bateau') {
    const xs = [80, 150, 230].map((d) => p.x + side * d), a = fam(xs);
    pop(a);
    s.tweens.add({ targets: a[2], y: y - 26, delay: 900, duration: 240, yoyo: true, repeat: -1, ease: 'Quad.out' });
    const g = s.add.graphics().setDepth(9), bx = p.x + side * 190;
    g.fillStyle(0x6fbfe8, 0.75); g.fillEllipse(bx, y - 2, 150, 14);
    const b = s.add.graphics().setDepth(10);
    b.fillStyle(0xffffff, 1); b.lineStyle(3, COL.ink, 1);
    b.fillPoints([{ x: -20, y: -12 }, { x: 20, y: -12 }, { x: 12, y: 0 }, { x: -12, y: 0 }], true); b.strokePoints([{ x: -20, y: -12 }, { x: 20, y: -12 }, { x: 12, y: 0 }, { x: -12, y: 0 }], true);
    b.fillTriangle(-9, -12, 9, -12, 0, -30); b.strokeTriangle(-9, -12, 9, -12, 0, -30);
    b.setPosition(bx - 40, y - 4);
    s.tweens.add({ targets: b, x: bx + 40, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    dit(xs[1], 'Mon bateau flotte, Papa !');
  } else if (nom === 'toboggan') {
    const o = s.slides[0], d = Math.sign(o.x2 - o.x1);
    ['charlie_0', 'popcorn_face', 'eugenie_0'].forEach((k, i) => {
      const img = s.add.image(o.x1, F[o.top], k).setOrigin(0.5, 1).setScale(sc * [0.8, 0.89, 0.95][i]).setDepth(7).setAngle(-22 * d).setAlpha(0);
      s.tweens.add({ targets: img, alpha: 1, delay: i * 420, duration: 100 });
      s.tweens.add({ targets: img, x: o.x2, y: F[o.bottom] + 2, delay: 100 + i * 420, duration: 800, ease: 'Quad.in', onStart: () => sfx.slide(), onComplete: () => { img.setAngle(0); s.tweens.add({ targets: img, x: o.x2 + d * (130 - i * 60), duration: 300, ease: 'Quad.out' }); } });
    });
    s.time.delayedCall(1300, () => bulle(s, o.x2 + d * 70, F[o.bottom] - 210 * sc, 'Encore ! Encore !', 2200));
  } else if (nom === 'glisse') {
    const a = fam([MIN_X, MIN_X, MIN_X]);
    a.forEach((img, i) => { img.setAngle(-14); s.tweens.add({ targets: img, x: MAX_X - 20 - i * 60, delay: i * 260, duration: 900, ease: 'Cubic.out', onStart: () => sfx.slip(), onComplete: () => img.setAngle(0) }); });
    dit(W / 2, 'La patinoire du bureau !');
  } else if (nom === 'canape') {
    const cx = Phaser.Math.Clamp(p.x + side * 150, MIN_X + 90, MAX_X - 90);
    const g = s.add.graphics().setDepth(6); canape(g, 0, 0, 170); g.setPosition(cx, y - 260);
    s.tweens.add({ targets: g, y: y - 2, duration: 500, ease: 'Bounce.out' });
    const a = fam([cx - 50, cx + 4, cx + 54]); a.forEach((i) => { i.y = y - 22; }); pop(a);
    dit(cx, 'Il est bien ici, non ?');
  } else if (nom === 'electricien') {
    bulle(s, s.ladder.x, s.ladder.top - s.ladder.img.displayHeight, 'Et voilà, tout marche !', 2600);
  }
}
