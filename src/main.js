import Phaser from 'phaser';
import { Title } from './scenes/Title.js';
import { Game } from './scenes/Game.js';
import { W, H } from './levels.js';

class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    const w = this.add.rectangle(W / 2, H / 2, 300, 8, 0xffffff, 0.15);
    const bar = this.add.rectangle(W / 2 - 150, H / 2, 0, 8, 0xf2b84b).setOrigin(0, 0.5);
    this.load.on('progress', (v) => bar.setSize(300 * v, 8));
    const s = (k) => this.load.image(k, `sprites/${k}.png`);
    for (let i = 1; i <= 6; i++) s(`joao_marche_${i}`);
    ['joao_cafe', 'joao_triste', 'joao_eureka', 'joao_neutre', 'pourriel_face', 'gobetout_profil'].forEach(s);
    void w;
  }
  create() { this.scene.start('Title'); }
}

window.jeu = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#172040',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true },
  scene: [Boot, Title, Game],
});
