import { VERSION } from '../nouveautes.js';
import Phaser from 'phaser';
import { unlockAudio, sfx } from '../sfx.js';
import { FONT, makeTextures, drawBackground } from '../draw.js';
import { W, H, Z, OY } from '../levels.js';
import { loadProgress } from '../progress.js';

export class Title extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.cameras.main.setZoom(Z).centerOn(W / 2, H / 2);
    makeTextures(this);
    drawBackground(this);
    this.started = false;

    this.add.text(W / 2, 150 + OY, 'SILVA\n@ THE OFFICE', { fontFamily: FONT, fontSize: '68px', fontStyle: 'bold', color: '#fff6e6', stroke: '#3a1f2b', strokeThickness: 12, align: 'center', lineSpacing: -6 }).setOrigin(0.5);
    this.add.text(W / 2, 262 + OY, 'Ramasse les 8 cafés.\nÉvite les ennuis de bureau.', { fontFamily: FONT, fontSize: '21px', color: '#f2b84b', align: 'center', lineSpacing: 6 }).setOrigin(0.5);

    const joao = this.add.image(W / 2, 660 + OY, 'joao_eureka').setOrigin(0.5, 1).setScale(1.2);
    this.tweens.add({ targets: joao, y: 648 + OY, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const pou = this.add.image(110, 400 + OY, 'pourriel_face').setScale(0.42);
    this.tweens.add({ targets: pou, y: 380 + OY, angle: 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const gob = this.add.image(420, 660 + OY, 'gobetout_profil').setOrigin(0.5, 1).setScale(0.42);
    this.tweens.add({ targets: gob, x: 450, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    for (let i = 0; i < 3; i++) {
      const c = this.add.image(W / 2 - 90 + i * 90, 720 + OY, 'cup').setScale(1.1);
      this.tweens.add({ targets: c, y: 708 + OY, duration: 600, delay: i * 150, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    this.add.text(W / 2, 852 + OY, 'Envie de jouer à la voix ? Touche le micro, en bas du jeu.', { fontFamily: FONT, fontSize: '15px', color: '#c9cbe0' }).setOrigin(0.5);
    const play = this.add.text(W / 2, 800 + OY, 'Touche l’écran pour jouer', { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: '#fff6e6' }).setOrigin(0.5);
    this.tweens.add({ targets: play, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });

    const inst = this.add.text(W / 2, 900 + OY, 'Installer le jeu comme une app ↗', { fontFamily: FONT, fontSize: '19px', fontStyle: 'bold', color: '#f2b84b', backgroundColor: '#0d1226', padding: { x: 16, y: 10 } })
      .setOrigin(0.5).setInteractive({ useHandCursor: true });
    inst.on('pointerdown', (ptr, x, y, ev) => { ev.stopPropagation(); this.started = true; window.location.href = 'install.html'; });

    const infos = this.add.text(W / 2, 940 + OY, `Confidentialité et mentions légales · v${VERSION}`, { fontFamily: FONT, fontSize: '15px', color: '#fff6e6', padding: { x: 16, y: 8 } })
      .setOrigin(0.5).setInteractive({ useHandCursor: true });
    infos.on('pointerdown', (ptr, x, y, ev) => { ev.stopPropagation(); this.started = true; window.location.href = 'confidentialite.html'; });

    const go = () => {
      if (this.started) return;
      this.started = true;
      unlockAudio(); // iOS n'autorise le son qu'après un geste de l'utilisateur
      sfx.start();
      this.cameras.main.fadeOut(300, 23, 32, 64);
      // premier lancement : directement dans le jeu ; ensuite : choix du niveau
      this.time.delayedCall(320, () => (loadProgress().unlocked > 0 ? this.scene.start('Levels') : this.scene.start('Game', { level: 0, lives: 5, score: 0 })));
    };
    this.input.on('pointerdown', go);
    this.input.keyboard.once('keydown-ENTER', go);
    this.input.keyboard.once('keydown-SPACE', go);
  }
}
