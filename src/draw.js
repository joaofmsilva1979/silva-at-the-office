// Décor et objets dessinés en code, au trait épais prune comme les planches.
import Phaser from 'phaser';
import { W as GW, H as GH } from './levels.js';

export const COL = {
  ink: 0x3a1f2b,
  night1: 0x172040,
  night2: 0x2b3462,
  wall: 0xefe3cf,
  wallShade: 0xe2d2b8,
  floor: 0xb8774a,
  floorTop: 0xd39a62,
  stair: 0xc98a55,
  door: 0x6d4fa1,
  doorB: 0x2f8f83,
  cream: 0xfff6e6,
  coffee: 0x6b3b22,
  card: 0xc79a5b,
  red: 0xe0453a,
  gold: 0xf2b84b,
};
export const FONT = '"Trebuchet MS", "Avenir Next", Verdana, sans-serif';

export function makeTextures(scene) {
  if (scene.textures.exists('cup')) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });

  // tasse
  g.lineStyle(4, COL.ink);
  g.fillStyle(COL.cream);
  g.fillRoundedRect(6, 14, 26, 26, 6);
  g.strokeRoundedRect(6, 14, 26, 26, 6);
  g.strokeCircle(36, 26, 7);
  g.fillStyle(COL.coffee);
  g.fillEllipse(19, 16, 22, 7);
  g.lineStyle(3, COL.ink);
  g.strokeEllipse(19, 16, 22, 7);
  g.generateTexture('cup', 46, 44);
  g.clear();

  // vapeur
  g.lineStyle(3, 0xffffff, 0.8);
  g.beginPath();
  g.moveTo(6, 22); g.lineTo(2, 15); g.lineTo(7, 8); g.lineTo(3, 1);
  g.moveTo(16, 22); g.lineTo(12, 15); g.lineTo(17, 8); g.lineTo(13, 1);
  g.strokePath();
  g.generateTexture('steam', 20, 24);
  g.clear();

  // carton d'archives
  g.fillStyle(COL.card);
  g.lineStyle(4, COL.ink);
  g.fillRoundedRect(3, 3, 50, 40, 4);
  g.strokeRoundedRect(3, 3, 50, 40, 4);
  g.fillStyle(0xe8c48a);
  g.fillRect(22, 4, 12, 38);
  g.lineStyle(3, COL.ink);
  g.strokeRect(14, 14, 28, 12);
  g.fillStyle(COL.cream);
  g.fillRect(16, 16, 24, 8);
  g.generateTexture('box', 56, 46);
  g.clear();

  // ramette de papier (à lancer)
  g.fillStyle(0xfffdf6);
  g.lineStyle(3, COL.ink);
  g.fillRoundedRect(2, 4, 40, 22, 3);
  g.strokeRoundedRect(2, 4, 40, 22, 3);
  g.fillStyle(0x4f8fd8);
  g.fillRect(4, 11, 36, 8);
  g.lineStyle(2, COL.ink);
  g.lineBetween(4, 8, 40, 8);
  g.generateTexture('ream', 44, 30);
  g.clear();

  // cœur
  g.fillStyle(COL.red);
  g.lineStyle(3, COL.ink);
  g.fillCircle(8, 9, 6); g.fillCircle(18, 9, 6);
  g.fillTriangle(2.5, 11, 23.5, 11, 13, 23);
  g.strokeCircle(8, 9, 6); g.strokeCircle(18, 9, 6);
  g.fillCircle(8, 9, 4.5); g.fillCircle(18, 9, 4.5);
  g.generateTexture('heart', 26, 26);
  g.clear();

  // plaque de trappe (pour l'aide)
  g.fillStyle(COL.gold); g.fillRect(2, 10, 56, 9);
  g.fillStyle(COL.ink);
  for (let i = 0; i < 56; i += 12) g.fillTriangle(2 + i, 19, 8 + i, 10, 12 + i, 19);
  g.lineStyle(2, COL.ink); g.strokeRect(2, 10, 56, 9);
  g.generateTexture('trap', 60, 28);
  g.clear();

  // poteau de pompier (pour la fiche)
  g.fillStyle(0xd9a336); g.fillRect(26, 6, 8, 60);
  g.lineStyle(2, COL.ink); g.strokeRect(26, 6, 8, 60);
  g.fillStyle(0x0b0f1f); g.fillEllipse(30, 40, 34, 9);
  g.fillStyle(0xe0453a); g.fillCircle(30, 12, 7); g.strokeCircle(30, 12, 7);
  g.generateTexture('pole', 60, 70);
  g.clear();

  // corde au-dessus du trou (pour la fiche)
  g.fillStyle(0x8a5a3a); g.fillRect(4, 4, 52, 7);
  g.lineStyle(4, 0xb8864b); g.lineBetween(30, 10, 30, 44);
  g.fillStyle(0x0b0f1f); g.fillRect(14, 56, 32, 8);
  g.fillStyle(0xf2c230); g.fillRect(4, 44, 8, 20); g.fillRect(48, 44, 8, 20);
  g.fillStyle(COL.ink); g.fillRect(4, 50, 8, 5); g.fillRect(48, 50, 8, 5);
  g.generateTexture('rope', 60, 70);
  g.clear();

  // halo de la lampe (pinceau qui efface le noir) : bord doux, cœur plein
  for (let r = 100; r > 60; r -= 4) { g.fillStyle(0xffffff, 0.12); g.fillCircle(100, 100, r); }
  g.fillStyle(0xffffff, 1); g.fillCircle(100, 100, 60);
  g.generateTexture('lamp', 200, 200);
  g.clear();

  // tableau électrique (pour la fiche)
  g.fillStyle(0x8d93a6); g.fillRoundedRect(12, 8, 36, 50, 5);
  g.lineStyle(3, COL.ink); g.strokeRoundedRect(12, 8, 36, 50, 5);
  g.lineStyle(5, COL.ink); g.lineBetween(30, 24, 40, 10);
  g.fillStyle(0xe0453a); g.fillCircle(40, 10, 6);
  g.fillStyle(0xf2c230); g.fillTriangle(23, 50, 37, 50, 30, 38);
  g.generateTexture('switch', 60, 70);
  g.destroy();
}

