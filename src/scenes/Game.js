import Phaser from 'phaser';
import { ouvrirFiche, ficheVue, aideVue, aideOuverte } from '../aide.js';
import { LEVELS, W, H, OY, Z, SAFE, MIN_X, MAX_X } from '../levels.js';
import { sfx, isMuted, toggleMute, startMusic, stopMusic, setMusicRate } from '../sfx.js';
import { saveWin, getAssist, bumpAssist } from '../progress.js';
import { apresVictoire, ouvrirClassement } from '../classement.js';
import { voiceSupported, voiceOn, toggleVoice, bindVoice } from '../voice.js';
import { texturesVivant, setupVivant, updateVivant, finaleVivant, glide, wetAt, splash, slideAt, enterSlide, advanceSlide, blockLadder, ladderSide, ladderNear, enterCrawl, advanceCrawl, wcRefuse, drawValve, valveClosed } from '../vivant.js';
import { COL, FONT, makeTextures, drawBackground, drawBuilding, drawDoor, drawIcon } from '../draw.js';

const WALK = 150;
const STAIR_TIME = 1000;
const JUMP_T = 0.62;
const JUMP_H = 95;
const STUN = 4;
const POLE_T = 0.8; // glissade le long du poteau de pompier (s)
const ROPE_T = 1; // balancement d'un bord du trou à l'autre (s)
const ROPE_NEAR = 50; // distance à la barrière pour attraper la corde
const POLE_HIT = 120;
const LAMP_R = 80; // rond de lumière autour de João dans le noir (px)
const LAMP_MAX = 140; // à l'arrivée, le choc sonne les ennuis à cette distance
const JOAO_SCALE = 0.52;
const PAD_H = 186; // zone des boutons en bas
const TOP_Y = 158; // bas du bandeau (+ ligne « j'écoute »)

// particules légères : pétales au printemps, feuilles en automne
const PETALS = { spring: [0xffc4dc, 0xffffff, 0xff9ec4], blossom: [0xffc4dc, 0xffffff, 0xff9ec4], autumn: [0xd9652b, 0xe8a23a, 0xb8432a], dusk: [0xd9652b, 0xe8a23a, 0xb8432a] };

const ENEMY = {
  pourriel: { tex: 'pourriel_face', scale: 0.34, speed: 62, brain: 'chase', float: true },
  gobetout: { tex: 'gobetout_profil', scale: 0.36, speed: 58, brain: 'patrol' },
  dingding: { tex: 'dingding_face', scale: 0.3, speed: 100, brain: 'mimic' },
  bourrage: { tex: 'bourrage_profil', scale: 0.42, speed: 72, brain: 'rush' },
  accuse: { tex: 'accuse_profil', scale: 0.36, speed: 130, brain: 'cart' },
  pivotin: { tex: 'pivotin_face', scale: 0.4, speed: 70, brain: 'ghost' },
};

