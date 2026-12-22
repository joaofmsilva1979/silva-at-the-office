import Phaser from 'phaser';
import { sfx, startMusic } from '../sfx.js';
import { FONT, COL, makeTextures, drawBackground, drawIcon } from '../draw.js';
import { LEVELS, W, H, Z, SAFE } from '../levels.js';
import { loadProgress } from '../progress.js';
import { ouvrirClassement } from '../classement.js';
import { ouvrirCommentJouer } from '../aide.js';

// Choix du niveau : on reprend où on s'était arrêté, ou on rejoue un niveau déjà gagné.
export class Levels extends Phaser.Scene {
  constructor() { super('Levels'); }

  create() {
    this.cameras.main.setZoom(Z).centerOn(W / 2, H / 2);
    makeTextures(this);
    drawBackground(this, false);
    const prog = loadProgress();
    startMusic('menu');
    const top = 40 + SAFE.top;

    const back = this.add.graphics();
    back.fillStyle(0xfff6e6, 1); back.fillCircle(52, top + 4, 25);
    drawIcon(back, 'home', 52, top + 4, 1.1, COL.ink);
    this.add.zone(52, top + 4, 58, 58).setInteractive({ useHandCursor: true }).on('pointerdown', () => { sfx.bip(); this.scene.start('Title'); });

    const cup = this.add.graphics();
    cup.fillStyle(0xfff6e6, 1); cup.fillCircle(W - 52, top + 4, 25);
    this.add.text(W - 52, top + 5, '🏆', { fontSize: '24px' }).setOrigin(0.5);
    this.add.zone(W - 52, top + 4, 58, 58).setInteractive({ useHandCursor: true }).on('pointerdown', () => { sfx.bip(); ouvrirClassement(); });
    const aide = this.add.graphics();
    aide.fillStyle(0xfff6e6, 1); aide.fillCircle(W - 118, top + 4, 25);
    drawIcon(aide, 'help', W - 118, top + 4, 1.1, COL.ink);
    this.add.zone(W - 118, top + 4, 58, 58).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      sfx.bip(); ouvrirCommentJouer((k) => this.textures.getBase64(k), this.sys.game.device.input.touch);
    });
    this.add.text(W / 2, top + 80, 'Choisis ton niveau', { fontFamily: FONT, fontSize: '34px', fontStyle: 'bold', color: '#fff6e6', stroke: '#3a1f2b', strokeThickness: 8 }).setOrigin(0.5);

    // Cartes de taille fixe dans une liste qui défile (doigt, molette) : avant, elles se resserraient
    // à chaque nouveau niveau et devenaient illisibles sur iPhone (retour de João, v1.15).
    const listTop = top + 130, listBottom = H - SAFE.bottom - 50;
    const viewH = listBottom - listTop;
    const gap = 132, ch = 112;
    const contentH = LEVELS.length * gap + 12;
    const maxScroll = Math.max(0, contentH - viewH);
    const list = this.add.container(0, listTop);
    const maskG = this.make.graphics({ add: false });
    maskG.fillStyle(0xffffff).fillRect(0, listTop, W, viewH);
    list.setMask(maskG.createGeometryMask());
    // badge NOUVEAU : niveaux ajoutés depuis la dernière visite et pas encore joués
    const vu = localStorage.getItem('jj-nb-niveaux');
    const dejaVus = vu != null ? +vu : localStorage.getItem('jj-progress') ? 11 : LEVELS.length;
    localStorage.setItem('jj-nb-niveaux', String(LEVELS.length));
    LEVELS.forEach((L, i) => {
      const y = 8 + ch / 2 + i * gap;
      const open = i <= prog.unlocked;
      const isNext = i === prog.unlocked;
      const card = this.add.graphics();
      card.fillStyle(open ? 0xfff6e6 : 0x2b3462, open ? 1 : 0.85);
      card.fillRoundedRect(40, y - ch / 2, W - 80, ch, 24);
      card.lineStyle(5, isNext ? COL.gold : COL.ink, 1);
      card.strokeRoundedRect(40, y - ch / 2, W - 80, ch, 24);
      const ink = open ? '#3a1f2b' : '#9aa0c6';
      const t1 = this.add.text(70, y - 22, `Niveau ${L.num}`, { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: open ? '#b8774a' : ink }).setOrigin(0, 0.5);
      const t2 = this.add.text(70, y + 16, L.name, { fontFamily: FONT, fontSize: '28px', fontStyle: 'bold', color: ink }).setOrigin(0, 0.5);
      const best = prog.best[i];
      const right = !open ? 'à débloquer' : best ? `record ${best} pts` : 'à jouer !';
      const t3 = this.add.text(W - 70, y - 22, right, { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: open ? (best ? '#3a1f2b' : '#b8774a') : ink }).setOrigin(1, 0.5);
      list.add([card, t1, t2, t3]);
      if (i >= dejaVus && !prog.best[i]) {
        const b = this.add.text(W - 70, y + 18, 'NOUVEAU', { fontFamily: FONT, fontSize: '15px', fontStyle: 'bold', color: '#3a1f2b', backgroundColor: '#f2b84b', padding: { x: 8, y: 3 } }).setOrigin(1, 0.5);
        list.add(b);
        this.tweens.add({ targets: b, scale: 1.08, duration: 500, yoyo: true, repeat: -1 });
      }
      if (isNext) this.tweens.add({ targets: card, alpha: 0.85, duration: 700, yoyo: true, repeat: -1 });
    });

    // barre de défilement à droite
    const bar = this.add.graphics();
    let scroll = 0;
    const paint = () => {
      list.y = listTop - scroll;
      bar.clear();
      if (!maxScroll) return;
      const th = Math.max(50, viewH * viewH / contentH), ty = listTop + (viewH - th) * (scroll / maxScroll);
      bar.fillStyle(0xfff6e6, 0.18); bar.fillRoundedRect(W - 26, listTop, 8, viewH, 4);
      bar.fillStyle(COL.gold, 0.9); bar.fillRoundedRect(W - 26, ty, 8, th, 4);
    };
    const setScroll = (v) => { scroll = Phaser.Math.Clamp(v, 0, maxScroll); paint(); };
    // ouvre la liste sur le prochain niveau à jouer
    setScroll((Math.min(prog.unlocked, LEVELS.length - 1)) * gap - viewH / 2 + gap / 2);
    this.listScroll = () => scroll;

    // glisser = défiler ; toucher sans glisser = ouvrir le niveau
    let drag = null;
    const zone = this.add.zone(W / 2, listTop + viewH / 2, W, viewH).setInteractive();
    zone.on('pointerdown', (p) => { drag = { y0: p.worldY, s0: scroll, moved: false }; });
    this.input.on('pointermove', (p) => {
      if (!drag || !p.isDown) return;
      if (Math.abs(p.worldY - drag.y0) > 10) drag.moved = true;
      if (drag.moved) setScroll(drag.s0 - (p.worldY - drag.y0));
    });
    this.input.on('pointerup', (p) => {
      const d = drag; drag = null;
      if (!d || d.moved || document.querySelector('.jj-voile.ouvert')) return;
      if (p.worldY < listTop || p.worldY > listBottom || p.worldX < 40 || p.worldX > W - 40) return;
      const i = Math.floor((p.worldY - listTop + scroll - 8) / gap);
      const inCard = (p.worldY - listTop + scroll - 8) - i * gap <= ch;
      if (i < 0 || i >= LEVELS.length || !inCard || i > prog.unlocked) return;
      sfx.start();
      this.scene.start('Game', { level: i, lives: 5, score: 0 });
    });
    this.input.on('wheel', (p, objs, dx, dy) => setScroll(scroll + dy * 0.6));

    this.add.text(W / 2, listBottom + 26, 'Ta progression reste sur ce téléphone.', { fontFamily: FONT, fontSize: '16px', color: '#c9cbe0' }).setOrigin(0.5);
  }
}