// Une journée de bureau : chaque niveau a son heure (règle anti-monotonie, GDD §4 bis)
const SKY = {
  dawn: { top: 0x3b3f78, bottom: 0xf3a77e, city: 0x2a2c55, lit: 0.18 },
  morning: { top: 0x5fa8dc, bottom: 0xd4ecf5, city: 0x5a7391, lit: 0.04 },
  afternoon: { top: 0x7d8fc2, bottom: 0xf7b968, city: 0x6a5d78, lit: 0.08 },
  noon: { top: 0x2f8fe0, bottom: 0xc6ecff, city: 0x7d9cba, lit: 0.0 },
  evening: { top: 0x332463, bottom: 0xf0875a, city: 0x231a3f, lit: 0.45 },
  summer: { top: 0x5a4a9a, bottom: 0xffb26b, city: 0x6a4a6e, lit: 0.1 },
  spring: { top: 0x7cc0ea, bottom: 0xfbe6ee, city: 0x8a9db8, lit: 0.02 },
  blossom: { top: 0x4aa3e0, bottom: 0xffdbe6, city: 0x9aa9c4, lit: 0 },
  heat: { top: 0xf0a03c, bottom: 0xffe9a8, city: 0xb87a4a, lit: 0 },
  september: { top: 0x86b4c8, bottom: 0xffe2b0, city: 0x8a7a6a, lit: 0.03 },
  dusk: { top: 0x2c1f52, bottom: 0xd9654a, city: 0x2a1c3c, lit: 0.3 },
  fog: { top: 0x3c4a66, bottom: 0x9aa7bd, city: 0x4d5a73, lit: 0.3 },
  blackout: { top: 0x0b1029, bottom: 0x1c2550, city: 0x0a0e20, lit: 0 },
  autumn: { top: 0x6b5a8e, bottom: 0xf2a65a, city: 0x5c4560, lit: 0.12 },
  snow: { top: 0x9fb8d4, bottom: 0xeaf1f9, city: 0x7d8ca6, lit: 0.06 },
  rain: { top: 0x46536e, bottom: 0x8e9cb3, city: 0x3a4459, lit: 0.22 },
  night: { top: COL.night1, bottom: COL.night2, city: 0x10162e, lit: 0.35 },
};