export class Game extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.levelIndex = data.level ?? 0;
    this.lives = data.lives ?? 5;
    this.score = data.score ?? 0;
    this.scoreAtStart = data.scoreAtStart ?? this.score;
    this.kept = data.kept ?? [];
    this.deaths = data.deaths ?? 0;
    this.lit = data.lit ?? false; // tableau électrique levé (garde sa valeur après une chute)
    this.darkDeaths = data.darkDeaths ?? 0;
    this.reamUsed = data.reamUsed ?? false; // ramette unique (niveau 11) déjà utilisée sur un ennui
    // une partie commence quand on part de zéro ; elle continue de niveau en niveau
    if (this.score === 0 && this.deaths === 0 && this.kept.length === 0) this.registry.set('runStart', Date.now());
  }

  create() {
    const base = LEVELS[this.levelIndex];
    // Les plans sont dessinés pour 960 de haut ; l'immeuble est étiré pour occuper tout l'espace
    // entre le bandeau (haut) et les boutons (bas), quelle que soit la forme du téléphone.
    this.topY = TOP_Y + SAFE.top;
    this.padTop = H - PAD_H - SAFE.bottom;
    const bottom = this.padTop - 34;
    const F0 = base.floors, n = F0.length;
    const gaps = F0.slice(1).map((y, i) => F0[i] - y);
    // hauteur totale du plan : étages + la pièce du dernier étage (même hauteur que celle d'en dessous)
    const span = F0[0] - F0[n - 1] + gaps[n - 2];
    this.k = Math.min((bottom - this.topY) / span, 330 / Math.max(...gaps));
    this.sk = Phaser.Math.Clamp(this.k, 0.8, 1.25);
    // le saut ne doit pas traverser le plafond quand les étages sont serrés (5 étages)
    this.jumpH = Math.min(JUMP_H * this.sk, Math.min(...gaps) * this.k * 0.55);
    this.joaoScale = JOAO_SCALE * this.sk;
    this.L = { ...base, floors: base.floors.map((y) => Math.round(bottom - (base.floors[0] - y) * this.k)) };
    const L = this.L;
    this.cameras.main.setZoom(Z).centerOn(W / 2, H / 2);
    makeTextures(this);
    texturesVivant(this);
    drawBackground(this, false, L.time);
    this.rain = null;
    if (L.time === 'rain' || L.time === 'snow' || L.time === 'autumn' || L.time === 'fog' || PETALS[L.time]) this.startRain(L.time === 'rain' ? false : L.time);
    drawBuilding(this, L);
    this.holes = L.holes ?? [];
    // la scène est réutilisée d'un niveau à l'autre : rien du noir précédent ne doit survivre
    this.dark = null; this.darkRT = null; this.diedInDark = false;
    this.sw = L.switches?.[0] ?? null;
    this.darkFloors = this.sw?.lights ?? L.cuts?.lights ?? [];
    if (this.sw) this.drawSwitch();
    this.holes.forEach((h) => this.drawHole(h));
    (L.poles ?? []).forEach((o) => this.drawPole(o));
    L.doors.forEach((d) => drawDoor(this, d, L.floors[d.floor]));
    this.exit = L.exit ? this.buildExit(L.exit) : null;
    this.exitDone = false;
    this.dog = L.dog ? { ...L.dog, state: 'wait' } : null;

    this.cups = L.cups.map(([f, x], i) => {
      const y = L.floors[f];
      const cup = this.add.image(x, y - 26, 'cup').setOrigin(0.5, 1);
      const steam = this.add.image(x - 2, y - 68, 'steam').setOrigin(0.5, 1).setAlpha(0.7);
      this.tweens.add({ targets: cup, y: y - 32, duration: 900 + i * 40, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.tweens.add({ targets: steam, y: y - 80, alpha: 0.15, duration: 1100, repeat: -1 });
      return { floor: f, x, cup, steam, taken: false };
    });
    // café caché derrière une plante : Popcorn le déniche
    if (L.hiddenCup) {
      const [f, x] = L.hiddenCup, y = L.floors[f];
      const cup = this.add.image(x, y - 26, 'cup').setOrigin(0.5, 1).setVisible(false);
      const steam = this.add.image(x - 2, y - 68, 'steam').setOrigin(0.5, 1).setAlpha(0.7).setVisible(false);
      const pl = this.add.graphics().setDepth(2);
      pl.fillStyle(0x3f8f5a, 1);
      [[-14, -58, 16], [12, -62, 15], [0, -78, 16], [-4, -50, 14], [14, -44, 12]].forEach(([dx, dy, r]) => pl.fillCircle(x + 24 + dx, y + dy, r));
      pl.fillStyle(0xb8774a, 1); pl.fillRect(x + 8, y - 34, 32, 34);
      pl.lineStyle(3, COL.ink, 1); pl.strokeRect(x + 8, y - 34, 32, 34);
      this.cups.push({ floor: f, x, cup, steam, taken: false, hidden: true });
    }
    this.taken = 0;
    this.diff = { chaseSpeed: 70, patrolSpeed: 60, keepCups: false, tips: false, ...L.difficulty };
    this.assist = getAssist();
    this.slow = 1 - 0.12 * this.assist; // jusqu'à -36 % de vitesse pour les ennuis
    this.trapTime = 5 + this.assist;
    for (const i of this.kept) {
      const c = this.cups[i];
      c.taken = true; c.cup.destroy(); c.steam.destroy();
      this.taken += 1;
    }

    this.traps = (L.traps ?? []).map((t) => ({ ...t, y: L.floors[t.floor], open: 0, g: this.add.graphics().setDepth(5) }));
    this.traps.forEach((t) => this.drawTrap(t));
    this.boxes = L.boxes.map((b) => ({
      floor: b.floor, x: b.x, vx: 0, home: b.x,
      img: this.add.image(b.x, L.floors[b.floor] + 2, 'box').setOrigin(0.5, 1),
    }));

    this.reams = (L.reams ?? []).map((r) => ({ ...r, taken: false, img: this.add.image(r.x, L.floors[r.floor] + 2, 'ream').setOrigin(0.5, 1).setDepth(3) }));
    this.onceReam = this.reams.find((r) => r.once) ?? null;
    if (this.onceReam && this.reamUsed) { this.onceReam.taken = true; this.onceReam.img.setVisible(false); }
    if (L.finale === 'poster') this.drawCopier();
    this.shots = [];
    this.carryImg = this.add.image(0, 0, 'ream').setScale(0.7).setDepth(8).setVisible(false);
    this.enemies = L.enemies.map((e) => this.spawnEnemy(e));
    this.power = 0;
    this.espresso = null;
    L.doors = [...L.doors]; // les passages secrets s'y ajoutent sans toucher au plan d'origine
    this.family = (L.family ?? []).map((f) => ({ ...f, shown: false }));
    this.halo = this.add.graphics();
    this.family.forEach((a) => (a.kind === 'window' ? this.drawWindow(a) : this.placeVisitor(a)));

    this.player = {
      floor: L.start.floor, x: L.start.x, y: L.floors[L.start.floor], dir: 1,
      state: 'walk', st: null, still: 0,
      spr: this.add.image(L.start.x, L.floors[L.start.floor] + 4, 'joao_marche_1').setOrigin(0.5, 1).setScale(this.joaoScale),
    };
    this.bowl = 0; this.shove = 0;
    setupVivant(this);
    this.walkFrame = 0;
    this.walkClock = 0;
    this.invuln = 1500 + 500 * this.assist; // départ en douceur : quelques instants sans danger
    setMusicRate(1);
    if (this.sw && this.sw.lights?.length) this.setupDark();
    startMusic(L.time ?? 'dawn');
    this.events.once('shutdown', () => stopMusic());
    this.ended = false;
    this.startedAt = this.time.now;
    this.tipBox = null;

    this.keys = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys('W,A,S,D');
    this.touch = { left: false, right: false, up: false, down: false, hop: false };
    this.voice = { move: 0, goal: null, pulse: null };
    bindVoice((c) => this.onVoice(c), (t) => this.voiceText?.setText(t));
    // le bandeau descend sous l'encoche / la Dynamic Island
    const n0 = this.children.list.length;
    this.buildHud();
    this.children.list.slice(n0).forEach((o) => { o.y += SAFE.top; });
    this.buildTouchPad();

    this.cameras.main.fadeIn(350, 23, 32, 64);
    // fiche du niveau (et « Comment jouer » au tout premier lancement) : le jeu attend « Go ! »
    this.hold = false;
    if (!aideVue() || !ficheVue(this.L.num)) this.showFiche(false);
  }

  texB64(k) { return this.textures.exists(k) ? this.textures.getBase64(k) : ''; }

  showFiche(relire) {
    if (this.hold || this.ended) return;
    this.hold = true;
    Object.keys(this.touch).forEach((k) => { this.touch[k] = false; });
    ouvrirFiche(this.L, (k) => this.texB64(k), this.sys.game.device.input.touch, () => {
      this.hold = false;
      this.actLock = true; // l'espace ou le toucher qui ferme la fiche ne fait pas sauter João
      if (!relire) this.startedAt = this.time.now; // la famille et les conseils comptent depuis « Go ! »
    }, relire);
  }

  spawnEnemy(e) {
    const def = ENEMY[e.type];
    // Accusé part d'un bout de sa tournée s'il n'a pas de position : sans ça il restait invisible (niveaux 11 et 12)
    if (def.brain === 'cart') e = { a: MIN_X + 20, b: MAX_X - 20, ...e, x: e.x ?? e.a ?? MIN_X + 20 };
    const y = this.L.floors[e.floor];
    const scale = def.scale * this.sk;
    const spr = this.add.image(e.x, y, def.tex).setOrigin(0.5, 1).setScale(scale);
    const speed = def.brain === 'chase' ? this.diff.chaseSpeed : def.brain === 'patrol' ? this.diff.patrolSpeed : def.speed;
    const sleep = def.brain === 'chase' ? (this.diff.wakeAfter ?? 0) / 1000 : 0;
    let zzz = null;
    if (sleep > 0 || e.waitFloor != null) {
      zzz = this.add.text(e.x + 30, y - 95, 'z z z', { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: '#c9cbe0' }).setOrigin(0.5).setDepth(20);
      this.tweens.add({ targets: zzz, y: y - 110, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    }
    return { ...e, home: e.x, def, speed: speed * this.slow, y, dir: 1, state: 'walk', st: null, spr, t: Math.random() * 10, out: false, sleep, zzz, scale };
  }

  // ---------- HUD ----------
  buildHud() {
    // deux lignes bien espacées : titre + boutons, puis cafés · vies · score
    const panel = this.add.graphics();
    panel.fillStyle(0x0d1226, 0.82);
    panel.fillRoundedRect(12, 10, W - 24, 122, 22);
    const titre = this.add.text(32, 44, `Niveau ${this.L.num} · ${this.L.name}`, { fontFamily: FONT, fontSize: '21px', fontStyle: 'bold', color: '#fff6e6' }).setOrigin(0, 0.5);
    for (let fs = 20; titre.width > W - 240 && fs >= 14; fs--) titre.setFontSize(fs); // laisse la place aux 3 boutons
    // boutons ronds de 50 (cible tactile Apple 44 / Google 48), 16 d'écart, icônes dessinées
    const btn = (x, type, isOff, onTap) => {
      const g = this.add.graphics();
      const paint = (off) => {
        g.clear();
        g.fillStyle(0xfff6e6, 1); g.fillCircle(x, 44, 25);
        drawIcon(g, type, x, 44, 1.1, 0x3a1f2b, off);
      };
      paint(isOff);
      this.add.zone(x, 44, 58, 58).setInteractive({ useHandCursor: true }).on('pointerdown', () => paint(onTap()));
    };
    btn(W - 48, 'sound', isMuted(), () => toggleMute());
    btn(W - 110, 'home', false, () => { if (!aideOuverte()) this.scene.start('Levels'); return false; });
    btn(W - 172, 'help', false, () => { this.showFiche(true); return false; });
    this.voiceText = this.add.text(W / 2, 146, voiceOn() ? 'j’écoute…' : '', { fontFamily: FONT, fontSize: '17px', fontStyle: 'bold', color: '#f2b84b' }).setOrigin(0.5).setDepth(60);
    this.add.image(44, 100, 'cup').setScale(0.7);
    this.cupText = this.add.text(68, 100, '', { fontFamily: FONT, fontSize: '23px', fontStyle: 'bold', color: '#f2b84b' }).setOrigin(0, 0.5);
    if (this.onceReam) {
      this.reamIcon = this.add.image(44, 134, 'ream').setScale(0.55);
      this.reamText = this.add.text(64, 134, '', { fontFamily: FONT, fontSize: '19px', fontStyle: 'bold', color: '#fff6e6' }).setOrigin(0, 0.5);
    }
    this.hearts = [];
    for (let i = 0; i < 5; i++) this.hearts.push(this.add.image(W / 2 - 76 + i * 38, 100, 'heart').setScale(1));
    this.powerBar = this.add.graphics().setDepth(61);
    this.scoreText = this.add.text(W - 34, 100, '', { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#fff6e6' }).setOrigin(1, 0.5);
    this.refreshHud();
  }

  refreshHud() {
    const stolen = this.cups.filter((c) => c.stolen).length;
    this.cupText.setText(`${this.taken}/${this.cups.length}${stolen ? ` · ${stolen} chipé${stolen > 1 ? 's' : ''}` : ''}`);
    this.hearts.forEach((h, i) => h.setAlpha(i < this.lives ? 1 : 0.18));
    this.scoreText.setText(`${this.score} pts`);
    if (this.reamText) { this.reamText.setText(this.reamUsed ? '×0' : '×1'); this.reamIcon.setAlpha(this.reamUsed ? 0.3 : 1); this.reamText.setAlpha(this.reamUsed ? 0.5 : 1); }
  }

  // Zone de commande sous l'immeuble, à portée de pouce en tenant le téléphone d'une main.
  buildTouchPad() {
    this.input.addPointer(3);
    // un toucher bref (posé puis levé entre deux images) doit compter : on le retient jusqu'à sa lecture
    this.tapped = {};
    const pad = this.add.graphics();
    pad.fillStyle(0x0d1226, 0.55);
    const py = this.padTop;
    pad.fillRoundedRect(12, py, W - 24, PAD_H - 10, 26);
    const cy = py + (PAD_H - 10) / 2;
    if (voiceSupported) this.buildMic(this.sys.game.device.input.touch ? 264 : W - 64, cy);
    if (!this.sys.game.device.input.touch) {
      this.add.text(W / 2 - 50, cy, '← → marcher · ↑ ↓ escaliers, portes\nespace : sauter\n(ou lancer la ramette)', { fontFamily: FONT, fontSize: '19px', color: '#c9cbe0', align: 'center', lineSpacing: 8 }).setOrigin(0.5);
      return;
    }
    const mk = (x, y, label, key) => {
      const c = this.add.circle(x, y, 39, 0xffffff, 0.12).setStrokeStyle(4, 0xf2b84b, 0.55).setDepth(50).setInteractive();
      this.add.text(x, y, label, { fontFamily: FONT, fontSize: '36px', color: '#fff6e6' }).setOrigin(0.5).setDepth(51);
      const on = () => { this.touch[key] = true; this.tapped[key] = true; c.setFillStyle(0xf2b84b, 0.35); };
      const off = () => { this.touch[key] = false; c.setFillStyle(0xffffff, 0.12); };
      c.on('pointerdown', on); c.on('pointerup', off); c.on('pointerout', off);
    };
    mk(70, cy, '◀', 'left'); mk(176, cy, '▶', 'right');
    mk(456, cy - 44, '▲', 'up'); mk(456, cy + 44, '▼', 'down');
    // bouton Hop : sauter, ou lancer la ramette quand João en porte une
    const hx = 354;
    const hc = this.add.circle(hx, cy, 40, 0xffffff, 0.12).setStrokeStyle(4, 0xf2b84b, 0.55).setDepth(50).setInteractive();
    this.hopLabel = this.add.text(hx, cy, 'HOP', { fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color: '#fff6e6' }).setOrigin(0.5).setDepth(51);
    const on = () => { this.touch.hop = true; this.tapped.hop = true; hc.setFillStyle(0xf2b84b, 0.35); };
    const off = () => { this.touch.hop = false; hc.setFillStyle(0xffffff, 0.12); };
    hc.on('pointerdown', on); hc.on('pointerup', off); hc.on('pointerout', off);
  }

  // Gros bouton micro au centre de la zone des pouces : visible, jamais sous l'encoche
  buildMic(x, y) {
    const g = this.add.graphics().setDepth(50);
    const ring = this.add.circle(x, y, 34).setStrokeStyle(4, 0xf2b84b, 0.8).setDepth(49).setVisible(false);
    const pulse = this.tweens.add({ targets: ring, scale: 1.35, alpha: 0, duration: 1100, repeat: -1, paused: true });
    const paint = (on) => {
      g.clear();
      g.fillStyle(on ? 0xf2b84b : 0xffffff, on ? 1 : 0.12); g.fillCircle(x, y, 32);
      g.lineStyle(4, 0xf2b84b, on ? 1 : 0.55); g.strokeCircle(x, y, 32);
      drawIcon(g, 'mic', x, y, 1.15, on ? 0x3a1f2b : 0xfff6e6, !on);
      ring.setVisible(on); on ? pulse.resume() : pulse.pause();
    };
    paint(voiceOn());
    this.add.zone(x, y, 72, 72).setInteractive({ useHandCursor: true }).setDepth(52)
      .on('pointerdown', () => { const on = toggleVoice(); sfx.bip(); paint(on); });
  }

  input4() {
    const k = this.keys, w = this.wasd, t = this.touch, v = this.voice;
    const pulse = v.pulse;
    v.pulse = null;
    const tp = this.tapped ?? {};
    this.tapped = {};
    const inp = {
      left: k.left.isDown || w.A.isDown || t.left || v.move < 0,
      right: k.right.isDown || w.D.isDown || t.right || v.move > 0,
      up: k.up.isDown || w.W.isDown || t.up || tp.up || pulse === 'up',
      down: k.down.isDown || w.S.isDown || t.down || tp.down || pulse === 'down',
      // bouton Hop, espace ou « saute » : João saute, ou lance sa ramette s'il en porte une
      act: k.space.isDown || Phaser.Input.Keyboard.JustDown(k.space) || t.hop || tp.hop || pulse === 'jump',
      throw: pulse === 'throw',
    };
    // le verrou n'empêche que la répétition d'un bouton tenu : dès qu'il est lâché (même en l'air), le prochain appui compte
    if (!inp.act && !inp.throw) this.actLock = false;
    return inp;
  }

  // ---------- voix ----------
  // La voix a ~0,5 s de retard : « monte » et « descends » emmènent João jusqu'à l'escalier
  // ou la porte la plus proche au lieu d'exiger d'être pile devant.
  onVoice(cmd) {
    const v = this.voice;
    if (cmd === 'left' || cmd === 'right') { v.goal = null; v.move = cmd === 'left' ? -1 : 1; }
    else if (cmd === 'stop') { v.goal = null; v.move = 0; }
    else if (cmd === 'jump' || cmd === 'throw') v.pulse = cmd;
    else v.goal = cmd;
  }

  voiceTarget(goal) {
    const p = this.player, L = this.L;
    const opts = [];
    const doorTo = (d) => L.doors.find((o) => o.id === d.to);
    if (this.sw && !this.lit && this.sw.floor === p.floor && (goal === 'up' || goal === (this.sw.kind === 'vanne' ? 'valve' : 'light'))) opts.push({ x: this.sw.x, key: 'up' });
    if (goal === 'up') {
      L.stairs.filter((s) => s.from === p.floor).forEach((s) => opts.push({ x: s.bx, key: 'up' }));
      L.doors.filter((d) => d.floor === p.floor && doorTo(d).floor > p.floor).forEach((d) => opts.push({ x: d.x, key: 'up' }));
      if (this.exit?.open && this.exit.floor === p.floor) opts.push({ x: this.exit.x, key: 'up' });
    } else if (goal === 'down') {
      L.stairs.filter((s) => s.from + 1 === p.floor).forEach((s) => opts.push({ x: s.tx, key: 'down' }));
      (L.poles ?? []).filter((o) => o.top === p.floor).forEach((o) => opts.push({ x: o.x, key: 'down' }));
      this.slides.filter((o) => o.top === p.floor).forEach((o) => opts.push({ x: o.x1, key: 'down' }));
      L.doors.filter((d) => d.floor === p.floor && doorTo(d).floor < p.floor).forEach((d) => opts.push({ x: d.x, key: 'down' }));
    } else if (goal === 'slide') {
      this.slides.filter((o) => o.top === p.floor).forEach((o) => opts.push({ x: o.x1, key: 'down' }));
    } else if (goal === 'under' && this.ladder?.floor === p.floor) {
      opts.push({ x: this.ladder.x + (p.x < this.ladder.x ? -40 : 40), key: 'down' });
    } else if (goal === 'trap') {
      this.traps.filter((t) => t.floor === p.floor).forEach((t) => opts.push({ x: t.x, key: 'down' }));
    } else if (goal === 'door') {
      L.doors.filter((d) => d.floor === p.floor).forEach((d) => opts.push({ x: d.x, key: doorTo(d).floor > p.floor ? 'up' : 'down' }));
    }
    const ok = opts.filter((o) => this.sameSide(p.floor, p.x, o.x) && ladderSide(this, p.floor, p.x, o.x));
    ok.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
    return ok[0] ?? null;
  }

  steerVoice() {
    const v = this.voice, p = this.player;
    // ne s'arrêter que si João avance DANS le mur : sinon « gauche » après « droite » restait sans effet
    if ((v.move < 0 && p.x <= MIN_X + 1) || (v.move > 0 && p.x >= MAX_X - 1)) v.move = 0;
    if (!v.goal) return;
    const t = this.voiceTarget(v.goal);
    if (!t) { v.goal = null; v.move = 0; this.voiceText?.setText('rien par ici'); return; }
    const dx = t.x - p.x;
    // arrivé : la touche peut encore être tenue, le verrou ne doit pas bloquer la porte
    if (Math.abs(dx) < 8) { v.move = 0; v.pulse = t.key; v.goal = null; this.doorLock = false; }
    else v.move = Math.sign(dx);
  }

  // ---------- boucle ----------
  update(_, dtMs) {
    if (this.hold) return; // fiche ouverte : tout attend
    const dt = Math.min(dtMs, 50) / 1000;
    if (this.invuln > 0) {
      this.invuln -= dtMs;
      this.player.spr.setAlpha(this.invuln > 0 && Math.floor(this.invuln / 120) % 2 ? 0.45 : 1);
    }
    if (!this.ended) this.updatePlayer(dt);
    updateVivant(this, dt);
    this.updateBoxes(dt);
    this.updateShots(dt);
    this.updateRain(dt);
    const hop = this.player.carry && !(this.player.carry.once && this.player.state === 'walk' && this.ropeNear(this.player)) ? 'LANCE' : this.onceReamNear(this.player) ? 'PRENDS' : this.player.state === 'walk' && this.ropeNear(this.player) ? 'CORDE' : 'HOP';
    if (this.hopLabel && this.hopLabel.text !== hop) this.hopLabel.setText(hop).setFontSize(hop === 'HOP' ? 24 : 19);
    if (hop === 'CORDE') this.tip('rope', 'Près du trou, HOP devient CORDE : João se balance de l’autre côté.');
    if (this.player.carry) this.carryImg.setPosition(this.player.x, this.player.spr.y - 240 * this.joaoScale - 16);
    this.enemies.forEach((e) => this.updateEnemy(e, dt));
    if (!this.ended) this.checkPickups();
    if (!this.ended) this.updateFamily();
    if (!this.ended && this.dog) this.updateDog();
    if (this.dark) this.updateDark();
    this.updatePower(dtMs / 1000);
    this.updateTraps(dt);
    if (!this.ended && (this.diff.tips || this.exit || this.dog || this.traps.length || this.family.length || this.deaths || this.enemies.some((e) => e.def.brain === 'rush'))) this.checkTips();
    if (!this.ended && this.invuln <= 0) this.checkHits();
  }

  updatePlayer(dt) {
    if (this.player.state === 'walk') this.steerVoice();
    const p = this.player, L = this.L, inp = this.input4();
    this.playerVx = 0;
    if (p.state === 'pole') return this.advancePole(p, dt);
    if (p.state === 'rope') return this.advanceRope(p, dt);
    if (p.state === 'slide') return advanceSlide(this, p, dt);
    if (p.state === 'crawl') return advanceCrawl(this, p, dt);
    if (p.state === 'stairs') {
      this.advanceStairs(p, dt, STAIR_TIME);
      this.animateWalk(dt, true);
    } else if (p.state === 'walk') {
      if (inp.up && this.exit?.open && p.floor === this.exit.floor && Math.abs(p.x - this.exit.x) < 30) return this.enterExit();
      let vx = 0;
      const walk = this.power > 0 ? WALK * 1.5 : WALK;
      if (inp.left) vx = -walk;
      if (inp.right) vx = walk;
      const want = this.shove > 0 ? 0 : vx;
      this.shove -= dt;
      vx = glide(this, p, want, dt);
      if (vx) {
        p.dir = Math.sign(want || vx);
        const x0 = p.x;
        p.x = blockLadder(this, p.floor, x0, this.blockHole(p.floor, x0, Phaser.Math.Clamp(p.x + vx * dt, MIN_X, MAX_X)));
        if (p.x === x0) { p.vel = 0; p.mop = 0; }
        if (p.x !== x0) this.playerVx = Math.sign(vx);
        this.tryKick(p);
      }
      if (p.jump) {
        p.jump.t += dt;
        const k = Math.min(1, p.jump.t / JUMP_T);
        p.lift = Math.sin(k * Math.PI) * this.jumpH;
        p.spr.setTexture('joao_eureka').setFlipX(p.dir < 0);
        // appui juste avant l'atterrissage : retenu, João repart dès qu'il touche le sol
        if (inp.act && !this.actLock && p.jump.t > JUMP_T - 0.3) { this.actLock = true; p.jumpQueued = true; }
        if (k >= 1) {
          p.jump = null; p.lift = 0; this.land(p);
          if (p.jumpQueued) { p.jumpQueued = false; (this.tapped ??= {}).hop = true; }
        }
        p.spr.setPosition(p.x, p.y + 4 - p.lift);
        return;
      }
      this.animateWalk(dt, !!vx);

      const s = inp.up
        ? L.stairs.find((s) => s.from === p.floor && Math.abs(p.x - s.bx) < 20)
        : inp.down ? L.stairs.find((s) => s.from + 1 === p.floor && Math.abs(p.x - s.tx) < 20) : null;
      const nearDoor = L.doors.some((d) => d.floor === p.floor && Math.abs(p.x - d.x) < 22);
      if ((inp.up || inp.down) && !s && !this.doorLock && this.sw && !this.lit && this.sw.floor === p.floor && Math.abs(p.x - this.sw.x) < 30) {
        this.doorLock = true; this.voice.goal = null; this.voice.move = 0;
        this.lightsOn(); return;
      }
      if (inp.down && !this.doorLock && ladderNear(this, p)) { this.doorLock = true; this.voice.goal = null; this.voice.move = 0; return enterCrawl(this, p); }
      const slide = !s && inp.down && !this.doorLock ? slideAt(this, p) : null;
      if (slide) { this.doorLock = true; this.voice.goal = null; this.voice.move = 0; return enterSlide(this, p, slide); }
      const nearTrap = this.traps.some((t) => t.floor === p.floor && Math.abs(p.x - t.x) < 30);
      const pole = !s && inp.down && !this.doorLock ? (L.poles ?? []).find((o) => o.top === p.floor && Math.abs(p.x - o.x) < 20) : null;
      // ▲ au pied du poteau : on ne remonte pas par là
      if (inp.up && (L.poles ?? []).some((o) => o.bottom === p.floor && Math.abs(p.x - o.x) < 40)) {
        const up = this.voiceTarget('up');
        if (!up || Math.abs(up.x - p.x) >= 100) this.tip('pole_up', 'On ne remonte pas un poteau ! Prends l’escalier.');
      }
      // ▲ ou ▼ à moins de 100 px d'un escalier, d'une porte ou de l'ascenseur : João y va tout seul
      // et le prend, exactement comme avec la voix (« monte », « descends »)
      if (!s && !pole && !nearDoor && !this.doorLock && !this.voice.goal && (inp.up || (inp.down && !nearTrap))) {
        const goal = inp.up ? 'up' : 'down';
        const t = this.voiceTarget(goal);
        // le tableau (ou la sono) : ▲ y mène de n'importe où sur son étage (João signalait « ne réagit pas » de loin)
        const toSwitch = t && this.sw && !this.lit && goal === 'up' && t.x === this.sw.x;
        if (t && (Math.abs(t.x - p.x) < 100 || toSwitch)) { this.voice.goal = goal; this.doorLock = true; return; }
      }
      // Hop est un bouton à part : ▲▼ ne servent qu'aux escaliers, portes, trappes et à l'ascenseur
      if (!this.actLock && (inp.act || (inp.throw && p.carry))) {
        this.actLock = true;
        // la dernière ramette en main ne doit pas empêcher de prendre la corde (niveau 12)
        const ropeFirst = p.carry?.once && this.ropeNear(p);
        if (p.carry && !ropeFirst) { this.throwReam(p); return; }
        const once = this.onceReamNear(p);
        if (once) { this.pickReam(p, once); return; }
        const hole = this.ropeNear(p);
        if (hole) { this.voice.goal = null; this.voice.move = 0; return this.enterRope(p, hole); }
        if (wetAt(this, p.floor, p.x) === 'eau') { splash(this, p); return; }
        p.jump = { t: 0 };
        sfx.jump();
        this.tip('jump', 'Hop ! Retombe sur un ennui : il est sonné 4 s.');
        return;
      }
      if (!inp.act && !inp.throw) this.actLock = false;
      const trap = !s && inp.down && !this.doorLock && this.traps.find((t) => t.floor === p.floor && Math.abs(p.x - t.x) < 30);
      if (pole) {
        this.doorLock = true;
        this.voice.goal = null; this.voice.move = 0;
        return this.enterPole(p, pole);
      }
      if (s) {
        // la touche gardée après l'escalier ne doit ni faire sauter ni lancer la ramette
        this.doorLock = true;
        this.voice.goal = null; this.voice.move = 0;
        this.enterStairs(p, s, inp.up);
        sfx.stairs(inp.up);
      } else if (trap) {
        if (trap.open <= 0) this.openTrap(trap);
        this.doorLock = true;
      } else if (!(inp.up || inp.down)) {
        this.doorLock = false;
      } else if (!this.doorLock) {
        // sans ce verrou, garder ↑ appuyé renverrait João de porte en porte en boucle
        const d = L.doors.find((d) => d.floor === p.floor && Math.abs(p.x - d.x) < 22);
        if (d && wcRefuse(this, d)) this.doorLock = true;
        else if (d) this.useDoor(p, d);
      }
    }
    p.spr.setPosition(p.x, p.y + 4);
  }

  animateWalk(dt, moving) {
    const p = this.player;
    if (moving) {
      p.still = 0;
      this.walkClock += dt;
      if (this.walkClock > 0.085) { this.walkClock = 0; this.walkFrame = (this.walkFrame + 1) % 6; }
      p.spr.setTexture(`joao_marche_${this.walkFrame + 1}`).setFlipX(p.dir < 0);
    } else {
      p.still += dt;
      if (p.still > 0.7) p.spr.setTexture('joao_neutre').setFlipX(false);
      else p.spr.setTexture('joao_marche_1').setFlipX(p.dir < 0);
    }
  }

  enterStairs(ent, s, up) {
    const F = this.L.floors;
    const a = up ? { x: s.bx, y: F[s.from] } : { x: s.tx, y: F[s.from + 1] };
    const b = up ? { x: s.tx, y: F[s.from + 1] } : { x: s.bx, y: F[s.from] };
    ent.state = 'stairs'; ent.vel = 0; ent.mop = 0;
    ent.st = { a, b, t: 0, toFloor: up ? s.from + 1 : s.from };
    ent.dir = Math.sign(b.x - a.x);
  }

  // ---------- poteau de pompier (aller simple, du haut vers le bas) ----------
  drawPole(o) {
    const F = this.L.floors;
    const room = F[o.top] - (F[o.top + 1] ?? F[o.top] - (F[o.top - 1] - F[o.top]));
    const g = this.add.graphics();
    for (let f = o.bottom + 1; f <= o.top; f++) { g.fillStyle(0x0b0f1f, 1); g.fillEllipse(o.x, F[f] + 5, 30, 9); }
    g.fillStyle(0xd9a336, 1); g.fillRect(o.x - 4, F[o.top] - room + 20, 8, F[o.bottom] - F[o.top] + room - 20);
    g.fillStyle(0xfff0b8, 0.8); g.fillRect(o.x - 2, F[o.top] - room + 20, 2, F[o.bottom] - F[o.top] + room - 20);
    g.lineStyle(2, COL.ink, 1); g.strokeRect(o.x - 4, F[o.top] - room + 20, 8, F[o.bottom] - F[o.top] + room - 20);
    // plaque rouge en haut, pour le repérer
    g.fillStyle(0xe0453a, 1); g.fillCircle(o.x, F[o.top] - room + 34, 9); g.lineStyle(3, COL.ink, 1); g.strokeCircle(o.x, F[o.top] - room + 34, 9);
  }

  // ---------- fin de la saison 1 : le concert (niveau 12) ----------
  concert() {
    const F = this.L.floors, top = F.length - 1, y = F[top], sk = this.sk;
    startMusic('concert');
    const g = this.add.graphics().setDepth(6);
    g.fillStyle(0x3a1f2b, 1); g.fillRect(170, y - 12, 200, 12);
    g.lineStyle(3, COL.ink, 1); g.strokeRect(170, y - 12, 200, 12);
    for (const sx of [150, 390]) { g.fillStyle(0x222633, 1); g.fillRect(sx - 14, y - 70, 28, 70); g.fillStyle(0x555b70, 1); g.fillCircle(sx, y - 48, 9); g.fillCircle(sx, y - 20, 9); }
    // João sur scène, guitare en main
    const p = this.player;
    p.spr.setTexture('joao_eureka').setFlipX(false).setAlpha(1).setPosition(270, y - 12).setDepth(8);
    this.carryImg?.setVisible(false);
    const gt = this.add.graphics().setDepth(9);
    gt.fillStyle(0xc8743a, 1); gt.fillEllipse(282, y - 70 * sk, 30, 38); gt.lineStyle(2, COL.ink, 1); gt.strokeEllipse(282, y - 70 * sk, 30, 38);
    gt.fillStyle(0x3a1f2b, 1); gt.fillCircle(282, y - 70 * sk, 5); gt.fillRect(278, y - 130 * sk, 6, 50);
    this.tweens.add({ targets: [p.spr, gt], y: '-=6', duration: 260, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // la famille danse devant la scène
    [['eugenie_0', 0.95, 110], ['charlie_0', 0.8, 430], ['popcorn_face', 0.9 * 240 / 150 * 0.62, 470]].forEach(([k, s, x], i) => {
      const img = this.add.image(x, y + 2, k).setOrigin(0.5, 1).setScale(this.joaoScale * s).setDepth(7);
      this.tweens.add({ targets: img, y: y - 10, angle: { from: -6, to: 6 }, duration: 320 + i * 40, yoyo: true, repeat: -1 });
    });
    // les ennuis aussi : réconciliation, tout le monde danse à l'étage du dessous
    this.enemies.forEach((e) => { e.spr.setVisible(false); e.zzz?.destroy(); e.eyes?.destroy(); e.out = true; });
    const fy = F[top - 1];
    ['gobetout', 'bourrage', 'pourriel', 'dingding', 'accuse', 'pivotin'].forEach((t, i) => {
      const def = ENEMY[t];
      const img = this.add.image(80 + i * 76, fy + 2, def.tex).setOrigin(0.5, 1).setScale(def.scale * sk).setDepth(7);
      this.tweens.add({ targets: img, y: fy - 12, angle: { from: -10, to: 10 }, delay: 300 + i * 120, duration: 300 + (i % 3) * 60, yoyo: true, repeat: -1 });
    });
    // notes de musique
    this.time.addEvent({ delay: 280, repeat: 18, callback: () => {
      const n = this.add.text(270 + Phaser.Math.Between(-30, 40), y - 140 * sk, Phaser.Utils.Array.GetRandom(['♪', '♫', '♬']), { fontFamily: FONT, fontSize: '26px', color: '#f2b84b' }).setDepth(43);
      this.tweens.add({ targets: n, y: n.y - 70, x: n.x + Phaser.Math.Between(-30, 30), alpha: 0, duration: 1200, onComplete: () => n.destroy() });
    } });
    // sono branchée : guirlande et feu d'artifice
    if (this.lit) {
      const cols = [0xe0453a, 0xf2b84b, 0x5fbf6a, 0x4f8fd8];
      const gy = y - (F[top - 1] - y) + 18;
      for (let x = 40, i = 0; x <= W - 40; x += 26, i++) {
        const b = this.add.circle(x, gy + Math.sin(x / 40) * 5, 4, cols[i % 4]).setDepth(41);
        this.tweens.add({ targets: b, alpha: 0.3, duration: 300, yoyo: true, repeat: -1, delay: i * 50 });
      }
      this.time.addEvent({ delay: 650, repeat: 6, callback: () => {
        const cx = Phaser.Math.Between(80, W - 80), cy = gy + Phaser.Math.Between(20, 60), c = Phaser.Utils.Array.GetRandom(cols);
        sfx.bip?.();
        for (let k = 0; k < 12; k++) {
          const s = this.add.circle(cx, cy, 3, c).setDepth(44), a = (k / 12) * Math.PI * 2;
          this.tweens.add({ targets: s, x: cx + Math.cos(a) * 44, y: cy + Math.sin(a) * 44, alpha: 0, duration: 700, onComplete: () => s.destroy() });
        }
      } });
    }
    // fin de la saison 1
    this.time.delayedCall(2600, () => {
      const box = this.add.container(W / 2, this.topY + 470).setDepth(45).setAlpha(0);
      const bg = this.add.rectangle(0, 0, 420, 150, 0xfff6e6).setStrokeStyle(5, COL.gold);
      const t1 = this.add.text(0, -36, 'Fin de la saison 1', { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: '#3a1f2b' }).setOrigin(0.5);
      const t2 = this.add.text(0, 10, 'Merci d’avoir joué !', { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: '#b8774a' }).setOrigin(0.5);
      const t3 = this.add.text(0, 44, 'La saison 2 commence !', { fontFamily: FONT, fontSize: '18px', color: '#3a1f2b' }).setOrigin(0.5);
      box.add([bg, t1, t2, t3]);
      this.tweens.add({ targets: box, alpha: 1, scale: { from: 0.6, to: 1 }, duration: 500, ease: 'Back.out' });
    });
  }

  // ---------- photocopieuse et affiche du concert (niveau 11) ----------
  drawCopier() {
    const y = this.L.floors[0], x = 80;
    const g = this.add.graphics().setDepth(3);
    g.lineStyle(3, COL.ink, 1);
    g.fillStyle(0xcfd4de, 1); g.fillRoundedRect(x - 30, y - 64, 60, 64, 6); g.strokeRoundedRect(x - 30, y - 64, 60, 64, 6);
    g.fillStyle(0x8d93a6, 1); g.fillRect(x - 34, y - 72, 68, 10); g.strokeRect(x - 34, y - 72, 68, 10);
    g.fillStyle(0x5fbf6a, 1); g.fillCircle(x + 18, y - 50, 4);
    g.fillStyle(0xffffff, 1); g.fillRect(x - 20, y - 30, 40, 6); g.strokeRect(x - 20, y - 30, 40, 6);
    this.copierX = x;
  }

  poster() {
    const y = this.L.floors[0], x = this.copierX ?? 80;
    sfx.copy?.();
    // si la ramette n'a pas servi, c'est elle qui part dans la photocopieuse
    const r = this.onceReam;
    if (r && !this.reamUsed) {
      const src = this.player.carry === r ? this.carryImg : r.img;
      const img = this.add.image(src.visible ? src.x : x + 60, src.visible ? src.y : y - 80, 'ream').setDepth(30);
      src.setVisible(false);
      this.tweens.add({ targets: img, x, y: y - 74, scale: 0.5, duration: 600, ease: 'Quad.in', onComplete: () => img.destroy() });
    }
    const sheet = this.add.container(x, y - 30).setDepth(43).setScale(0.15);
    const bg = this.add.rectangle(0, 0, 260, 180, 0xfff6e6).setStrokeStyle(4, COL.ink);
    const t1 = this.add.text(0, -54, '★ CONCERT ★', { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: '#e0453a' }).setOrigin(0.5);
    const t2 = this.add.text(0, 2, 'Demain soir\nsur le toit !', { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#172040', align: 'center' }).setOrigin(0.5);
    const t3 = this.add.text(0, 62, '♪ ♫ ♪', { fontFamily: FONT, fontSize: '22px', color: '#f2b84b' }).setOrigin(0.5);
    sheet.add([bg, t1, t2, t3]);
    this.tweens.add({ targets: sheet, delay: 700, x: W / 2, y: this.topY + 300, scale: 1, angle: { from: -30, to: -4 }, duration: 900, ease: 'Back.out' });
    this.tweens.add({ targets: sheet, delay: 1700, angle: 4, duration: 700, yoyo: true, repeat: 2, ease: 'Sine.inOut' });
    [['eugenie_0', 0.95, 200], ['charlie_0', 0.8, 250], ['popcorn_face', 0.9 * 240 / 150 * 0.62, 295]].forEach(([k, s, px], i) => {
      const img = this.add.image(px, y + 2, k).setOrigin(0.5, 1).setScale(this.joaoScale * s).setDepth(7).setAlpha(0);
      this.tweens.add({ targets: img, alpha: 1, delay: 300 + i * 150, duration: 250 });
    });
  }

  // ---------- panne de courant + tableau électrique (niveau 10) ----------
  // sw = { floor, x, lights: [étages noirs] } ; le noir garde un rond de lumière autour de João
  drawSwitch() {
    if (this.sw.kind === 'vanne') return drawValve(this);
    const sw = this.sw, y = this.L.floors[sw.floor];
    const g = this.add.graphics().setDepth(3);
    g.fillStyle(0x8d93a6, 1); g.lineStyle(3, COL.ink, 1);
    g.fillRoundedRect(sw.x - 18, y - 92, 36, 46, 5); g.strokeRoundedRect(sw.x - 18, y - 92, 36, 46, 5);
    g.fillStyle(0xf2c230, 1); g.fillTriangle(sw.x - 7, y - 54, sw.x + 7, y - 54, sw.x, y - 66);
    g.lineStyle(2, COL.ink, 0.6); g.lineBetween(sw.x, y - 46, sw.x, y - 20);
    this.lever = this.add.graphics().setDepth(4);
    this.drawLever(this.lit);
  }

  drawLever(up) {
    const sw = this.sw, y = this.L.floors[sw.floor], g = this.lever;
    g.clear();
    g.lineStyle(5, COL.ink, 1); g.lineBetween(sw.x, y - 76, sw.x + 10, up ? y - 92 : y - 60);
    g.fillStyle(0xe0453a, 1); g.fillCircle(sw.x + 10, up ? y - 92 : y - 60, 6);
  }

  setupDark() {
    if (this.lit) return;
    const F = this.L.floors, top = Math.max(...this.darkFloors), low = Math.min(...this.darkFloors);
    const room = (i) => (i < F.length - 1 ? F[i] - F[i + 1] : F[i - 1] - F[i]);
    this.dark = { y0: F[top] - room(top) - 24, y1: F[low] + 6 };
    this.lampR = Math.min(LAMP_MAX, LAMP_R + 20 * this.darkDeaths);
    this.darkRT = this.add.renderTexture(0, 0, W, H).setOrigin(0, 0).setDepth(25);
    this.lampBrush = this.make.image({ key: 'lamp', add: false }).setScale(this.lampR / 62);
    // la vapeur des tasses brille dans le noir
    this.cups.filter((c) => !c.taken && this.darkFloors.includes(c.floor)).forEach((c) => c.steam.setDepth(26));
    this.updateDark();
  }

  updateDark() {
    const p = this.player, d = this.dark, rt = this.darkRT;
    const head = p.y - 120 * this.joaoScale;
    rt.clear();
    rt.fill(0x05070f, 0.93, 18, d.y0, W - 36, d.y1 - d.y0);
    const inDark = this.darkFloors.includes(p.floor) || (p.state === 'stairs' && this.darkFloors.includes(p.st.toFloor));
    if (inDark) {
      rt.erase(this.lampBrush, p.x, head);
      // la lampe n'éclaire pas à travers le plancher : on rebouche le noir au-dessus et au-dessous de l'étage de João
      if (p.state !== 'stairs' && p.state !== 'slide' && p.state !== 'pole') {
        const F = this.L.floors, f = p.floor, top = F[f] - (f < F.length - 1 ? F[f] - F[f + 1] : F[f - 1] - F[f]) + 18;
        if (top > d.y0) rt.fill(0x05070f, 1, 18, d.y0, W - 36, top - d.y0);
        if (F[f] < d.y1) rt.fill(0x05070f, 1, 18, F[f], W - 36, d.y1 - F[f]);
      }
    }
    if (inDark && this.sw) this.tip('dark', 'Il fait noir : ta lampe éclaire autour de toi. Le tableau électrique est dans le hall (▲).');
    this.enemies.forEach((e) => {
      const show = !e.out && this.darkFloors.includes(e.floor) && Math.hypot(e.x - p.x, e.y - 60 - head) > this.lampR * 0.9;
      if (!e.eyes) { if (!show) return; e.eyes = this.add.graphics().setDepth(26); e.blink = Math.random() * 3; }
      e.eyes.setVisible(show);
      if (!show) return;
      e.blink -= this.game.loop.delta / 1000;
      if (e.blink < -0.12) e.blink = 2 + Math.random() * 2.5;
      const g = e.eyes, ex = e.spr.x, ey = e.spr.y - e.spr.displayHeight * 0.62, sh = e.blink < 0 ? 1.5 : 7;
      g.clear();
      g.fillStyle(0xfff6d8, 1); g.fillEllipse(ex - 9, ey, 11, sh); g.fillEllipse(ex + 9, ey, 11, sh);
      if (sh > 2) { g.fillStyle(0x10131f, 1); g.fillCircle(ex - 9 + e.dir * 2, ey + 1, 2.4); g.fillCircle(ex + 9 + e.dir * 2, ey + 1, 2.4); }
    });
  }

  lightsOn() {
    if (this.lit) return;
    this.lit = true;
    if (this.sw.kind === 'vanne') valveClosed(this);
    else {
      this.drawLever(true);
      sfx.power();
      this.cameras.main.flash(250, 255, 240, 200);
    }
    const y = this.L.floors[this.sw.floor];
    for (let i = 0; i < 8; i++) {
      const s = this.add.circle(this.sw.x + 10, y - 92, 3, 0xffe27a).setDepth(30);
      this.tweens.add({ targets: s, x: s.x + Phaser.Math.Between(-40, 40), y: s.y + Phaser.Math.Between(-40, 10), alpha: 0, duration: 500, onComplete: () => s.destroy() });
    }
    if (this.dark) {
      this.dark = null;
      this.tweens.add({ targets: this.darkRT, alpha: 0, duration: 600, onComplete: () => this.darkRT.destroy() });
      this.enemies.forEach((e) => e.eyes?.destroy());
    }
    this.score += 200; this.refreshHud?.();
    // sono : sans noir à chasser, il faut un effet qui reste, sinon le joueur croit que rien n'a marché
    if (this.sw.kind === 'sono') this.sonoOn(y);
    const t = this.add.text(Math.max(110, this.sw.x - 40), y - 120 * this.sk, { sono: 'Sono branchée !', vanne: 'Eau coupée !' }[this.sw.kind] ?? 'Lumière !', {
      fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#3a1f2b', backgroundColor: '#fff6e6', padding: { x: 8, y: 4 },
    }).setOrigin(0.5, 1).setDepth(42);
    this.tweens.add({ targets: t, alpha: 0, delay: this.sw.kind === 'sono' ? 2600 : 1400, duration: 400, onComplete: () => t.destroy() });
  }

  sonoOn(y) {
    startMusic('concert');
    const F = this.L.floors, f = this.sw.floor;
    const top = y - ((F[f - 1] ?? y + 140) - y) + 14;
    const cols = [0xff5a5a, 0xf2c230, 0x5ad17a, 0x5a9aff, 0xd06aff];
    for (let x = 64, i = 0; x <= 476; x += 26, i++) {
      const d = this.add.circle(x, top + (i % 2) * 6, 5, cols[i % cols.length]).setDepth(8);
      this.tweens.add({ targets: d, alpha: 0.3, duration: 400, delay: (i % 3) * 130, yoyo: true, repeat: -1 });
    }
    this.time.addEvent({ delay: 650, loop: true, callback: () => {
      const n = this.add.text(this.sw.x + Phaser.Math.Between(-10, 10), y - 96, Phaser.Utils.Array.GetRandom(['♪', '♫', '♬']), {
        fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color: '#f2c230', stroke: '#3a1f2b', strokeThickness: 4,
      }).setOrigin(0.5).setDepth(30);
      this.tweens.add({ targets: n, y: n.y - 60, x: n.x + Phaser.Math.Between(-30, 30), alpha: 0, duration: 1400, onComplete: () => n.destroy() });
    } });
  }

  // fin du niveau 10 : les fenêtres du quartier se rallument, guirlande sur la façade
  cityLights() {
    const F = this.L.floors, n = F.length, roof = F[n - 1] - (F[n - 2] - F[n - 1]) + 4;
    const rnd = new Phaser.Math.RandomDataGenerator(['lumiere']);
    for (let i = 0; i < 70; i++) {
      const side = rnd.frac() < 0.5, x = side ? rnd.between(2, 14) + (rnd.frac() < 0.5 ? 0 : W - 18) : rnd.between(10, W - 20);
      const y = side ? rnd.between(roof, H - 40) : rnd.between(30, Math.max(40, roof - 30));
      const w = this.add.rectangle(x, y, 6, 8, COL.gold).setOrigin(0).setDepth(1).setAlpha(0);
      this.tweens.add({ targets: w, alpha: rnd.realInRange(0.5, 0.95), delay: 200 + i * 35, duration: 200 });
    }
    const cols = [0xe0453a, 0xf2b84b, 0x5fbf6a, 0x4f8fd8];
    const g = this.add.graphics().setDepth(41);
    g.lineStyle(2, COL.ink, 0.8);
    const pts = [];
    for (let x = 30; x <= W - 30; x += 22) pts.push([x, roof - 6 + Math.sin((x / (W - 60)) * Math.PI * 4) * 6]);
    for (let i = 1; i < pts.length; i++) g.lineBetween(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    const bulbs = pts.map(([x, y], i) => this.add.circle(x, y + 4, 4, cols[i % 4]).setDepth(41).setAlpha(0));
    this.tweens.add({ targets: bulbs, alpha: 1, delay: this.tweens.stagger(40, { start: 600 }), duration: 150 });
    this.time.addEvent({ delay: 400, repeat: 12, callback: () => bulbs.forEach((b, i) => b.setFillStyle(cols[(i + this.time.now / 400) % 4 | 0])) });
    const f = this.L.floors[2], dx = this.ladder ? 45 : 0; // à côté de l'escabeau, pas derrière
    [['eugenie_0', 0.95, 330 + dx], ['charlie_0', 0.8, 380 + dx], ['popcorn_face', 0.9 * 240 / 150 * 0.62, 425 + dx]].forEach(([k, s, x], i) => {
      const img = this.add.image(x, f + 2, k).setOrigin(0.5, 1).setScale(this.joaoScale * s).setDepth(7).setAlpha(0);
      this.tweens.add({ targets: img, alpha: 1, delay: 400 + i * 150, duration: 250 });
    });
  }

  // ---------- trou de chantier + corde (niveau 9) ----------
  // h = { floor, a, b } : trou entre a et b, barrières aux deux bords ; personne ne le traverse à pied
  sameSide(floor, x1, x2) {
    const h = this.holes?.find((o) => o.floor === floor);
    return !h || (x1 < h.a) === (x2 < h.a);
  }

  blockHole(floor, x0, x) {
    const h = this.holes?.find((o) => o.floor === floor);
    if (!h) return x;
    if (x0 <= h.a - 12) return Math.min(x, h.a - 12);
    if (x0 >= h.b + 12) return Math.max(x, h.b + 12);
    return x;
  }

  keepSide(e) {
    if (e.sideX != null && e.floor === e.sideFloor) e.x = this.blockHole(e.floor, e.sideX, e.x);
    if (e.def.brain === 'rush' && e.sideX != null && e.floor === e.sideFloor) e.x = blockLadder(this, e.floor, e.sideX, e.x, 52);
    e.sideX = e.x; e.sideFloor = e.floor;
  }

  ropeNear(p) {
    const h = this.holes?.find((o) => o.floor === p.floor);
    if (!h || p.jump) return null;
    return (p.x < h.a && h.a - p.x <= ROPE_NEAR) || (p.x > h.b && p.x - h.b <= ROPE_NEAR) ? h : null;
  }

  drawHole(h) {
    const F = this.L.floors, y = F[h.floor];
    const room = F[h.floor] - (F[h.floor + 1] ?? F[h.floor] - (F[h.floor - 1] - F[h.floor]));
    h.top = y - room + 20; h.cx = (h.a + h.b) / 2;
    const g = this.add.graphics();
    g.fillStyle(0x0b0f1f, 1); g.fillRect(h.a, y, h.b - h.a, 18);
    g.fillStyle(0x3a2a20, 1); g.fillRect(h.a, y + 18, h.b - h.a, 6);
    // barrières jaune et noir
    [h.a - 8, h.b + 8].forEach((bx) => {
      g.fillStyle(COL.ink, 1); g.fillRect(bx - 3, y - 40, 6, 40);
      for (let i = 0; i < 4; i++) { g.fillStyle(i % 2 ? COL.ink : 0xf2c230, 1); g.fillRect(bx - 9, y - 38 + i * 7, 18, 7); }
      g.lineStyle(2, COL.ink, 1); g.strokeRect(bx - 9, y - 38, 18, 28);
    });
    // sacs de plâtre
    g.fillStyle(0xe8e2d4, 1); g.lineStyle(2, COL.ink, 1);
    g.fillRoundedRect(h.a - 52, y - 16, 28, 16, 5); g.strokeRoundedRect(h.a - 52, y - 16, 28, 16, 5);
    // poutre et corde
    g.fillStyle(0x8a5a3a, 1); g.fillRect(h.a - 20, h.top - 8, h.b - h.a + 40, 10);
    this.ropeG = this.add.graphics().setDepth(6);
    this.drawRope(h, h.cx, y - room * 0.45);
  }

  drawRope(h, x, y) {
    const g = this.ropeG;
    g.clear();
    g.lineStyle(4, 0xb8864b, 1); g.lineBetween(h.cx, h.top, x, y);
    g.fillStyle(0xb8864b, 1); g.fillCircle(x, y, 4);
  }

  enterRope(p, h) {
    const toRight = p.x < h.a;
    p.state = 'rope'; p.vel = 0;
    p.dir = toRight ? 1 : -1;
    p.rope = { h, t: 0, x0: p.x, x1: Phaser.Math.Clamp(toRight ? h.b + 40 : h.a - 40, MIN_X, MAX_X) };
    sfx.rope();
  }

  advanceRope(p, dt) {
    const r = p.rope, h = r.h, F = this.L.floors;
    r.t = Math.min(1, r.t + dt / ROPE_T);
    const k = 0.5 - Math.cos(r.t * Math.PI) / 2;
    p.x = Phaser.Math.Linear(r.x0, r.x1, k);
    // João se soulève un peu au milieu, sans toucher le plafond
    const head = 240 * this.joaoScale;
    const lift = Math.sin(r.t * Math.PI) * Phaser.Math.Clamp(F[h.floor] - h.top - head - 6, 0, 26);
    p.y = F[h.floor] - lift;
    p.spr.setTexture('joao_eureka').setFlipX(p.dir < 0).setPosition(p.x, p.y + 4);
    this.drawRope(h, p.x, p.y - head + 10);
    if (r.t < 1) return;
    p.y = F[h.floor]; p.state = 'walk'; p.rope = null;
    p.spr.setPosition(p.x, p.y + 4);
    this.drawRope(h, h.cx, F[h.floor] - (F[h.floor] - h.top) * 0.45);
    this.actLock = true;
  }

  // fin du niveau 9 : la passerelle se pose sur le trou, la famille traverse
  bridge() {
    const h = this.holes[0];
    if (!h) return;
    const y = this.L.floors[h.floor];
    this.enemies.filter((e) => !e.out && e.floor === h.floor).forEach((e) => { e.out = true; this.tweens.add({ targets: e.spr, alpha: 0, duration: 400 }); });
    const plank = this.add.graphics().setDepth(5);
    plank.fillStyle(0xc98b4f, 1); plank.fillRect(h.a - 14, -4, h.b - h.a + 28, 10);
    plank.lineStyle(3, COL.ink, 1); plank.strokeRect(h.a - 14, -4, h.b - h.a + 28, 10);
    plank.y = h.top;
    this.tweens.add({ targets: plank, y, duration: 600, ease: 'Bounce.out' });
    [['eugenie_0', 0.95], ['charlie_0', 0.8], ['popcorn_face', 0.9 * 240 / 150 * 0.62]].forEach(([k, s], i) => {
      const img = this.add.image(h.a - 60 - i * 40, y + 2, k).setOrigin(0.5, 1).setScale(this.joaoScale * s).setDepth(7).setAlpha(0);
      this.tweens.add({ targets: img, alpha: 1, delay: 500 + i * 150, duration: 250 });
      this.tweens.add({ targets: img, x: h.b + 40 + (2 - i) * 40, delay: 800 + i * 200, duration: 1300, ease: 'Sine.inOut' });
    });
    const conf = this.add.graphics().setDepth(41);
    const bits = Array.from({ length: 40 }, () => ({ x: h.cx + (Math.random() - 0.5) * 200, y: y - 120 - Math.random() * 60, v: 60 + Math.random() * 90, c: [0xe0453a, 0xf2b84b, 0x5fbf6a, 0x4f8fd8, 0xffffff][Math.floor(Math.random() * 5)] }));
    this.time.addEvent({ delay: 30, repeat: 90, callback: () => { conf.clear(); bits.forEach((b) => { b.y += b.v * 0.03; b.x += Math.sin(b.y / 12) * 0.8; conf.fillStyle(b.c, 1); conf.fillRect(b.x, b.y, 5, 3); }); } });
    const t = this.add.text(Math.max(MIN_X + 80, h.cx), h.top + 6, 'Chantier terminé !', {
      fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#3a1f2b', backgroundColor: '#fff6e6', padding: { x: 10, y: 5 },
    }).setOrigin(0.5, 0).setDepth(42).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, delay: 900, duration: 200 });
  }

  enterPole(p, o) {
    p.state = 'pole'; p.vel = 0;
    p.jump = null; p.lift = 0;
    p.pole = { o, t: 0, y0: p.y, y1: this.L.floors[o.bottom] };
    p.x = o.x;
    sfx.pole();
  }

  advancePole(p, dt) {
    const pl = p.pole;
    pl.t = Math.min(1, pl.t + dt / POLE_T);
    p.y = Phaser.Math.Linear(pl.y0, pl.y1, pl.t * pl.t);
    p.spr.setTexture('joao_eureka').setFlipX(p.dir < 0).setPosition(p.x, p.y + 4);
    if (pl.t < 1) return;
    p.floor = pl.o.bottom; p.y = pl.y1; p.state = 'walk'; p.pole = null;
    p.spr.setPosition(p.x, p.y + 4);
    this.invuln = Math.max(this.invuln, 600);
    this.cameras.main.shake(120, 0.006);
    for (const e of this.enemies) {
      if (e.out || e.trapped || e.stun > 0 || e.floor !== p.floor || e.state !== 'walk' || e.waitFloor != null) continue;
      if (Math.abs(e.x - p.x) <= POLE_HIT) this.stunEnemy(e);
    }
  }

  advanceStairs(ent, dt, dur) {
    const st = ent.st;
    st.t = Math.min(1, st.t + (dt * 1000) / dur);
    ent.x = Phaser.Math.Linear(st.a.x, st.b.x, st.t);
    ent.y = Phaser.Math.Linear(st.a.y, st.b.y, st.t);
    if (st.t >= 1) { ent.floor = st.toFloor; ent.state = 'walk'; ent.st = null; }
  }

  useDoor(p, d) {
    this.voice.goal = null; this.voice.move = 0;
    const other = this.L.doors.find((o) => o.id === d.to);
    p.state = 'door'; p.vel = 0;
    this.invuln = Math.max(this.invuln, 500);
    sfx.door();
    this.tweens.add({
      targets: p.spr, alpha: 0, scaleX: this.joaoScale * 0.6, duration: 180,
      onComplete: () => {
        p.floor = other.floor; p.x = other.x; p.y = this.L.floors[other.floor];
        p.spr.setPosition(p.x, p.y + 4);
        this.tweens.add({
          targets: p.spr, alpha: 1, scaleX: this.joaoScale, duration: 200,
          onComplete: () => { p.state = 'walk'; this.doorLock = true; },
        });
      },
    });
  }

  // ---------- carton ----------
  tryKick(p) {
    for (const b of this.boxes) {
      if (b.vx || b.floor !== p.floor) continue;
      const dx = b.x - p.x;
      if (Math.sign(dx) === p.dir && Math.abs(dx) < 42) {
        b.vx = 520 * p.dir;
        sfx.kick();
        this.tweens.add({ targets: b.img, angle: 8 * p.dir, duration: 90, yoyo: true });
      }
    }
  }

  updateBoxes(dt) {
    for (const b of this.boxes) {
      if (!b.vx) continue;
      b.x += b.vx * dt;
      if (b.x < MIN_X || b.x > MAX_X) {
        b.x = Phaser.Math.Clamp(b.x, MIN_X, MAX_X);
        b.vx = 0;
        this.cameras.main.shake(90, 0.004);
        // il revient à sa place : un carton gâché ne doit jamais bloquer le niveau
        this.time.delayedCall(1500, () => this.tweens.add({
          targets: b.img, alpha: 0, duration: 250,
          onComplete: () => { b.x = b.home; b.img.x = b.x; this.tweens.add({ targets: b.img, alpha: 1, duration: 250 }); },
        }));
      }
      b.img.x = b.x;
      for (const e of this.enemies) {
        if (e.out || e.state !== 'walk' || e.floor !== b.floor) continue;
        if (Math.abs(e.x - b.x) < 44) this.knockOut(e);
      }
    }
  }

  // retombée du saut : l'ennui sous João est sonné (il ne bouge plus et ne fait plus mal)
  land(p) {
    for (const e of this.enemies) {
      if (e.out || e.trapped || e.stun > 0 || e.floor !== p.floor || e.state !== 'walk') continue;
      if (Math.abs(e.x - p.x) > 40) continue;
      this.stunEnemy(e);
    }
  }

  stunEnemy(e, gain = 100) {
    this.dropCup(e);
    {
      e.stun = STUN;
      e.stars = this.add.text(e.x, e.y - 95 * this.sk, '★ ★', { fontFamily: FONT, fontSize: '22px', color: '#f2b84b', stroke: '#3a1f2b', strokeThickness: 4 }).setOrigin(0.5).setDepth(40);
      sfx.bonk();
      if (!gain) return;
      this.score += gain;
      const pts = this.add.text(e.x, e.y - 130 * this.sk, '+100', { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: '#f2b84b' }).setOrigin(0.5).setDepth(40);
      this.tweens.add({ targets: pts, y: pts.y - 40, alpha: 0, duration: 800, onComplete: () => pts.destroy() });
      this.refreshHud();
    }
  }

  // ---------- Pourriel chapardeur ----------
  steal(e, c) {
    c.stolen = true;
    c.cup.setVisible(false); c.steam.setVisible(false);
    e.cupC = c;
    e.cupImg = this.add.image(e.x, e.y - 80, 'cup').setOrigin(0.5, 1).setScale(0.8).setDepth(9);
    sfx.steal();
    this.refreshHud();
    this.tipBox?.destroy(); this.tipBox = null;
    this.tip('thief', 'Pourriel a chipé un café ! Saute-lui dessus ou lance-lui une ramette : il le lâche.');
  }

  dropCup(e) {
    const c = e.cupC;
    if (!c) return;
    e.cupC = null;
    e.cupImg.destroy(); e.cupImg = null;
    c.stolen = false;
    c.floor = e.floor;
    c.x = Phaser.Math.Clamp(e.x + (e.x > W / 2 ? -34 : 34), MIN_X + 6, MAX_X - 6);
    const y = this.L.floors[c.floor];
    this.tweens.killTweensOf(c.cup);
    c.cup.setPosition(c.x, y - 90).setVisible(true).setAlpha(1).setScale(1);
    c.steam.setPosition(c.x - 2, y - 68).setVisible(true);
    this.tweens.add({ targets: c.cup, y: y - 26, duration: 380, ease: 'Bounce.out',
      onComplete: () => this.tweens.add({ targets: c.cup, y: y - 32, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' }) });
    this.refreshHud();
  }

  // ---------- averse ----------
  startRain(snow = false) { // snow : 'snow' (flocons) ou 'autumn' (feuilles)
    const H2 = H;
    this.rain = { snow, g: this.add.graphics(), drops: Array.from({ length: snow ? 60 : 70 }, () => ({ x: Math.random() * W, y: Math.random() * H2, v: 520 + Math.random() * 260, ph: Math.random() * 6 })) };
    if (snow) return;
    this.time.addEvent({ delay: 9000, loop: true, callback: () => { if (this.rain && !this.ended) this.lightning(); } });
  }

  updateRain(dt) {
    const r = this.rain;
    if (!r) return;
    r.g.clear();
    if (r.snow === 'fog') {
      // bandes de brume qui glissent lentement devant la ville
      for (const [i, d] of r.drops.slice(0, 9).entries()) {
        d.x += (14 + (i % 3) * 8) * dt;
        if (d.x > W + 220) d.x = -220;
        const y = 120 + i * (H - 200) / 9;
        r.g.fillStyle(0xdfe6f0, 0.1); r.g.fillEllipse(d.x, y, 420, 46);
        r.g.fillStyle(0xdfe6f0, 0.07); r.g.fillEllipse(d.x + 140, y + 18, 300, 30);
      }
      return;
    }
    if (PETALS[r.snow]) {
      for (const d of r.drops) {
        d.y += d.v * dt * 0.1; d.ph += dt * 2.2;
        if (d.y > H) { d.y = -10; d.x = Math.random() * W; }
        r.g.fillStyle(PETALS[r.snow][Math.floor(d.v) % 3], 0.9);
        r.g.fillEllipse(d.x + Math.sin(d.ph) * 18, d.y, 9, 5 + Math.sin(d.ph * 2) * 2);
      }
      return;
    }
    if (r.snow) {
      r.g.fillStyle(0xffffff, 0.85);
      for (const d of r.drops) {
        d.y += d.v * dt * 0.12; d.ph += dt * 1.6;
        if (d.y > H) { d.y = -10; d.x = Math.random() * W; }
        r.g.fillCircle(d.x + Math.sin(d.ph) * 10, d.y, 2 + (d.v % 3) * 0.6);
      }
      return;
    }
    r.g.lineStyle(2, 0xdbe8ff, 0.45);
    for (const d of r.drops) {
      d.y += d.v * dt; d.x -= d.v * dt * 0.18;
      if (d.y > H) { d.y = -20; d.x = Math.random() * (W + 80); }
      r.g.lineBetween(d.x, d.y, d.x + 4, d.y - 18);
    }
  }

  lightning() {
    const f = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 0.35).setDepth(2);
    this.tweens.add({ targets: f, alpha: 0, duration: 260, onComplete: () => f.destroy() });
    this.time.delayedCall(500, () => sfx.thunder());
  }

  // fin du niveau 8 : la famille finit un bonhomme de neige, João lui pose sa tasse sur la tête
  snowman() {
    const p = this.player, y = this.L.floors[p.floor] + 4;
    this.enemies.filter((e) => !e.out && e.floor === p.floor).forEach((e) => { e.out = true; this.tweens.add({ targets: e.spr, alpha: 0, duration: 400 }); });
    const side = p.x > W / 2 ? -1 : 1;
    const xs = [70, 150, 220, 290].map((d) => Phaser.Math.Clamp(p.x + side * d, MIN_X + 10, MAX_X - 10));
    const F = this.L.floors, room = F[p.floor] - (F[p.floor + 1] ?? F[p.floor] - (F[0] - F[1]));
    const hgt = Math.min(240 * this.joaoScale * 0.9, room - 50), r1 = hgt * 0.24, r2 = hgt * 0.18, r3 = hgt * 0.13;
    const sx = xs[0], g = this.add.graphics().setDepth(7).setAlpha(0);
    g.fillStyle(0xffffff, 1); g.lineStyle(3, COL.ink, 1);
    [[y - r1, r1], [y - 2 * r1 - r2 + 6, r2], [y - 2 * r1 - 2 * r2 - r3 + 12, r3]].forEach(([cy, r]) => { g.fillCircle(sx, cy, r); g.strokeCircle(sx, cy, r); });
    const hy = y - 2 * r1 - 2 * r2 - r3 + 12;
    g.fillStyle(COL.ink, 1); g.fillCircle(sx - r3 * 0.35, hy - 3, 2.5); g.fillCircle(sx + r3 * 0.35, hy - 3, 2.5);
    g.fillStyle(0xf08a2b, 1); g.fillTriangle(sx, hy + 1, sx, hy + 6, sx + side * r3 * 0.9, hy + 3);
    this.tweens.add({ targets: g, alpha: 1, duration: 400 });
    const cup = this.add.image(p.x, p.spr.y - 240 * this.joaoScale, 'cup').setDepth(8).setScale(0.8);
    this.tweens.add({ targets: cup, x: sx, y: hy - r3 + 4, delay: 500, duration: 600, ease: 'Quad.inOut' });
    [['eugenie_0', 0.95], ['charlie_0', 0.8], ['popcorn_face', 0.9 * 240 / 150 * 0.62]].forEach(([k, s], i) => {
      const img = this.add.image(xs[i + 1], y, k).setOrigin(0.5, 1).setScale(0).setDepth(7);
      this.tweens.add({ targets: img, scale: this.joaoScale * s, delay: 150 + i * 180, duration: 350, ease: 'Back.out' });
      if (k === 'popcorn_face') this.tweens.add({ targets: img, y: y - 18, delay: 800, duration: 220, yoyo: true, repeat: -1, ease: 'Quad.out' });
    });
    const b = this.add.text(xs[1], y - 240 * this.joaoScale * 0.95 - 8, 'Il lui manquait un café !', {
      fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#3a1f2b', backgroundColor: '#fff6e6', padding: { x: 10, y: 5 },
    }).setOrigin(0.5, 1).setDepth(40).setAlpha(0);
    this.tweens.add({ targets: b, alpha: 1, delay: 1100, duration: 200 });
  }

  rainbow() {
    const p = this.player, y = this.L.floors[p.floor] + 4;
    this.enemies.filter((e) => !e.out && e.floor === p.floor).forEach((e) => { e.out = true; this.tweens.add({ targets: e.spr, alpha: 0, duration: 400 }); });
    if (this.rain) { this.tweens.add({ targets: this.rain.g, alpha: 0, duration: 600 }); }
    const arc = this.add.graphics().setDepth(1).setAlpha(0);
    [0xe0453a, 0xf2a03b, 0xf2d24b, 0x5fbf6a, 0x4f8fd8, 0x7a5cc4].forEach((c, i) => {
      arc.lineStyle(14, c, 1);
      arc.beginPath(); arc.arc(W / 2, this.topY + 420, 360 - i * 14, Math.PI * 1.05, Math.PI * 1.95); arc.strokePath();
    });
    this.tweens.add({ targets: arc, alpha: 0.6, duration: 900 });
    const side = p.x > W / 2 ? -1 : 1;
    const xs = [80, 150, 220].map((d) => Phaser.Math.Clamp(p.x + side * d, MIN_X, MAX_X));
    [['eugenie_0', 0.95], ['charlie_0', 0.8], ['popcorn_face', 0.9 * 240 / 150 * 0.62]].forEach(([k, s], i) => {
      const img = this.add.image(xs[i], y, k).setOrigin(0.5, 1).setScale(0).setDepth(7);
      this.tweens.add({ targets: img, scale: this.joaoScale * s, delay: 150 + i * 180, duration: 350, ease: 'Back.out' });
      if (k === 'popcorn_face') this.tweens.add({ targets: img, y: y - 18, delay: 800, duration: 220, yoyo: true, repeat: -1, ease: 'Quad.out' });
    });
    // Charlie tient le parapluie, sans dépasser le plafond (étages serrés)
    const u = this.add.graphics().setDepth(8).setAlpha(0);
    const F = this.L.floors, room = F[p.floor] - (F[p.floor + 1] ?? F[p.floor] - (F[0] - F[1]));
    const ch = 240 * this.joaoScale * 0.8;
    const ux = xs[1], uy = y - ch - 2, r = Phaser.Math.Clamp(room - ch - 14, 22, 40);
    u.fillStyle(0xe0453a, 1); u.lineStyle(4, COL.ink, 1);
    u.beginPath(); u.arc(ux, uy, r, Math.PI, 0); u.closePath(); u.fillPath(); u.strokePath();
    u.lineBetween(ux, uy, ux, uy + ch * 0.45);
    this.tweens.add({ targets: u, alpha: 1, delay: 500, duration: 300 });
    const b = this.add.text(xs[0], y - 240 * this.joaoScale * 0.95 - 8, 'Il ne pleut plus !', {
      fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#3a1f2b', backgroundColor: '#fff6e6', padding: { x: 10, y: 5 },
    }).setOrigin(0.5, 1).setDepth(40).setAlpha(0);
    this.tweens.add({ targets: b, alpha: 1, delay: 800, duration: 200 });
  }

  // ---------- ramettes ----------
  onceReamNear(p) {
    if (p.carry || p.state !== 'walk' || p.jump) return null;
    return this.reams.find((r) => r.once && !r.taken && r.floor === p.floor && Math.abs(r.x - p.x) <= 26) ?? null;
  }

  pickReam(p, r) {
    r.taken = true;
    p.carry = r;
    r.img.setVisible(false);
    this.carryImg.setVisible(true);
    sfx.bip();
    this.tipBox?.destroy(); this.tipBox = null;
    this.tip(r.once ? 'ream_carry' : 'ream', 'Une ramette ! Appuie sur HOP pour la lancer : l’ennui touché est sonné 4 s.');
  }

  throwReam(p) {
    const r = p.carry;
    p.carry = null;
    this.carryImg.setVisible(false);
    sfx.kick();
    const img = this.add.image(p.x + p.dir * 20, p.y - 60 * this.sk, 'ream').setDepth(8);
    this.shots.push({ r, img, x: img.x, floor: p.floor, vx: 480 * p.dir });
  }

  updateShots(dt) {
    for (const sh of this.shots) {
      if (sh.done) continue;
      sh.x += sh.vx * dt;
      sh.img.setPosition(sh.x, sh.img.y).setAngle(sh.img.angle + sh.vx * dt * 1.5);
      const e = this.enemies.find((e) => !e.out && !e.trapped && !(e.stun > 0) && e.state === 'walk' && e.waitFloor == null && e.floor === sh.floor && Math.abs(e.x - sh.x) < 34);
      if (e) this.stunEnemy(e);
      if (e || sh.x < MIN_X - 20 || sh.x > MAX_X + 20) {
        sh.done = true;
        if (sh.r.once && !e) {
          // tir raté : la dernière ramette tombe au sol, on peut la ramasser à nouveau
          const x = Phaser.Math.Clamp(sh.x, MIN_X + 10, MAX_X - 10);
          sh.img.destroy();
          sh.r.x = x; sh.r.taken = false;
          sh.r.img.setPosition(x, this.L.floors[sh.floor] + 2).setVisible(true).setScale(1).setAngle(0).setDepth(6); // devant la photocopieuse
          sh.r.floor = sh.floor;
          this.tweens.add({ targets: sh.r.img, angle: { from: -25, to: 0 }, duration: 300, ease: 'Bounce.out' });
          this.tip('ream_miss', 'Raté ! Pas grave : ramasse la ramette et retente.');
          continue;
        }
        this.paperBurst(sh.x, sh.img.y);
        sh.img.destroy();
        if (sh.r.once) {
          this.reamUsed = true; this.refreshHud();
          this.tip('ream_used', 'C’était la dernière ramette : il n’y en a plus !');
          continue;
        }
        // la ramette réapparaît à sa place : on peut toujours en relancer une
        this.time.delayedCall(5000, () => {
          sh.r.taken = false;
          sh.r.img.setVisible(true).setScale(0);
          this.tweens.add({ targets: sh.r.img, scale: 1, duration: 300, ease: 'Back.out' });
        });
      }
    }
    this.shots = this.shots.filter((sh) => !sh.done);
  }

  paperBurst(x, y) {
    for (let i = 0; i < 6; i++) {
      const r = this.add.rectangle(x, y, 12, 15, 0xfffdf6).setStrokeStyle(2, COL.ink).setDepth(9);
      this.tweens.add({ targets: r, x: x + Phaser.Math.Between(-70, 70), y: y + Phaser.Math.Between(-60, 40), angle: Phaser.Math.Between(-200, 200), alpha: 0, duration: 700, onComplete: () => r.destroy() });
    }
  }

  knockOut(e) {
    this.dropCup(e);
    e.out = true;
    e.stars?.destroy(); e.stars = null;
    this.score += 500;
    sfx.ko();
    const pts = this.add.text(e.x, e.y - 80, '+500', { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#f2b84b' }).setOrigin(0.5);
    this.tweens.add({ targets: pts, y: pts.y - 50, alpha: 0, duration: 900, onComplete: () => pts.destroy() });
    this.tweens.add({ targets: e.spr, y: e.spr.y - 260, angle: 720, alpha: 0, duration: 900, ease: 'Cubic.out' });
    this.refreshHud();
  }

  // ---------- ennemis ----------
  updateEnemy(e, dt) {
    if (e.out) return;
    // au niveau 1 le poursuivant dort au départ : le joueur découvre l'étage sans pression
    if (e.sleep > 0) {
      e.sleep -= dt;
      if (e.sleep <= 0) e.zzz?.destroy();
      return;
    }
    if (e.waitFloor != null) {
      const p = this.player;
      if (p.floor !== e.waitFloor || p.state !== 'walk') return;
      e.waitFloor = null;
      e.sleep = 0.8;
      return;
    }
    if (e.trapped) return;
    if (e.stun > 0) {
      e.stun -= dt;
      e.stars.setPosition(e.x, e.y - 95 * this.sk).setAngle(e.stun * 140);
      e.spr.setAngle(Math.sin(e.stun * 12) * 8);
      if (e.stun <= 0) { e.stars.destroy(); e.stars = null; e.spr.setAngle(0); }
      return;
    }
    e.t += dt;
    const def = e.def;
    if (e.state === 'stairs') {
      this.advanceStairs(e, dt, STAIR_TIME * 1.5);
    } else if (def.brain === 'patrol') {
      e.x += e.dir * e.speed * dt;
      if (e.x > e.b) { e.x = e.b; e.dir = -1; }
      if (e.x < e.a) { e.x = e.a; e.dir = 1; }
    } else if (def.brain === 'mimic') {
      // Ding-Ding copie João : même sens, même moment, sans quitter sa zone
      const was = e.moving;
      e.moving = false;
      const v = this.ended ? 0 : this.playerVx;
      if (v) {
        const nx = Phaser.Math.Clamp(e.x + v * e.speed * dt, e.a, e.b);
        if (nx !== e.x) { e.dir = v; e.x = nx; e.moving = true; }
      }
      if (e.moving && !was && this.time.now - (e.dingAt ?? 0) > 500) { sfx.ding(); e.dingAt = this.time.now; }
    } else if (def.brain === 'ghost') {
      // Pivotin glisse vers João quand il lui tourne le dos, se fige dès qu'il le regarde
      const p = this.player;
      const here = !this.ended && p.floor === e.floor && p.state === 'walk';
      const watched = here && Math.sign(e.x - p.x) === p.dir;
      let goal = null, sp = 0;
      if (e.scared > 0) e.scared -= dt;
      else if (here && !watched) { goal = p.x; sp = e.speed; }
      else if (!here) { goal = e.home; sp = 25; }
      const was = e.moving;
      e.moving = false;
      if (goal != null && Math.abs(goal - e.x) > 2) {
        e.dir = Math.sign(goal - e.x);
        e.x += e.dir * Math.min(Math.abs(goal - e.x), sp * dt);
        e.moving = sp > 25;
      }
      if (e.moving && !was && this.time.now - (e.creakAt ?? 0) > 600) { sfx.creak(); e.creakAt = this.time.now; }
      e.ghostA = Phaser.Math.Linear(e.ghostA ?? 1, watched || e.scared > 0 ? 0.45 : 1, 0.15);
    } else if (def.brain === 'cart') {
      // Accusé file d'un mur à l'autre, tout droit, et s'arrête 2 s à chaque bout pour « livrer »
      if (e.pause > 0) {
        e.pause -= dt;
        if (e.pause <= 0) e.dir = -e.dir;
      } else {
        e.x += e.dir * e.speed * dt;
        if ((e.dir > 0 && e.x >= e.b) || (e.dir < 0 && e.x <= e.a)) {
          e.x = e.dir > 0 ? e.b : e.a;
          e.pause = 2;
          this.deliver(e);
        }
      }
    } else if (def.brain === 'rush') {
      // Bourrage fonce sur João à son étage ; ailleurs, il rentre lentement à sa place
      const p = this.player;
      const hunting = !this.ended && p.state === 'walk' && p.floor === e.floor;
      if (hunting && !e.hunting) sfx.copier();
      if (!hunting && e.hunting) this.puff(e);
      e.hunting = hunting;
      const goal = hunting ? p.x : e.home;
      const sp = hunting ? e.speed : 30;
      const dx = goal - e.x;
      if (Math.abs(dx) > 2) {
        e.dir = Math.sign(dx); e.x += e.dir * Math.min(Math.abs(dx), sp * dt);
        if (hunting) { e.paper = (e.paper ?? 0) - dt; if (e.paper <= 0) { e.paper = 0.12; this.paperSheet(e); } }
      }
    } else if (def.brain === 'chase' && !this.ended) {
      const p = this.player;
      const target = p.state === 'stairs' ? p.st.toFloor : p.floor;
      // le chapardeur file d'abord vers un café de son étage, sauf si João est tout près
      const loot = e.thief && !e.cupC && !(target === e.floor && Math.abs(p.x - e.x) < 130)
        ? this.cups.filter((c) => !c.taken && !c.hidden && !c.stolen && !c.locked && c.floor === e.floor).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0]
        : null;
      let goal;
      if (loot) {
        goal = loot.x;
        if (Math.abs(loot.x - e.x) < 6) this.steal(e, loot);
      } else if (target === e.floor) goal = p.x;
      else {
        const up = target > e.floor;
        const s = up ? this.L.stairs.find((s) => s.from === e.floor) : this.L.stairs.find((s) => s.from + 1 === e.floor);
        goal = up ? s.bx : s.tx;
        if (Math.abs(e.x - goal) < 4) { this.enterStairs(e, s, up); return; }
      }
      const dx = goal - e.x;
      if (wetAt(this, e.floor, e.x) === 'eau') {
        // dans l'eau, lui aussi freine tard et dépasse João
        e.wv = Phaser.Math.Clamp((e.wv ?? 0) + Math.sign(dx) * 90 * dt, -e.speed * 1.2, e.speed * 1.2);
        e.dir = Math.sign(e.wv) || 1;
        // au pied de l'escalier il s'arrête net, sinon il oscillerait devant sans jamais le prendre
        if (target !== e.floor && Math.abs(dx) < 12) { e.wv = 0; e.x = goal; }
        else e.x = Phaser.Math.Clamp(e.x + e.wv * dt, MIN_X, MAX_X);
      } else if (Math.abs(dx) > 2) { e.dir = Math.sign(dx); e.x += e.dir * Math.min(Math.abs(dx), e.speed * dt); }
    }
    if (e.state === 'walk') this.keepSide(e);
    if (e.state === 'walk') {
      const t = this.traps.find((t) => t.open > 0 && t.floor === e.floor && Math.abs(e.x - t.x) < 16);
      if (t) return this.trapEnemy(e, t);
    }
    const bob = def.float ? Math.sin(e.t * 5) * 6 - 18 : Math.sin(e.t * 18) * 1.2;
    e.spr.setPosition(e.x, e.y + bob + (def.float ? 0 : 4));
    e.cupImg?.setPosition(e.spr.x, e.spr.y - e.spr.displayHeight - 4);
    if (def.float) {
      e.spr.setScale(e.scale * (1 + Math.sin(e.t * 14) * 0.03), e.scale * (1 - Math.sin(e.t * 14) * 0.04));
      e.spr.setAngle(e.dir * 6);
    } else if (def.brain === 'ghost') {
      // il tournoie en roulant, tremble quand Popcorn aboie
      e.spr.setAlpha(e.ghostA).setAngle(e.moving ? Math.sin(e.t * 20) * 10 : 0);
      if (e.scared > 0) e.spr.x += Math.sin(e.t * 60) * 3;
    } else e.spr.setFlipX(e.dir < 0);
  }

  // feuilles qui volent derrière Bourrage (décor)
  paperSheet(e) {
    const r = this.add.rectangle(e.x - e.dir * 30, e.y - 40 * this.sk, 12, 15, 0xfff6e6).setStrokeStyle(2, COL.ink).setDepth(4);
    this.tweens.add({
      targets: r, x: r.x - e.dir * Phaser.Math.Between(30, 70), y: e.y - 4, angle: Phaser.Math.Between(-200, 200), alpha: 0,
      duration: 700, onComplete: () => r.destroy(),
    });
  }

  // enveloppes qui s'envolent quand Accusé livre (décor)
  deliver(e) {
    sfx.stamp();
    for (let i = 0; i < 3; i++) {
      const r = this.add.rectangle(e.x, e.y - 60 * this.sk, 18, 12, COL.cream).setStrokeStyle(2, COL.ink).setDepth(4);
      this.tweens.add({
        targets: r, x: r.x - e.dir * Phaser.Math.Between(20, 60), y: r.y - Phaser.Math.Between(30, 70), angle: Phaser.Math.Between(-90, 90), alpha: 0,
        delay: i * 250, duration: 800, onComplete: () => r.destroy(),
      });
    }
  }

  // ---------- Popcorn ----------
  // Il déboule quand João arrive à son étage, aboie (Pivotin se fige), renifle le café caché et repart.
  updateDog() {
    const d = this.dog, p = this.player;
    if (d.state !== 'wait' || p.floor !== d.floor || p.state !== 'walk') return;
    d.state = 'run';
    const img = this.add.image(MIN_X - 70, this.L.floors[d.floor] + 4, 'popcorn_court_1').setOrigin(0.5, 1).setScale(this.joaoScale * 0.9).setDepth(6);
    d.img = img;
    let f = 0;
    const legs = this.time.addEvent({ delay: 110, loop: true, callback: () => { f ^= 1; img.setTexture(f ? 'popcorn_court_2' : 'popcorn_court_1'); } });
    const run = (x, ms, done) => {
      img.setFlipX(x < img.x);
      legs.paused = false;
      this.tweens.add({ targets: img, x, duration: ms, onComplete: () => { legs.paused = true; done(); } });
    };
    sfx.bark();
    run(d.x, 1100, () => {
      img.setTexture('popcorn_face').setFlipX(false);
      this.bark(d);
      this.time.delayedCall(1300, () => {
        const hc = this.cups.find((c) => c.hidden && !c.taken);
        run(hc ? hc.x - 40 : d.x, 700, () => {
          img.setTexture('popcorn_profil');
          this.tweens.add({
            targets: img, angle: 8, duration: 120, yoyo: true, repeat: 3,
            onComplete: () => {
              if (hc) this.revealCup(hc);
              run(MAX_X + 90, 900, () => { legs.remove(); img.destroy(); });
            },
          });
        });
      });
    });
  }

  bark(d) {
    sfx.bark();
    const b = this.add.text(d.img.x, d.img.y - 110 * this.sk, 'Ouaf ! Ouaf !', {
      fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#3a1f2b', backgroundColor: '#fff6e6', padding: { x: 10, y: 5 },
    }).setOrigin(0.5, 1).setDepth(40);
    this.time.delayedCall(1300, () => b.destroy());
    for (const e of this.enemies) {
      if (e.def.brain !== 'ghost' || e.out || e.floor !== d.floor) continue;
      e.scared = 5;
      const t = this.add.text(e.x, e.y - 100 * this.sk, '!', { fontFamily: FONT, fontSize: '34px', fontStyle: 'bold', color: '#e0453a', stroke: '#fff6e6', strokeThickness: 6 }).setOrigin(0.5).setDepth(40);
      this.tweens.add({ targets: t, y: t.y - 20, alpha: 0, delay: 600, duration: 700, onComplete: () => t.destroy() });
    }
    this.tipBox?.destroy(); this.tipBox = null;
    this.tip('dog', 'Popcorn ! Pivotin a peur des chiens : il ne bouge plus pendant 5 s.');
  }

  revealCup(c) {
    c.hidden = false;
    c.cup.setVisible(true).setScale(0);
    c.steam.setVisible(true);
    this.tweens.add({ targets: c.cup, scale: 1, duration: 350, ease: 'Back.out' });
    sfx.bip();
    const y = this.L.floors[c.floor] - 40;
    for (let i = 0; i < 8; i++) {
      const s = this.add.circle(c.x, y, 5, COL.gold).setDepth(30);
      const a = (i / 8) * Math.PI * 2;
      this.tweens.add({ targets: s, x: c.x + Math.cos(a) * 50, y: y + Math.sin(a) * 50, alpha: 0, duration: 600, onComplete: () => s.destroy() });
    }
  }

  // fin du niveau 6 : déjeuner sur la terrasse avec toute la famille
  picnic() {
    const p = this.player, y = this.L.floors[p.floor] + 4;
    // les ennuis de la terrasse s'effacent : c'est l'heure du déjeuner
    this.enemies.filter((e) => !e.out && e.floor === p.floor).forEach((e) => { e.out = true; this.tweens.add({ targets: e.spr, alpha: 0, duration: 400 }); });
    const side = p.x > W / 2 ? -1 : 1;
    const xs = [80, 150, 220].map((d) => Phaser.Math.Clamp(p.x + side * d, MIN_X, MAX_X));
    const g = this.add.graphics().setDepth(1);
    const x0 = Math.min(p.x, ...xs) - 30, x1 = Math.max(p.x, ...xs) + 30;
    g.fillStyle(0xfff6e6, 1); g.fillRect(x0, y - 8, x1 - x0, 10);
    g.fillStyle(0xe0453a, 1);
    for (let x = x0; x < x1; x += 20) g.fillRect(x, y - 8, 10, 10);
    [['eugenie_0', 0.95], ['charlie_0', 0.8], ['popcorn_face', 0.9 * 240 / 150 * 0.62]].forEach(([k, s], i) => {
      const img = this.add.image(xs[i], y, k).setOrigin(0.5, 1).setScale(0).setDepth(7);
      this.tweens.add({ targets: img, scale: this.joaoScale * s, delay: 150 + i * 180, duration: 350, ease: 'Back.out' });
      if (k === 'popcorn_face') this.tweens.add({ targets: img, y: y - 18, delay: 800, duration: 220, yoyo: true, repeat: -1, ease: 'Quad.out' });
    });
    const b = this.add.text(xs[0], y - 150 * this.sk, 'Bon appétit !', {
      fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#3a1f2b', backgroundColor: '#fff6e6', padding: { x: 10, y: 5 },
    }).setOrigin(0.5, 1).setDepth(40).setAlpha(0);
    this.tweens.add({ targets: b, alpha: 1, delay: 700, duration: 200 });
  }

  // ---------- ascenseur de sortie ----------
  // Éteint tant qu'il reste un café ; le dernier l'ouvre, Eugénie et Charlie attendent João dedans.
  buildExit(ex) {
    const y = this.L.floors[ex.floor];
    const w = 84, h = Math.round(140 * this.sk), top = y - h;
    const g = this.add.graphics();
    g.fillStyle(0xffd98a, 1); g.fillRect(ex.x - w / 2, top, w, h);
    g.lineStyle(6, COL.ink, 1); g.strokeRect(ex.x - w / 2 - 3, top - 3, w + 6, h + 3);
    g.fillStyle(COL.ink, 1); g.fillRoundedRect(ex.x - 26, top - 36, 52, 26, 8);
    const light = this.add.circle(ex.x, top - 23, 8, 0xe0453a);
    const fam = ['eugenie', 'charlie'].map((who, i) => this.add.image(ex.x + (i ? 20 : -18), y + 2, `${who}_0`)
      .setOrigin(0.5, 1).setScale(this.joaoScale * (i ? 0.62 : 0.78)).setAlpha(0));
    const door = (x, ox) => this.add.rectangle(x, y, w / 2, h, 0x9aa0bf).setOrigin(ox, 1).setStrokeStyle(3, COL.ink);
    return { ...ex, y, w, h, top, light, fam, doorL: door(ex.x - w / 2, 0), doorR: door(ex.x + w / 2, 1), open: false };
  }

  openExit() {
    const ex = this.exit;
    ex.open = true;
    ex.light.setFillStyle(0x4cc36b);
    sfx.ding();
    this.tweens.add({ targets: [ex.doorL, ex.doorR], scaleX: 0.08, duration: 600, ease: 'Quad.out' });
    this.tweens.add({ targets: ex.fam, alpha: 1, delay: 250, duration: 400 });
    ex.arrow = this.add.text(ex.x, ex.top - 66, '▼', { fontFamily: FONT, fontSize: '30px', color: '#f2b84b', stroke: '#3a1f2b', strokeThickness: 6 }).setOrigin(0.5).setDepth(20);
    this.tweens.add({ targets: ex.arrow, y: ex.arrow.y + 10, duration: 400, yoyo: true, repeat: -1 });
    this.tipBox?.destroy(); this.tipBox = null;
    this.tip('exit', 'Ding ! L’ascenseur est ouvert : entre avec ▲');
  }

  enterExit() {
    const ex = this.exit, p = this.player;
    this.ended = true;
    this.exitDone = true;
    p.state = 'exit';
    ex.arrow?.destroy();
    this.tweens.add({
      targets: p.spr, x: ex.x, duration: 300,
      onComplete: () => {
        p.spr.setTexture('joao_cafe').setFlipX(false).setAlpha(1);
        sfx.win();
        this.time.delayedCall(700, () => {
          ex.doorL.setDepth(10); ex.doorR.setDepth(10);
          sfx.door();
          this.tweens.add({ targets: [ex.doorL, ex.doorR], scaleX: 1, duration: 700, ease: 'Quad.in', onComplete: () => { sfx.ding(); this.win(); } });
        });
      },
    });
  }

  // il freine et fume quand João lui échappe
  puff(e) {
    for (let i = 0; i < 4; i++) {
      const c = this.add.circle(e.x + Phaser.Math.Between(-20, 20), e.y - 70 * this.sk, 10, 0xc9cbe0, 0.8).setDepth(4);
      this.tweens.add({ targets: c, y: c.y - 60, scale: 2.2, alpha: 0, delay: i * 120, duration: 800, onComplete: () => c.destroy() });
    }
  }

  // ---------- trappes ----------
  drawTrap(t) {
    const g = t.g, x = t.x - 28, y = t.y, w = 56;
    g.clear();
    if (t.open > 0) {
      g.fillStyle(0x0b0f1f, 1); g.fillRect(x, y, w, 18);
      g.lineStyle(3, COL.ink); g.strokeRect(x, y, w, 18);
      // battant rabattu
      g.fillStyle(COL.gold, 1); g.fillRect(x - 4, y - 16, 6, 16);
    } else {
      g.fillStyle(COL.gold, 1); g.fillRect(x, y, w, 7);
      g.fillStyle(COL.ink, 1);
      for (let i = 0; i < w; i += 12) g.fillTriangle(x + i, y + 7, x + i + 6, y, x + i + 10, y + 7);
      g.lineStyle(2, COL.ink); g.strokeRect(x, y, w, 7);
    }
  }

  openTrap(t) {
    t.open = this.trapTime;
    sfx.trapOpen();
    this.drawTrap(t);
  }

  trapEnemy(e, t) {
    e.trapped = t;
    e.x = t.x;
    this.dropCup(e);
    // seule la tête dépasse du sol : on coupe le bas du dessin
    const fr = e.spr.frame;
    e.spr.setAngle(0).setScale(e.scale).setPosition(t.x, t.y + e.spr.displayHeight * 0.55).setCrop(0, 0, fr.width, fr.height * 0.45);
    this.score += 200;
    this.refreshHud();
    sfx.trapped();
    const pts = this.add.text(t.x, t.y - 70, '+200', { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#f2b84b', stroke: '#3a1f2b', strokeThickness: 5 }).setOrigin(0.5).setDepth(60);
    this.tweens.add({ targets: pts, y: t.y - 120, alpha: 0, duration: 900, onComplete: () => pts.destroy() });
  }

  updateTraps(dt) {
    for (const t of this.traps) {
      if (t.open <= 0) continue;
      t.open -= dt;
      if (t.open > 0) continue;
      // ne jamais relâcher un ennemi pile sur João
      const p = this.player;
      const prisoner = this.enemies.find((e) => e.trapped === t);
      if (prisoner && p.floor === t.floor && Math.abs(p.x - t.x) < 50) { t.open = 0.3; continue; }
      t.open = 0;
      this.drawTrap(t);
      if (prisoner) {
        prisoner.trapped = null;
        prisoner.spr.setCrop();
        prisoner.sleep = 1; // un peu étourdi en sortant
        prisoner.spr.setPosition(t.x, t.y + (prisoner.def.float ? -18 : 4));
        // il ressort du côté opposé à João pour ne pas lui tomber dessus
        prisoner.x = t.x + (p.x < t.x ? 30 : -30);
      }
    }
  }

  // ---------- Eugénie et le double espresso ----------
  // Eugénie (fenêtre) et Charlie (sur le palier) : apparitions, puis un cadeau (espresso, passage secret)
  drawWindow(a) {
    const L = this.L;
    const fy = L.floors[a.floor];
    const g = a.floor < L.floors.length - 1 ? fy - L.floors[a.floor + 1] : L.floors[a.floor - 1] - fy;
    const w = 96, h = Math.round(g * 0.42), top = Math.round(fy - g * 0.2 - h);
    a.win = { top, h, w };
    const fr = this.add.graphics();
    fr.fillStyle(0xffd98a, 0.9); fr.fillRoundedRect(a.x - w / 2, top, w, h, 8);
    fr.lineStyle(6, COL.ink, 1); fr.strokeRoundedRect(a.x - w / 2, top, w, h, 8);
    fr.fillStyle(COL.ink, 1); fr.fillRect(a.x - w / 2 - 8, top + h - 2, w + 16, 8);
    const m = this.make.graphics({ add: false });
    m.fillStyle(0xffffff); m.fillRect(a.x - w / 2 + 3, top + 3, w - 6, h - 5);
    const imgH = h * 1.35;
    a.restY = top + 8 + imgH;
    a.img = this.add.image(a.x, a.restY + h, `${a.who}_0`).setOrigin(0.5, 1).setScale(imgH / 240);
    a.img.setMask(m.createGeometryMask());
    a.headY = top;
  }

  placeVisitor(a) {
    const y = this.L.floors[a.floor];
    a.scale = this.joaoScale * (a.who === 'charlie' ? 0.8 : 0.95);
    a.img = this.add.image(a.x, y + 4, `${a.who}_0`).setOrigin(0.5, 1).setScale(0).setDepth(3);
    a.headY = y - 240 * a.scale;
  }

  updateFamily() {
    const p = this.player;
    if (p.state !== 'walk') return;
    for (const a of this.family) {
      if (a.shown || p.floor !== (a.trigger ?? a.floor)) continue;
      if (a.near != null && Math.abs(p.x - a.near) > 90) continue;
      if (this.time.now - this.startedAt < (a.delay ?? 0)) continue;
      a.shown = true;
      if (a.win) this.tweens.add({ targets: a.img, y: a.restY, duration: 380, ease: 'Back.out' });
      else this.tweens.add({ targets: a.img, scale: a.scale, duration: 380, ease: 'Back.out' });
      sfx.bip();
      const bubble = this.add.text(a.x, a.headY - 22, a.say, {
        fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#3a1f2b', backgroundColor: '#fff6e6',
        padding: { x: 10, y: 5 }, align: 'center', wordWrap: { width: 230 },
      }).setOrigin(0.5, 1).setDepth(40).setAlpha(0);
      bubble.x = Phaser.Math.Clamp(a.x, MIN_X + bubble.width / 2 - 20, MAX_X - bubble.width / 2 + 20);
      this.tweens.add({ targets: bubble, alpha: 1, delay: 300, duration: 200 });
      this.tweens.add({ targets: a.img, angle: 6, delay: 400, duration: 160, yoyo: true, repeat: 1 });
      if (a.gift === 'espresso' || a.gift === 'chaussons') this.time.delayedCall(900, () => this.throwEspresso(a));
      if (a.gift === 'secret') this.time.delayedCall(700, () => this.revealSecret());
      const stay = a.stay ?? 2600;
      this.time.delayedCall(stay, () => {
        this.tweens.add({ targets: bubble, alpha: 0, duration: 250, onComplete: () => bubble.destroy() });
        if (a.win) this.tweens.add({ targets: a.img, y: a.restY + a.win.h, duration: 350, ease: 'Quad.in' });
        else this.tweens.add({ targets: a.img, scale: 0, alpha: 0, duration: 300, ease: 'Quad.in' });
      });
    }
  }

  revealSecret() {
    for (const d of this.L.secretDoors ?? []) {
      if (this.L.doors.includes(d)) continue;
      this.L.doors.push(d);
      const y = this.L.floors[d.floor];
      drawDoor(this, d, y);
      for (let i = 0; i < 8; i++) {
        const c = this.add.circle(d.x, y - 46, 5, COL.gold).setDepth(30);
        const ang = (i / 8) * Math.PI * 2;
        this.tweens.add({ targets: c, x: d.x + Math.cos(ang) * 60, y: y - 46 + Math.sin(ang) * 60, alpha: 0, duration: 700, onComplete: () => c.destroy() });
      }
    }
    sfx.door();
  }

  throwEspresso(a) {
    if (!this.textures.exists('espresso')) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(0xf2b84b, 0.55); g.fillCircle(40, 40, 40);
      g.fillStyle(0xfff6e6); g.fillRoundedRect(16, 26, 42, 34, 8);
      g.lineStyle(6, 0xfff6e6); g.strokeCircle(62, 42, 8);
      g.fillStyle(0x6b3b23); g.fillRect(20, 28, 34, 9);
      g.lineStyle(4, COL.ink); g.strokeRoundedRect(16, 26, 42, 34, 8);
      g.generateTexture('espresso', 80, 80);
      g.destroy();
    }
    const p = this.player, fy = this.L.floors[a.floor];
    // devant João, ou de l'autre côté s'il a le dos au mur : il doit faire quelques pas pour le prendre
    const from = p.floor === a.floor ? p.x : a.x;
    let tx = from + 100 * (p.dir || 1);
    if (tx < MIN_X + 20 || tx > MAX_X - 20) tx = from - 100 * (p.dir || 1);
    tx = Phaser.Math.Clamp(tx, MIN_X + 20, MAX_X - 20);
    const x0 = a.x, y0 = a.headY + 20, y1 = fy - 24;
    const img = this.add.image(x0, y0, a.gift).setScale(0.5).setDepth(30);
    const es = { kind: a.gift, floor: a.floor, x: tx, img, ready: false };
    this.espresso = es;
    sfx.toss();
    this.tweens.addCounter({
      from: 0, to: 1, duration: 650,
      onUpdate: (tw) => {
        const t = tw.getValue();
        img.setPosition(x0 + (tx - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 90).setAngle(t * 360);
      },
      onComplete: () => {
        es.ready = true;
        img.setAngle(0);
        sfx.bip();
        this.tweens.add({ targets: img, y: y1 - 8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      },
    });
  }

  updatePower(dt) {
    this.halo.clear();
    this.powerBar?.clear();
    if (this.power <= 0) return;
    this.power -= dt;
    const p = this.player;
    if (this.power <= 0 || this.ended) {
      this.power = 0;
      setMusicRate(1);
      if (!this.ended) p.spr.setAlpha(1);
      return;
    }
    const blink = this.power < 2 && Math.floor(this.power * 8) % 2;
    this.halo.fillStyle(COL.gold, blink ? 0.12 : 0.32);
    this.halo.fillCircle(p.x, p.y - 44 * this.sk, 56 * this.sk);
    this.halo.lineStyle(4, COL.gold, blink ? 0.3 : 0.9);
    this.halo.strokeCircle(p.x, p.y - 44 * this.sk, 56 * this.sk);
    const w = (W - 64) * (this.power / 6);
    this.powerBar.fillStyle(COL.gold, 1);
    this.powerBar.fillRoundedRect(32, 122, Math.max(6, w), 6, 3);
  }

  // ---------- conseils (niveaux d'apprentissage) ----------
  // Chaque conseil n'apparaît qu'une fois par partie (registry survit aux redémarrages de scène).
  tip(key, text) {
    const seen = this.registry.get('tips') ?? {};
    if (seen[key] || this.tipBox) return;
    seen[key] = true;
    this.registry.set('tips', seen);
    const t = this.add.text(W / 2, this.topY + 4, text, {
      fontFamily: FONT, fontSize: '21px', fontStyle: 'bold', color: '#172040', backgroundColor: '#f2b84b',
      padding: { x: 16, y: 10 }, align: 'center', wordWrap: { width: W - 80 },
    }).setOrigin(0.5).setDepth(90).setAlpha(0);
    this.tipBox = t;
    sfx.bip();
    this.tweens.add({ targets: t, alpha: 1, y: this.topY + 14, duration: 220 });
    this.time.delayedCall(2600, () => this.tweens.add({ targets: t, alpha: 0, duration: 300, onComplete: () => { t.destroy(); this.tipBox = null; } }));
  }

  checkTips() {
    const p = this.player, L = this.L;
    if (p.state !== 'walk') return;
    if (this.time.now - this.startedAt < 900) return;
    if (this.deaths > 0 && this.assist > 0) this.tip('assist', 'Les ennuis ralentissent un peu. Tu vas y arriver !');
    if (this.enemies.some((e) => e.def.brain === 'rush' && !e.out && e.floor === p.floor)) this.tip('rush', 'Bourrage fonce sur toi, mais ne prend jamais l’escalier : change d’étage !');
    if (this.enemies.some((e) => e.def.brain === 'ghost' && !e.out && e.floor === p.floor)) this.tip('ghost', 'Pivotin bouge quand tu lui tournes le dos : retourne-toi, il se fige !');
    if (this.enemies.some((e) => e.def.brain === 'cart' && !e.out && e.floor === p.floor)) this.tip('cart', 'Accusé livre d’un mur à l’autre et s’arrête 2 s au bout : passe dans son dos !');
    if (this.enemies.some((e) => e.def.brain === 'mimic' && !e.out)) this.tip('ding', 'Ding-Ding copie tes pas : quand tu avances, il avance !');
    if (this.traps.some((t) => t.floor === p.floor && Math.abs(p.x - t.x) < 90)) this.tip('trap', 'Ouvre la trappe (▼) devant un ennui : il tombe dedans et tu passes par-dessus !');
    if (!this.diff.tips) return;
    this.tip('start', 'Ramasse les 8 cafés ☕');
    if (L.stairs.some((s) => s.from === p.floor && Math.abs(p.x - s.bx) < 70)) this.tip('up', 'Au pied de l’escalier : ▲ pour monter');
    else if (L.stairs.some((s) => s.from + 1 === p.floor && Math.abs(p.x - s.tx) < 70)) this.tip('down', 'En haut de l’escalier : ▼ pour descendre');
    else if (L.doors.some((d) => d.floor === p.floor && Math.abs(p.x - d.x) < 60)) this.tip('door', 'Devant une porte : ▲ ou ▼ pour la traverser');
    else if (this.boxes.some((b) => !b.vx && b.floor === p.floor && Math.abs(p.x - b.x) < 130)) this.tip('box', 'Fonce dans le carton : il file et assomme les ennuis !');
  }

  // ---------- règles ----------
  checkPickups() {
    const p = this.player;
    const es = this.espresso;
    if (es?.ready && es.floor === p.floor && p.state === 'walk' && Math.abs(es.x - p.x) < 28) {
      this.espresso = null;
      es.img.destroy();
      if (es.kind === 'chaussons') {
        this.slippers = true;
        this.slipG = this.add.graphics().setDepth(1);
        this.player.spr.setDepth(0.5);
        sfx.espresso();
        this.tipBox?.destroy(); this.tipBox = null;
        this.tip('chaussons', 'Chaussons antidérapants : tu ne glisses plus !');
        return;
      }
      this.power = 6;
      sfx.espresso();
      setMusicRate(1.5);
      this.tipBox?.destroy(); this.tipBox = null;
      this.tip('espresso', 'Double espresso ! 6 secondes : tu fonces et tu assommes les ennuis.');
    }
    for (const r of this.reams) {
      if (r.taken || p.carry || r.floor !== p.floor || p.state !== 'walk' || Math.abs(r.x - p.x) > 26) continue;
      if (r.once) { this.tip('ream_once', 'La dernière ramette ! HOP pour la prendre, ou laisse-la : +500 si tu finis sans elle.'); continue; }
      this.pickReam(p, r);
      }
    for (const c of this.cups) {
      if (c.taken || c.hidden || c.stolen || c.locked || c.floor !== p.floor || p.state !== 'walk') continue;
      if (Math.abs(c.x - p.x) < 26) {
        c.taken = true;
        sfx.cup(this.taken);
        this.taken += 1;
        this.score += 100;
        c.steam.destroy();
        this.tweens.add({ targets: c.cup, y: c.cup.y - 60, scale: 1.5, alpha: 0, duration: 380, ease: 'Back.out' });
        this.refreshHud();
        if (this.taken === this.cups.length) { if (this.exit) this.openExit(); else this.win(); }
      }
    }
  }

  checkHits() {
    const p = this.player;
    if (p.state === 'door' || p.state === 'pole' || p.state === 'rope' || p.state === 'slide' || p.state === 'crawl' || p.jump) return;
    for (const e of this.enemies) {
      if (e.out || e.trapped || e.stun > 0 || e.waitFloor != null) continue;
      if (Math.abs(e.x - p.x) < 28 && Math.abs(e.y - p.y) < 40) {
        if (this.power > 0) this.knockOut(e);
        else return this.hurt();
      }
    }
  }

  hurt() {
    this.diedInDark = !!this.dark && !this.lit && this.darkFloors.includes(this.player.floor);
    this.ended = true;
    stopMusic();
    this.assist = bumpAssist(1);
    const p = this.player;
    p.spr.setTexture('joao_triste').setFlipX(false).setAlpha(1);
    sfx.hit();
    this.tweens.add({ targets: p.spr, y: p.spr.y - 30, duration: 220, yoyo: true, ease: 'Quad.out' });
    if (this.diff.keepCups && this.lives > 1) this.tip('kept', 'Pas grave ! Tes cafés restent gagnés.');
    const lives = this.lives - 1;
    this.time.delayedCall(1500, () => {
      if (lives > 0) {
        this.cameras.main.fadeOut(300, 23, 32, 64);
        const kept = this.diff.keepCups ? this.cups.map((c, i) => (c.taken ? i : -1)).filter((i) => i >= 0) : [];
        const score = this.diff.keepCups ? this.scoreAtStart + kept.length * 100 : this.scoreAtStart;
        this.time.delayedCall(320, () => this.scene.restart({ level: this.levelIndex, lives, score, kept, scoreAtStart: this.scoreAtStart, deaths: this.deaths + 1, lit: this.lit, reamUsed: this.reamUsed, darkDeaths: this.darkDeaths + (this.diedInDark ? 1 : 0) }));
      } else {
        this.lives = 0;
        this.refreshHud();
        this.panel('Pas grave !', 'Un bon café, et on reprend.', 'Rejouer', () => this.scene.restart({ level: this.levelIndex, lives: 5, score: 0 }));
      }
    });
  }

  win() {
    this.ended = true;
    if (this.onceReam && !this.reamUsed) {
      this.score += 500; this.refreshHud();
      const t = this.add.text(W / 2, this.topY + 160, 'Ramette économisée ! +500', {
        fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: '#3a1f2b', backgroundColor: '#f2b84b', padding: { x: 10, y: 6 },
      }).setOrigin(0.5).setDepth(42);
      this.tweens.add({ targets: t, y: t.y - 20, alpha: 0, delay: 1800, duration: 500, onComplete: () => t.destroy() });
    }
    saveWin(this.levelIndex, this.score, LEVELS.length);
    stopMusic();
    if (this.deaths === 0) bumpAssist(-1);
    const p = this.player;
    if (!this.exitDone) {
      p.spr.setTexture('joao_cafe').setFlipX(false).setAlpha(1);
      sfx.win();
      this.tweens.add({ targets: p.spr, y: p.spr.y - 24, duration: 260, yoyo: true, repeat: 2, ease: 'Quad.out' });
    }
    if (this.L.finale === 'picnic') this.picnic();
    if (this.L.finale === 'rainbow') this.rainbow();
    if (this.L.finale === 'snowman') this.snowman();
    if (this.L.finale === 'bridge') this.bridge();
    if (this.L.finale === 'lights') this.cityLights();
    if (this.L.finale === 'poster') this.poster();
    if (this.L.finale === 'concert') this.concert();
    if (['bateau', 'toboggan', 'glisse', 'canape', 'electricien'].includes(this.L.finale)) finaleVivant(this, this.L.finale);
    if (this.L.finale === 'electricien') this.cityLights();
    // la scène de fin a le temps d'être vue avant le panneau
    this.time.delayedCall(this.L.finale === 'concert' ? 6000 : this.L.finale ? 2800 : 1300, () => {
      const next = LEVELS[this.levelIndex + 1];
      const debut = this.registry.get('runStart') ?? Date.now();
      apresVictoire({ score: this.score, niveau: this.L.num, duree_s: Math.round((Date.now() - debut) / 1000) });
      if (next) this.panel('Niveau terminé !', `${this.score} pts`, 'Niveau suivant', () => this.scene.restart({ level: this.levelIndex + 1, lives: Math.min(9, this.lives + 1), score: this.score }));
      else this.panel('Niveau terminé !', `${this.score} pts · le niveau ${this.L.num + 1} arrive bientôt`, 'Rejouer', () => this.scene.restart({ level: this.levelIndex, lives: 5, score: 0 }));
    });
  }

  panel(title, sub, cta, onCta) {
    const box = this.add.container(W / 2, H / 2 - 40).setDepth(100);
    const g = this.add.graphics();
    g.fillStyle(0x0d1226, 0.92);
    g.fillRoundedRect(-230, -110, 460, 270, 24);
    g.lineStyle(4, COL.gold);
    g.strokeRoundedRect(-230, -110, 460, 270, 24);
    const t = this.add.text(0, -58, title, { fontFamily: FONT, fontSize: '34px', fontStyle: 'bold', color: '#fff6e6' }).setOrigin(0.5);
    const s = this.add.text(0, -12, sub, { fontFamily: FONT, fontSize: '18px', color: '#f2b84b' }).setOrigin(0.5);
    const btn = this.add.text(0, 58, `  ${cta}  `, { fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color: '#172040', backgroundColor: '#f2b84b', padding: { x: 18, y: 10 } })
      .setOrigin(0.5).setInteractive({ useHandCursor: true });
    // un toucher sur une fenêtre du classement ne doit pas traverser jusqu'au bouton du dessous
    const libre = () => !document.querySelector('.jj-voile.ouvert');
    btn.on('pointerdown', () => { if (libre()) { sfx.bip(); onCta(); } });
    this.input.keyboard.once('keydown-ENTER', () => { sfx.bip(); onCta(); });
    const top = this.add.text(0, 124, '🏆 Classement', { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: '#fff6e6', padding: { x: 14, y: 10 } })
      .setOrigin(0.5).setInteractive({ useHandCursor: true });
    top.on('pointerdown', () => { if (libre()) { sfx.bip(); ouvrirClassement(); } });
    box.add([g, t, s, btn, top]);
    box.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 260, ease: 'Back.out' });
  }
}
