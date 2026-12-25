import { DESSINS } from './vivant.js';
import { musicPlaying } from './sfx.js';
import { quoiDeNeuf, suivreMisesAJour } from './nouveautes.js';
import Phaser from 'phaser';
import { Title } from './scenes/Title.js';
import { Game } from './scenes/Game.js';
import { Levels } from './scenes/Levels.js';
import { W, H, Z, SAFE, measureH, setH, measureSafe } from './levels.js';

// Tous les textes sont rendus à la résolution du canevas (Z), sinon ils restent flous malgré le zoom.
const factoryText = Phaser.GameObjects.GameObjectFactory.prototype.text;
Phaser.GameObjects.GameObjectFactory.prototype.text = function (x, y, t, style = {}) {
  return factoryText.call(this, x, y, t, { resolution: Z, ...style });
};

class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    this.cameras.main.setZoom(Z).centerOn(W / 2, H / 2);
    this.add.rectangle(W / 2, H / 2, 300, 8, 0xffffff, 0.15);
    const bar = this.add.rectangle(W / 2 - 150, H / 2, 0, 8, 0xf2b84b).setOrigin(0, 0.5);
    this.load.on('progress', (v) => bar.setSize(300 * v, 8));
    const s = (k) => this.load.image(k, `sprites/${k}.png`);
    DESSINS.forEach((n) => s(`gens_${n}`));
    for (let i = 1; i <= 6; i++) s(`joao_marche_${i}`);
    ['joao_cafe', 'joao_triste', 'joao_eureka', 'joao_neutre', 'pourriel_face', 'gobetout_profil', 'dingding_face', 'eugenie_0', 'charlie_0', 'bourrage_profil', 'accuse_profil', 'pivotin_face', 'popcorn_face', 'popcorn_profil', 'popcorn_court_1', 'popcorn_court_2'].forEach(s);
  }
  create() { this.scene.start('Title'); }
}

suivreMisesAJour();
setTimeout(quoiDeNeuf, 1500);

window.jeu = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W * Z,
  height: H * Z,
  backgroundColor: '#172040',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true },
  scene: [Boot, Title, Levels, Game],
});

// iOS (app installée) donne d'abord la taille de l'écran entier, puis retire l'encoche et la barre du bas :
// le jeu, calculé trop haut, se retrouvait réduit avec des bandes vides. On recalcule dès que l'écran se stabilise.
let fitTimer = null;
function refit() {
  clearTimeout(fitTimer);
  fitTimer = setTimeout(() => {
    const g = window.jeu, h = measureH();
    const safeChanged = measureSafe();
    if (Math.abs(h - H) < 2 && !safeChanged) return;
    if (Math.abs(h - H) >= 2) { setH(h); g.scale.setGameSize(W * Z, H * Z); }
    g.scene.getScenes(true).forEach((s) => { if (s.sys.settings.key !== 'Boot') s.scene.restart(s.sys.settings.data); });
  }, 120);
}
window.addEventListener('resize', refit);
window.addEventListener('orientationchange', refit);
window.addEventListener('pageshow', refit);
[300, 1000].forEach((ms) => setTimeout(refit, ms));

window.jeu.safe = SAFE; // inspection et tests (simuler l'encoche)
window.jeu.music = musicPlaying;