export function drawBackground(scene, moon = true, time = 'night') {
  const W = GW, H = GH; // taille du monde, pas du canevas (qui est ×Z)
  const sky = SKY[time] ?? SKY.night;
  const g = scene.add.graphics();
  g.fillGradientStyle(sky.top, sky.top, sky.bottom, sky.bottom, 1);
  g.fillRect(0, 0, W, H);
  if (time === 'dawn' || time === 'evening') {
    g.fillStyle(0xffd27a, 0.55); g.fillCircle(time === 'dawn' ? 90 : W - 90, H * 0.62, 70);
  } else if (time === 'noon') {
    // plein soleil, haut dans le ciel
    g.fillStyle(0xfff6c0, 0.35); g.fillCircle(W - 120, H * 0.24, 80);
    g.fillStyle(0xfff3c4, 1); g.fillCircle(W - 120, H * 0.24, 52);
  } else if (time === 'summer') {
    // grand soleil couchant derrière la ville
    g.fillStyle(0xffd27a, 0.35); g.fillCircle(W - 120, H - 330, 90);
    g.fillStyle(0xffe09a, 1); g.fillCircle(W - 120, H - 330, 56);
  } else if (time === 'heat') {
    // canicule : soleil énorme et anneaux de chaleur
    for (const [r, a] of [[150, 0.18], [115, 0.25], [80, 1]]) { g.fillStyle(0xfff6d0, a); g.fillCircle(W / 2, H * 0.17, r); }
  } else if (time === 'blossom') {
    g.fillStyle(0xfff3c4, 0.9); g.fillCircle(W - 100, H * 0.18, 46);
  } else if (time === 'spring' || time === 'september') {
    g.fillStyle(0xfff3c4, 0.8); g.fillCircle(100, H * 0.22, 44);
  } else if (time === 'dusk') {
    g.fillStyle(0xffb070, 0.6); g.fillCircle(80, H * 0.68, 62);
  } else if (time === 'fog') {
    // réverbères qui percent la brume
    for (const lx of [40, 170, W - 150, W - 30]) {
      g.fillStyle(0xffe3a0, 0.18); g.fillCircle(lx, H - 300, 34);
      g.fillStyle(0x2a3245, 1); g.fillRect(lx - 2, H - 300, 4, 300);
      g.fillStyle(0xffe3a0, 1); g.fillCircle(lx, H - 302, 6);
    }
  } else if (time === 'blackout') {
    // panne : plus une fenêtre allumée, seulement la pleine lune et les étoiles
    const st = new Phaser.Math.RandomDataGenerator(['etoiles']);
    for (let i = 0; i < 60; i++) { g.fillStyle(0xffffff, st.realInRange(0.3, 0.9)); g.fillCircle(st.between(0, W), st.between(0, H * 0.6), st.realInRange(0.6, 1.6)); }
    g.fillStyle(0xfff1c9, 0.18); g.fillCircle(W - 110, H * 0.12, 70);
    g.fillStyle(0xfff1c9, 1); g.fillCircle(W - 110, H * 0.12, 44);
    g.fillStyle(0xe8dcb4, 1); g.fillCircle(W - 124, H * 0.12 - 10, 7); g.fillCircle(W - 98, H * 0.12 + 12, 5);
  } else if (time === 'autumn') {
    g.fillStyle(0xffc46b, 0.7); g.fillCircle(90, H * 0.55, 56);
  } else if (time === 'snow') {
    g.fillStyle(0xffffff, 0.55); g.fillCircle(W - 110, H * 0.18, 40);
  } else if (time === 'morning' || time === 'afternoon') {
    g.fillStyle(0xfff3c4, 0.8); g.fillCircle(time === 'morning' ? 110 : W - 110, H * 0.2, 46);
  }
  // ville la nuit derrière les fenêtres
  const rnd = new Phaser.Math.RandomDataGenerator(['esch']);
  for (let i = 0; i < 12; i++) {
    const w = rnd.between(40, 90), h = rnd.between(260, 700), x = rnd.between(-20, W - 40);
    g.fillStyle(sky.city, 1);
    g.fillRect(x, H - h, w, h);
    if (time === 'snow') { g.fillStyle(0xffffff, 0.95); g.fillRoundedRect(x - 3, H - h - 6, w + 6, 12, 5); }
    for (let y = H - h + 10; y < H - 10; y += 18) for (let xx = x + 8; xx < x + w - 8; xx += 14)
      if (rnd.frac() < sky.lit) { g.fillStyle(COL.gold, rnd.realInRange(0.35, 0.9)); g.fillRect(xx, y, 6, 8); }
  }
  // arbres en fleurs au printemps, dorés en septembre
  const leaf = { spring: [0xffb3d1, 0xffd3e4], blossom: [0xff9ec4, 0xffc4dc], september: [0xd98a3a, 0xe8b04a] }[time];
  if (leaf) for (const x of [16, 130, 260, 400, W - 14]) {
    g.fillStyle(0x7a5236, 1); g.fillRect(x - 5, H - 330, 10, 330);
    [[0, -350, 46], [-30, -322, 34], [30, -322, 34], [0, -308, 34]].forEach(([dx, dy, r], i) => { g.fillStyle(leaf[i % 2], 1); g.fillCircle(x + dx, H + dy, r); });
  }
  // lune (pas en jeu : elle passait derrière le bandeau)
  if (!moon) return g;
  g.fillStyle(0xfff1c9, 0.9);
  g.fillCircle(W - 70, 130, 26);
  g.fillStyle(COL.night1, 1);
  g.fillCircle(W - 58, 122, 22);
  return g;
}

