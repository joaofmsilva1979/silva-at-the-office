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

    // les cartes se resserrent quand les niveaux s'ajoutent, pour tenir sur un petit écran
    const gap = Math.min(150, Math.floor((H - SAFE.bottom - top - 250) / LEVELS.length));
    const ch = Math.min(116, gap - 16);
    LEVELS.forEach((L, i) => {
      const y = top + 190 + i * gap;
      const open = i <= prog.unlocked;
      const isNext = i === prog.unlocked;
      const card = this.add.graphics();
      card.fillStyle(open ? 0xfff6e6 : 0x2b3462, open ? 1 : 0.85);
      card.fillRoundedRect(40, y - ch / 2, W - 80, ch, 24);
      card.lineStyle(5, isNext ? COL.gold : COL.ink, 1);
      card.strokeRoundedRect(40, y - ch / 2, W - 80, ch, 24);
      const ink = open ? '#3a1f2b' : '#9aa0c6';
      this.add.text(70, y - 20, `Niveau ${L.num}`, { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: open ? '#b8774a' : ink }).setOrigin(0, 0.5);
      this.add.text(70, y + 14, L.name, { fontFamily: FONT, fontSize: '28px', fontStyle: 'bold', color: ink }).setOrigin(0, 0.5);
      const best = prog.best[i];
      const right = !open ? 'à débloquer' : best ? `record ${best} pts` : 'à jouer !';
      this.add.text(W - 70, y, right, { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: open ? (best ? '#3a1f2b' : '#b8774a') : ink }).setOrigin(1, 0.5);
      if (!open) return;
      if (isNext) this.tweens.add({ targets: card, alpha: 0.85, duration: 700, yoyo: true, repeat: -1 });
      this.add.zone(W / 2, y, W - 80, ch).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        if (document.querySelector('.jj-voile.ouvert')) return;
        sfx.start();
        this.scene.start('Game', { level: i, lives: 5, score: 0 });
      });
    });

    this.add.text(W / 2, top + 190 + LEVELS.length * gap - 20, 'Ta progression reste sur ce téléphone.', { fontFamily: FONT, fontSize: '16px', color: '#c9cbe0' }).setOrigin(0.5);
  }
}