export function drawBuilding(scene, L) {
  const W = GW;
  const g = scene.add.graphics();
  const F = L.floors;
  const n = F.length;
  // hauteur de chaque étage = distance au plancher du dessus (le dernier reprend celle d'en dessous)
  const room = (i) => (i < n - 1 ? F[i] - F[i + 1] : F[n - 2] - F[n - 1]);
  const x0 = 30, x1 = W - 30;
  // murs intérieurs par étage, avec grandes baies vitrées
  for (let i = 0; i < n; i++) {
    const gap = room(i), top = F[i] - gap + 18;
    g.fillStyle(COL.wall, L.time === 'night' || L.time === 'blackout' ? 0.07 : 0.16);
    g.fillRect(x0, top, x1 - x0, gap - 18);
    // la nuit, bureaux éteints : seule une lampe de bureau par étage reste allumée
    if (L.time === 'night') {
      const lx = [250, 410, 200, 330][i % 4], ly = F[i] - 70;
      g.fillStyle(0xffd98a, 0.16); g.fillTriangle(lx - 8, ly, lx + 8, ly, lx + 46, F[i]); g.fillTriangle(lx - 8, ly, lx + 46, F[i], lx - 46, F[i]);
      g.fillStyle(COL.ink, 1); g.fillRect(lx - 2, ly, 4, 70); g.fillTriangle(lx - 12, ly + 4, lx + 12, ly + 4, lx, ly - 10);
      g.fillStyle(0xffd98a, 1); g.fillCircle(lx, ly + 4, 4);
    }
    const wh = Math.max(30, Math.min(96, gap - 70));
    for (let x = 60; x < x1 - 100; x += 160) {
      g.lineStyle(3, COL.ink, 0.5);
      g.strokeRoundedRect(x, top + 24, 110, wh, 6);
      g.lineStyle(2, COL.ink, 0.35);
      g.lineBetween(x + 55, top + 24, x + 55, top + 24 + wh);
    }
  }
  // toit
  const roof = F[n - 1] - room(n - 1) + 18;
  g.fillStyle(COL.ink);
  g.fillRect(x0 - 12, roof - 14, x1 - x0 + 24, 16);
  // sols
  for (const y of F) {
    g.fillStyle(COL.floor);
    g.fillRect(x0, y, x1 - x0, 18);
    g.fillStyle(COL.floorTop);
    g.fillRect(x0, y, x1 - x0, 6);
    g.lineStyle(4, COL.ink);
    g.strokeRect(x0, y, x1 - x0, 18);
  }
  // murs latéraux
  g.fillStyle(COL.ink);
  g.fillRect(x0 - 10, roof - 2, 12, F[0] - roof + 20);
  g.fillRect(x1 - 2, roof - 2, 12, F[0] - roof + 20);
  // escaliers
  for (const s of L.stairs) drawStair(g, s.bx, F[s.from], s.tx, F[s.from + 1]);
  return g;
}

function drawStair(g, x0, y0, x1, y1) {
  const n = 10;
  const dir = Math.sign(x1 - x0);
  const sw = Math.abs(x1 - x0) / n, sh = (y0 - y1) / n;
  for (let i = 0; i < n; i++) {
    const x = dir > 0 ? x0 + i * sw : x0 - (i + 1) * sw;
    const y = y0 - (i + 1) * sh;
    g.fillStyle(COL.stair);
    g.fillRect(x, y, sw + 1, sh);
    g.fillStyle(COL.floorTop);
    g.fillRect(x, y, sw + 1, 4);
    g.lineStyle(3, COL.ink);
    g.strokeRect(x, y, sw, sh);
  }
  // rampe
  g.lineStyle(4, COL.ink);
  g.lineBetween(x0, y0 - 46, x1, y1 - 46);
  g.lineBetween(x0, y0 - 46, x0, y0);
  g.lineBetween(x1, y1 - 46, x1, y1);
}

export function drawDoor(scene, d, y) {
  // chaque paire a sa couleur : A-B violet/vert d'eau, passage secret C-D vert sapin
  const c = d.wc ? 0xe8edf2 : d.id === 'C' || d.id === 'D' ? 0x3f8f5a : d.id === 'A' ? COL.door : COL.doorB;
  const g = scene.add.graphics();
  g.fillStyle(c);
  g.lineStyle(4, COL.ink);
  g.fillRoundedRect(d.x - 26, y - 92, 52, 92, { tl: 10, tr: 10, bl: 0, br: 0 });
  g.strokeRoundedRect(d.x - 26, y - 92, 52, 92, { tl: 10, tr: 10, bl: 0, br: 0 });
  g.fillStyle(COL.cream, 0.85);
  g.fillRoundedRect(d.x - 14, y - 80, 28, 22, 4);
  g.fillStyle(COL.gold);
  g.fillCircle(d.x + 15, y - 42, 4);
  scene.add.text(d.x, y - 69, d.wc ? 'WC' : d.id, { fontFamily: FONT, fontSize: '16px', fontStyle: 'bold', color: '#3a1f2b' }).setOrigin(0.5);
  return g;
}

// Icônes dessinées au trait (pas d'emoji : rendu identique et net sur tous les téléphones)
export function drawIcon(g, type, x, y, s, color, off = false) {
  g.lineStyle(3.5 * s, color, 1);
  g.fillStyle(color, 1);
  if (type === 'home') {
    g.beginPath();
    g.moveTo(x - 11 * s, y - 1 * s); g.lineTo(x, y - 11 * s); g.lineTo(x + 11 * s, y - 1 * s);
    g.strokePath();
    g.strokeRect(x - 7 * s, y - 2 * s, 14 * s, 12 * s);
    g.fillRect(x - 2.5 * s, y + 3 * s, 5 * s, 7 * s);
  } else if (type === 'sound') {
    g.fillRect(x - 11 * s, y - 4 * s, 6 * s, 8 * s);
    g.fillTriangle(x - 6 * s, y - 4 * s, x + 2 * s, y - 10 * s, x + 2 * s, y + 10 * s);
    g.fillTriangle(x - 6 * s, y + 4 * s, x - 6 * s, y - 4 * s, x + 2 * s, y + 10 * s);
    if (!off) {
      g.beginPath(); g.arc(x + 3 * s, y, 6 * s, -0.9, 0.9); g.strokePath();
      g.beginPath(); g.arc(x + 3 * s, y, 11 * s, -0.9, 0.9); g.strokePath();
    } else {
      g.lineBetween(x + 6 * s, y - 5 * s, x + 14 * s, y + 5 * s);
      g.lineBetween(x + 14 * s, y - 5 * s, x + 6 * s, y + 5 * s);
    }
  } else if (type === 'help') {
    g.lineStyle(4 * s, color, 1);
    g.beginPath(); g.arc(x, y - 4 * s, 6.5 * s, Math.PI * 1.05, Math.PI * 0.45, false); g.strokePath();
    g.lineBetween(x + 2.4 * s, y + 2 * s, x, y + 5 * s);
    g.fillCircle(x, y + 11 * s, 2.6 * s);
  } else if (type === 'mic') {
    g.fillRoundedRect(x - 5 * s, y - 13 * s, 10 * s, 17 * s, 5 * s);
    g.beginPath(); g.arc(x, y - 2 * s, 9 * s, 0.1, Math.PI - 0.1); g.strokePath();
    g.lineBetween(x, y + 7 * s, x, y + 12 * s);
    g.lineBetween(x - 6 * s, y + 12 * s, x + 6 * s, y + 12 * s);
    if (off) { g.lineStyle(3.5 * s, 0xe0453a, 1); g.lineBetween(x - 13 * s, y - 13 * s, x + 13 * s, y + 13 * s); }
  }
}
