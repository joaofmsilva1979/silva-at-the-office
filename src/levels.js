// Plans originaux. Monde vertical 540×960 (smartphone en portrait) ; floors = surface du sol, de bas en haut.
// La hauteur suit la forme de l'écran (iPhone récent ≈ 540×1170) pour remplir l'écran sans bandes vides ;
// les plans restent dessinés pour 960 et sont centrés verticalement avec OY.
export const W = 540;
export function measureH() {
  const box = document.getElementById('game');
  const ratio = box && box.clientWidth ? box.clientHeight / box.clientWidth : 16 / 9;
  return Math.max(960, Math.min(1400, Math.round(W * ratio)));
}
// Marges système (encoche, Dynamic Island, barre d'accueil) lues auprès du navigateur, en unités du jeu
export const SAFE = { top: 0, bottom: 0 };
export function measureSafe() {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
  document.body.appendChild(d);
  const cs = getComputedStyle(d);
  const box = document.getElementById('game');
  const k = box && box.clientWidth ? W / box.clientWidth : 1;
  let topPx = parseFloat(cs.paddingTop) || 0, botPx = parseFloat(cs.paddingBottom) || 0;
  // iOS (app installée) renvoie parfois 0 au lancement : le bandeau passait sous l'heure et la batterie.
  // Filet de sécurité : sur un iPhone à encoche installé, on applique au moins ses marges standard.
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  const tall = box && box.clientWidth && box.clientHeight / box.clientWidth > 2;
  if (standalone && tall && /iPhone/.test(navigator.userAgent)) { topPx = Math.max(topPx, 59); botPx = Math.max(botPx, 34); }
  const top = Math.round(topPx * k), bottom = Math.round(botPx * k);
  d.remove();
  const changed = top !== SAFE.top || bottom !== SAFE.bottom;
  SAFE.top = top; SAFE.bottom = bottom;
  return changed;
}
measureSafe();
// `let` exporté : les scènes voient la nouvelle valeur quand l'écran change de taille (voir main.js)
export let H = measureH();
export let OY = Math.round((H - 960) / 2);
export function setH(h) { H = h; OY = Math.round((H - 960) / 2); }
// Rendu en double résolution : sinon l'écran Retina agrandit un canevas de 540 px et tout devient flou.
export const Z = 2;
export const MIN_X = 52, MAX_X = 488;

export const LEVELS = [
  {
    num: 1,
    name: 'Premier café',
    time: 'dawn',
    // Niveau d'apprentissage : ennemi lent, tasses gardées après une chute, conseils à l'écran.
    // Si on perd dès la première minute, on abandonne : la difficulté monte ensuite niveau par niveau (GDD §4).
    difficulty: { chaseSpeed: 48, patrolSpeed: 50, keepCups: true, tips: true, wakeAfter: 3000 },
    floors: [740, 520, 300],
    start: { floor: 0, x: 60 },
    // un escalier relie l'étage `from` (pied en bx) à l'étage from+1 (haut en tx)
    stairs: [
      { from: 0, bx: 330, tx: 470 },
      { from: 1, bx: 200, tx: 70 },
    ],
    doors: [
      { id: 'A', floor: 0, x: 230, to: 'B' },
      { id: 'B', floor: 2, x: 300, to: 'A' },
    ],
    cups: [
      [0, 140], [0, 300], [0, 480],
      [1, 250], [1, 420],
      [2, 140], [2, 220], [2, 470],
    ],
    boxes: [{ floor: 1, x: 300 }],
    enemies: [
      { type: 'pourriel', floor: 2, x: 400 },
      // s'arrête avant le palier de l'escalier : arriver en haut ne doit pas être un piège
      { type: 'gobetout', floor: 1, x: 380, a: 250, b: 420 },
    ],
  },
  {
    num: 2,
    name: 'La trappe',
    time: 'morning',
    // Une seule nouveauté : la trappe piège (GDD §5). Un cran plus rapide que le niveau 1.
    difficulty: { chaseSpeed: 46, patrolSpeed: 48, keepCups: true, tips: false, wakeAfter: 2500 },
    floors: [740, 520, 300],
    start: { floor: 0, x: 60 },
    // escaliers inversés par rapport au niveau 1 pour changer les trajets
    stairs: [
      { from: 0, bx: 210, tx: 70 },
      { from: 1, bx: 330, tx: 470 },
    ],
    doors: [
      { id: 'A', floor: 0, x: 400, to: 'B' },
      { id: 'B', floor: 2, x: 300, to: 'A' },
    ],
    // ▼ sur la plaque ouvre la trappe 4 s ; un ennemi qui passe dessus reste coincé
    traps: [
      { floor: 2, x: 385 },
      { floor: 1, x: 200 },
    ],
    cups: [
      [0, 140], [0, 300], [0, 480],
      [1, 120], [1, 440],
      [2, 80], [2, 220], [2, 470],
    ],
    reams: [{ floor: 1, x: 250 }],
    boxes: [{ floor: 1, x: 400 }],
    enemies: [
      { type: 'pourriel', floor: 2, x: 140 },
      // sa ronde passe au-dessus de la trappe 2 : c'est là qu'on apprend à le piéger
      { type: 'gobetout', floor: 1, x: 150, a: 140, b: 270 },
    ],
    // la famille fait coucou (aucun effet de jeu) : on fait connaissance
    family: [
      { who: 'eugenie', kind: 'window', floor: 1, x: 110, say: 'Bonne journée, chéri !' },
      { who: 'charlie', kind: 'floor', floor: 2, x: 250, say: 'Allez papa !' },
    ],
  },
  {
    num: 3,
    name: 'Le double espresso',
    time: 'afternoon',
    // Deux nouveautés présentées une à une : Ding-Ding (étage du bas), puis Eugénie (milieu), puis tout ensemble (haut).
    difficulty: { chaseSpeed: 48, patrolSpeed: 50, keepCups: true, tips: false },
    floors: [740, 520, 300],
    start: { floor: 0, x: 60 },
    stairs: [
      { from: 0, bx: 150, tx: 70 },
      { from: 1, bx: 330, tx: 470 },
    ],
    doors: [
      { id: 'A', floor: 0, x: 430, to: 'B' },
      { id: 'B', floor: 2, x: 120, to: 'A' },
    ],
    traps: [{ floor: 0, x: 370 }],
    cups: [
      [0, 230], [0, 480],
      [1, 180], [1, 250], [1, 420],
      [2, 200], [2, 300], [2, 470],
    ],
    reams: [{ floor: 0, x: 300 }],
    boxes: [{ floor: 2, x: 380 }],
    family: [
      { who: 'charlie', kind: 'floor', floor: 0, x: 140, delay: 1200, stay: 4200, say: 'Papa, Ding-Ding te copie ! Ouvre la trappe et recule.' },
      // Eugénie apparaît à cette fenêtre quand João arrive à l'étage
      { who: 'eugenie', kind: 'window', floor: 1, x: 215, say: 'Pour toi !', gift: 'espresso' },
    ],
    enemies: [
      // il imite João et s'arrête au bout (b) : le café 480 n'est atteignable qu'en le piégeant
      { type: 'dingding', floor: 0, x: 330, a: 270, b: 482 },
      // dort tant que João n'a pas atteint l'étage du haut
      { type: 'pourriel', floor: 2, x: 260, waitFloor: 2 },
    ],
  },
  {
    num: 4,
    name: 'Heure de pointe',
    time: 'evening',
    // Nouveauté : Bourrage. 4 étages inégaux, départ en haut à droite, on descend l'immeuble.
    // Cafés gardés après une chute : on garde le jeu doux (retour de João, 2026-12-18).
    difficulty: { chaseSpeed: 50, patrolSpeed: 50, keepCups: true, tips: false },
    floors: [740, 560, 410, 230], // l'étage 1 (Bourrage) est bas de plafond
    start: { floor: 3, x: 480 },
    stairs: [
      { from: 0, bx: 300, tx: 480 },
      { from: 1, bx: 300, tx: 470 },
      { from: 2, bx: 330, tx: 110 },
    ],
    // la porte du haut saute un étage et dépose João chez Bourrage
    doors: [
      { id: 'A', floor: 3, x: 380, to: 'B' },
      { id: 'B', floor: 1, x: 400, to: 'A' },
    ],
    traps: [{ floor: 1, x: 190 }],
    // passage secret ouvert par Charlie : du haut directement en bas
    secretDoors: [
      { id: 'C', floor: 3, x: 225, to: 'D' },
      { id: 'D', floor: 0, x: 480, to: 'C' },
    ],
    family: [
      { who: 'charlie', kind: 'floor', floor: 3, x: 270, delay: 800, say: 'Papa ! Un passage secret !', gift: 'secret' },
      { who: 'eugenie', kind: 'window', floor: 2, x: 420, say: 'Courage, chéri !', gift: 'espresso' },
    ],
    cups: [
      [3, 300], [3, 160],
      [2, 170], [2, 400], [2, 470],
      [1, 70], [1, 140], [1, 440],
      [0, 140], [0, 420],
    ],
    reams: [{ floor: 2, x: 300 }],
    boxes: [{ floor: 1, x: 250 }],
    enemies: [
      { type: 'gobetout', floor: 2, x: 200, a: 90, b: 250 },
      // fonce sur João à son étage, ne prend ni escalier ni porte ; garde le café du recoin (70)
      { type: 'bourrage', floor: 1, x: 100 },
      { type: 'pourriel', floor: 0, x: 70, waitFloor: 0 },
    ],
  },
  {
    num: 5,
    name: 'Dernier courrier',
    time: 'night',
    // Nouveautés : Accusé (chariot du courrier) et l'ascenseur de sortie. 3 grands étages, départ au centre,
    // aller-retour : Ding-Ding barre le bas, on y revient par l'escalier de droite jusqu'à l'ascenseur.
    difficulty: { chaseSpeed: 52, patrolSpeed: 50, keepCups: true, tips: false, wakeAfter: 5000 },
    floors: [740, 500, 260],
    start: { floor: 1, x: 250 },
    stairs: [
      { from: 0, bx: 420, tx: 300 },
      { from: 1, bx: 200, tx: 110 },
    ],
    doors: [
      { id: 'A', floor: 1, x: 60, to: 'B' },
      { id: 'B', floor: 0, x: 130, to: 'A' },
    ],
    traps: [{ floor: 2, x: 300 }],
    exit: { floor: 0, x: 470 },
    family: [
      { who: 'charlie', kind: 'floor', floor: 1, x: 340, delay: 800, stay: 3800, say: 'Papa, le dernier café allume l’ascenseur !' },
      { who: 'eugenie', kind: 'window', floor: 2, x: 400, say: 'Un dernier pour la route !', gift: 'espresso' },
    ],
    cups: [
      [2, 220], [2, 330], [2, 420],
      [1, 110], [1, 360], [1, 420],
      [0, 60], [0, 230], [0, 380],
    ],
    // derrière l'arrivée de l'escalier : le lancer est un choix, pas un accident
    reams: [{ floor: 1, x: 270 }],
    boxes: [{ floor: 2, x: 60 }],
    enemies: [
      // traverse le haut d'un mur à l'autre et livre 2 s à chaque bout ; on passe dans son dos
      { type: 'accuse', floor: 2, x: 160, a: 160, b: 470 },
      // copie João ; garde le milieu du bas : par la porte B à gauche, par l'escalier à droite
      { type: 'dingding', floor: 0, x: 260, a: 170, b: 330 },
      { type: 'pourriel', floor: 1, x: 480 },
    ],
  },
  {
    num: 6,
    name: 'Pause déjeuner',
    time: 'noon',
    // Nouveautés : Pivotin (bouge quand on lui tourne le dos) et Popcorn (aboie, fige Pivotin, déniche le café caché).
    // 4 étages réguliers, départ en bas à gauche, montée en zigzag jusqu'à la terrasse.
    difficulty: { chaseSpeed: 52, patrolSpeed: 52, keepCups: true, tips: false },
    floors: [760, 590, 420, 250],
    start: { floor: 0, x: 60 },
    stairs: [
      { from: 0, bx: 320, tx: 440 },
      { from: 1, bx: 100, tx: 220 },
      { from: 2, bx: 60, tx: 200 },
    ],
    doors: [],
    traps: [{ floor: 2, x: 250 }],
    dog: { floor: 2, x: 170 },
    hiddenCup: [2, 400],
    finale: 'picnic',
    family: [
      { who: 'charlie', kind: 'floor', floor: 0, x: 150, delay: 800, stay: 3800, say: 'Papa, ne tourne pas le dos au fauteuil !' },
      { who: 'eugenie', kind: 'window', floor: 1, x: 450, say: 'Une pause, chéri ?', gift: 'espresso' },
    ],
    cups: [
      [3, 120], [3, 330], [3, 460],
      [2, 140], [2, 300],
      [1, 60], [1, 470],
      [0, 230], [0, 330],
    ],
    // lancé vers la gauche depuis la droite, il assomme Gobetout
    reams: [{ floor: 0, x: 410 }],
    boxes: [{ floor: 1, x: 380 }],
    enemies: [
      { type: 'gobetout', floor: 1, x: 200, a: 150, b: 270 },
      { type: 'pivotin', floor: 2, x: 470 },
      // à gauche de l'arrivée sur la terrasse : João arrive en lui tournant le dos
      { type: 'pivotin', floor: 3, x: 52 },
    ],
  },
  {
    num: 7,
    name: 'L’averse',
    time: 'rain',
    // Nouveauté : Pourriel le chapardeur (chipe un café, le lâche quand on l'arrête).
    // 5 étages, départ en haut à gauche, descente en zigzag jusqu'au hall.
    difficulty: { chaseSpeed: 54, patrolSpeed: 52, keepCups: true, tips: false },
    floors: [780, 640, 500, 360, 220],
    start: { floor: 4, x: 60 },
    stairs: [
      { from: 0, bx: 60, tx: 160 },
      { from: 1, bx: 320, tx: 440 },
      { from: 2, bx: 240, tx: 120 },
      { from: 3, bx: 340, tx: 460 },
    ],
    doors: [],
    traps: [{ floor: 2, x: 340 }],
    finale: 'rainbow',
    family: [
      { who: 'charlie', kind: 'floor', floor: 1, x: 200, delay: 600, stay: 3500, say: 'Papa, il pleut ! J’ai pris le parapluie !' },
      { who: 'eugenie', kind: 'window', floor: 3, x: 420, say: 'Un café chaud, chéri ?', gift: 'espresso' },
    ],
    cups: [
      [4, 200], [4, 330],
      [3, 60], [3, 200], [3, 470],
      [2, 80], [2, 420],
      [1, 60], [1, 470],
      [0, 260], [0, 400],
    ],
    reams: [{ floor: 4, x: 130 }, { floor: 1, x: 410 }],
    // João arrive au 1er à droite du carton : en marchant à gauche il l'envoie sur Bourrage
    boxes: [{ floor: 1, x: 260 }],
    enemies: [
      { type: 'pourriel', thief: true, floor: 3, x: 120, waitFloor: 3 },
      { type: 'pivotin', floor: 2, x: 480 },
      { type: 'bourrage', floor: 1, x: 90 },
      { type: 'pourriel', thief: true, floor: 0, x: 470, waitFloor: 0 },
    ],
  },
  {
    num: 8,
    name: 'La descente',
    time: 'snow',
    // Nouveauté : la barre de pompier, du haut jusqu'au hall, aller simple.
    // On monte en zigzag ; le poteau ramène en bas et sonne Gobetout : à garder pour la fin.
    difficulty: { chaseSpeed: 54, patrolSpeed: 52, keepCups: true, tips: false },
    floors: [760, 570, 380, 190],
    start: { floor: 0, x: 470 },
    stairs: [
      { from: 0, bx: 380, tx: 480 },
      { from: 1, bx: 260, tx: 160 },
      { from: 2, bx: 330, tx: 440 },
    ],
    poles: [{ top: 3, bottom: 0, x: 70 }],
    doors: [],
    traps: [{ floor: 2, x: 390 }],
    finale: 'snowman',
    family: [
      { who: 'charlie', kind: 'floor', floor: 1, x: 300, delay: 600, stay: 4200, say: 'Papa, le poteau des pompiers est en haut ! Garde-le pour la fin.' },
      { who: 'eugenie', kind: 'window', floor: 2, x: 230, say: 'Un café pour le froid ?', gift: 'espresso' },
    ],
    cups: [
      [0, 130], [0, 200], [0, 270],
      [1, 60], [1, 360],
      [2, 90], [2, 470],
      [3, 220], [3, 340],
    ],
    reams: [{ floor: 1, x: 430 }],
    boxes: [],
    enemies: [
      { type: 'gobetout', floor: 0, x: 200, a: 60, b: 300 },
      { type: 'pourriel', floor: 1, x: 120, waitFloor: 1 },
      { type: 'dingding', floor: 2, x: 420, a: 360, b: 482 },
      { type: 'accuse', floor: 3, x: 300, a: 140, b: 468 },
    ],
  },
  {
    num: 9,
    name: 'Chantier au 3e',
    time: 'autumn',
    // Nouveauté : la corde au-dessus d'un trou de chantier (barrières : on ne tombe jamais).
    // Accusé garde l'autre côté : attendre qu'il s'éloigne, ou le sonner avec la ramette lancée par-dessus le trou.
    difficulty: { chaseSpeed: 54, patrolSpeed: 52, keepCups: true, tips: false },
    floors: [790, 570, 400, 250],
    start: { floor: 1, x: 470 },
    stairs: [
      { from: 0, bx: 300, tx: 200 },
      { from: 1, bx: 330, tx: 420 },
      { from: 2, bx: 200, tx: 110 },
    ],
    holes: [{ floor: 3, a: 170, b: 240 }],
    poles: [{ top: 3, bottom: 0, x: 482 }],
    doors: [],
    traps: [{ floor: 2, x: 260 }],
    finale: 'bridge',
    family: [
      { who: 'charlie', kind: 'floor', floor: 3, x: 95, delay: 300, stay: 4500, say: 'Papa, attends que le chariot s’éloigne, puis HOP sur la corde !' },
      { who: 'eugenie', kind: 'window', floor: 2, x: 380, say: 'Un café avant le chantier ?', gift: 'espresso' },
    ],
    cups: [
      [0, 100], [0, 180], [0, 380],
      [1, 160], [1, 400],
      [2, 60], [2, 340],
      [3, 140], [3, 360], [3, 420],
    ],
    reams: [{ floor: 3, x: 70 }],
    boxes: [{ floor: 1, x: 260 }],
    enemies: [
      { type: 'gobetout', floor: 0, x: 140, a: 60, b: 250 },
      { type: 'bourrage', floor: 1, x: 90 },
      { type: 'pourriel', floor: 2, x: 300, waitFloor: 2 },
      { type: 'accuse', floor: 3, x: 420, a: 320, b: 470 },
    ],
  },
  {
    num: 10,
    name: 'Panne de courant',
    time: 'blackout',
    // Nouveauté : le tableau électrique. Le 3e et le 4e restent noirs (lampe autour de João, yeux des ennuis)
    // tant que le levier n'est pas levé. Allumer d'abord (plus sûr) ou oser le noir (plus court).
    difficulty: { chaseSpeed: 54, patrolSpeed: 52, keepCups: true, tips: false },
    floors: [800, 650, 520, 390, 250],
    start: { floor: 2, x: 60 },
    stairs: [
      { from: 0, bx: 200, tx: 90 },
      { from: 1, bx: 340, tx: 450 },
      { from: 2, bx: 330, tx: 440 },
      { from: 3, bx: 200, tx: 90 },
    ],
    switches: [{ floor: 0, x: 475, lights: [3, 4] }],
    doors: [],
    traps: [{ floor: 0, x: 280 }],
    dog: { floor: 4, x: 250 },
    hiddenCup: [4, 400],
    finale: 'lights',
    family: [
      { who: 'charlie', kind: 'floor', floor: 0, x: 110, delay: 300, stay: 4500, say: 'Papa, le tableau électrique est là ! Lève le levier rouge !' },
      { who: 'eugenie', kind: 'window', floor: 2, x: 230, say: 'Un café à la bougie ?', gift: 'espresso' },
    ],
    cups: [
      [0, 330], [0, 430],
      [1, 250], [1, 470],
      [2, 180], [2, 400],
      [3, 60], [3, 250], [3, 480],
      [4, 330],
    ],
    reams: [{ floor: 2, x: 260 }],
    boxes: [],
    enemies: [
      { type: 'dingding', floor: 0, x: 340, a: 250, b: 400 },
      { type: 'gobetout', floor: 1, x: 200, a: 150, b: 320 },
      { type: 'pourriel', floor: 3, x: 120, waitFloor: 3 },
      { type: 'pivotin', floor: 4, x: 470 },
    ],
  },
  {
    num: 11,
    name: 'Dernière ramette',
    time: 'fog',
    // Nouveauté : une seule ramette, sans retour une fois qu'elle a touché un ennui (un tir raté se ramasse).
    // Bourrage (1er, carton) et Accusé (3e, trappe) : à qui la donner ? +500 si on finit sans l'utiliser.
    difficulty: { chaseSpeed: 54, patrolSpeed: 52, keepCups: true, tips: false },
    floors: [790, 610, 450, 290],
    start: { floor: 0, x: 340 },
    stairs: [
      { from: 0, bx: 380, tx: 480 },
      { from: 1, bx: 220, tx: 110 },
      { from: 2, bx: 360, tx: 470 },
    ],
    doors: [],
    traps: [{ floor: 3, x: 270 }],
    finale: 'poster',
    family: [
      { who: 'charlie', kind: 'floor', floor: 0, x: 440, delay: 300, stay: 4500, say: 'Papa, c’est la dernière ramette ! Garde-la pour le plus coriace.' },
      { who: 'eugenie', kind: 'window', floor: 2, x: 250, say: 'Un café avant le concert ?', gift: 'espresso' },
    ],
    cups: [
      [0, 120], [0, 470],
      [1, 60], [1, 150], [1, 300],
      [2, 60], [2, 200], [2, 420],
      [3, 60], [3, 480],
    ],
    reams: [{ floor: 0, x: 290, once: true }],
    boxes: [{ floor: 1, x: 360 }],
    enemies: [
      { type: 'gobetout', floor: 0, x: 150, a: 60, b: 215 },
      { type: 'bourrage', floor: 1, x: 90 },
      { type: 'pourriel', floor: 2, x: 330, waitFloor: 2 },
      { type: 'accuse', floor: 3 },
    ],
  },
  {
    num: 12,
    name: 'Le concert sur le toit',
    time: 'summer',
    // Niveau-bilan de la saison 1 : rien de nouveau. Barre, corde, sono (tableau), dernière ramette, trappe, carton,
    // les 6 ennuis. Fin : concert, la famille et les ennuis dansent, « Fin de la saison 1 ».
    difficulty: { chaseSpeed: 54, patrolSpeed: 52, keepCups: true, tips: false },
    floors: [800, 650, 520, 390, 250],
    start: { floor: 0, x: 450 },
    stairs: [
      { from: 0, bx: 200, tx: 90 },
      { from: 1, bx: 340, tx: 450 },
      { from: 2, bx: 200, tx: 90 },
      { from: 3, bx: 440, tx: 330 },
    ],
    doors: [],
    traps: [{ floor: 1, x: 180 }],
    holes: [{ floor: 3, a: 150, b: 220 }],
    poles: [{ top: 4, bottom: 1, x: 485 }],
    switches: [{ floor: 4, x: 140, lights: [], kind: 'sono' }],
    dog: { floor: 4, x: 300 },
    hiddenCup: [4, 250],
    finale: 'concert',
    family: [
      { who: 'charlie', kind: 'floor', floor: 4, x: 200, delay: 300, stay: 4000, say: 'Papa, j’ai apporté ta guitare ! Branche la sono !' },
      { who: 'eugenie', kind: 'window', floor: 2, x: 250, say: 'Pour tenir tout le concert !', gift: 'espresso' },
    ],
    cups: [
      [0, 100], [0, 300],
      [1, 150], [1, 330], [1, 430],
      [2, 120], [2, 400],
      [3, 60], [3, 470],
      [4, 60], [4, 420],
    ],
    reams: [{ floor: 2, x: 300, once: true }],
    boxes: [{ floor: 0, x: 360 }],
    enemies: [
      { type: 'dingding', floor: 0, x: 110, a: 60, b: 165 },
      { type: 'bourrage', floor: 1, x: 260 },
      { type: 'pourriel', floor: 2, x: 330, waitFloor: 2 },
      { type: 'gobetout', floor: 3, x: 360, a: 310, b: 410 },
      { type: 'accuse', floor: 4, a: 60, b: 260 },
      { type: 'pivotin', floor: 4, x: 400 },
    ],
  },
  // ---------- saison 2 : L'immeuble vit ----------
  {
    num: 13,
    name: 'Dégât des eaux',
    time: 'spring',
    // Étage inondé (index 3) : João glisse et ne saute pas. Vanne au sous-sol (index 0), gardée par Accusé.
    difficulty: { chaseSpeed: 54, patrolSpeed: 52, keepCups: true, tips: false },
    floors: [800, 650, 520, 390, 250],
    start: { floor: 4, x: 60 },
    stairs: [
      { from: 0, bx: 440, tx: 330 },
      { from: 1, bx: 120, tx: 230 },
      { from: 2, bx: 440, tx: 330 },
      { from: 3, bx: 120, tx: 230 },
    ],
    water: { floor: 3 },
    lockedCup: [3, 400],
    switches: [{ floor: 0, x: 75, lights: [], kind: 'vanne' }],
    sleeper: { floor: 4, x: 350 },
    poles: [{ top: 3, bottom: 1, x: 485 }],
    doors: [],
    traps: [{ floor: 2, x: 320 }],
    passants: [{ who: 'accueil', floor: 1, every: 12 }],
    finale: 'bateau',
    family: [
      { who: 'charlie', kind: 'floor', floor: 1, x: 390, delay: 300, stay: 4500, say: 'Papa, la vanne est au sous-sol, la roue rouge !' },
      { who: 'eugenie', kind: 'window', floor: 2, x: 150, say: 'Un café, bien au sec ?', gift: 'espresso' },
    ],
    cups: [
      [0, 160], [0, 270],
      [1, 60], [1, 270],
      [2, 60], [2, 390],
      [3, 60], [3, 230], [3, 400],
      [4, 470],
    ],
    reams: [{ floor: 4, x: 300 }],
    boxes: [],
    enemies: [
      { type: 'accuse', floor: 0, a: 72, b: 400 },
      { type: 'gobetout', floor: 1, x: 250, a: 150, b: 340 },
      { type: 'dingding', floor: 2, x: 290, a: 260, b: 345 },
      { type: 'pourriel', floor: 3, x: 440, waitFloor: 3 },
    ],
  },
  {
    num: 14,
    name: 'Pause pipi',
    time: 'blossom',
    // Toboggan (3 → 1) et WC (0 ↔ 2) : le raccourci n'est ouvert qu'au vert.
    difficulty: { chaseSpeed: 54, patrolSpeed: 52, keepCups: true, tips: false },
    floors: [790, 620, 450, 290],
    start: { floor: 0, x: 60 },
    stairs: [
      { from: 0, bx: 330, tx: 440 },
      { from: 1, bx: 120, tx: 230 },
      { from: 2, bx: 330, tx: 220 },
    ],
    slides: [{ top: 3, bottom: 1, x1: 470, x2: 300 }],
    wc: { floor: 0, busy: 5, dog: true },
    doors: [
      { id: 'A', floor: 0, x: 180, to: 'B', wc: true },
      { id: 'B', floor: 2, x: 460, to: 'A', wc: true },
    ],
    traps: [{ floor: 2, x: 150 }],
    exit: { floor: 1, x: 390 },
    passants: [{ who: 'costume', floor: 2, every: 14 }],
    finale: 'toboggan',
    family: [
      { who: 'charlie', kind: 'floor', floor: 3, x: 410, delay: 300, stay: 4500, say: 'Papa ! Le toboggan ! ▼ et tu files !' },
      { who: 'eugenie', kind: 'window', floor: 2, x: 110, say: 'Tu vas en avoir besoin !', gift: 'espresso' },
    ],
    cups: [
      [0, 120], [0, 270], [0, 480],
      [1, 60], [1, 200], [1, 485],
      [2, 60], [2, 200], [2, 400],
      [3, 60], [3, 340],
    ],
    reams: [{ floor: 2, x: 260 }],
    boxes: [{ floor: 0, x: 380 }],
    enemies: [
      { type: 'gobetout', floor: 0, x: 440, a: 400, b: 480 },
      { type: 'pourriel', floor: 1, x: 150, waitFloor: 1, thief: true },
      { type: 'accuse', floor: 2, a: 72, b: 390 },
      { type: 'bourrage', floor: 3, x: 80 },
    ],
  },
  {
    num: 15,
    name: 'Sol mouillé',
    time: 'heat',
    // Serpillière au 2e : le sol lavé fait filer João jusqu'au bout, et étale Bourrage. Deux toboggans à enchaîner.
    difficulty: { chaseSpeed: 54, patrolSpeed: 52, keepCups: true, tips: false },
    floors: [790, 620, 450, 290],
    start: { floor: 0, x: 60 },
    stairs: [
      { from: 0, bx: 130, tx: 240 },
      { from: 1, bx: 340, tx: 230 },
      { from: 2, bx: 330, tx: 440 },
    ],
    slides: [{ top: 3, bottom: 2, x1: 90, x2: 190 }, { top: 2, bottom: 0, x1: 480, x2: 365 }],
    mop: { floor: 2, a: 80, b: 440 },
    doors: [],
    traps: [{ floor: 1, x: 300 }],
    dog: { floor: 3, x: 260 },
    hiddenCup: [3, 380],
    exit: { floor: 0, x: 275 },
    passants: [{ who: 'accueil', floor: 1, every: 12 }],
    finale: 'glisse',
    family: [
      { who: 'charlie', kind: 'floor', floor: 0, x: 120, delay: 300, stay: 4500, say: 'Papa, attire Bourrage sur le sol mouillé !' },
      { who: 'eugenie', kind: 'window', floor: 3, x: 300, delay: 300, say: 'Tes chaussons, ils accrochent !', gift: 'chaussons' },
    ],
    cups: [
      [0, 180], [0, 420], [0, 485],
      [1, 60], [1, 160], [1, 480],
      [2, 60], [2, 260], [2, 400],
      [3, 200], [3, 480],
    ],
    reams: [{ floor: 1, x: 190 }],
    boxes: [],
    enemies: [
      { type: 'gobetout', floor: 0, x: 450, a: 405, b: 480 },
      { type: 'pourriel', floor: 1, x: 430, waitFloor: 1, thief: true },
      { type: 'bourrage', floor: 2, x: 440 },
      { type: 'pivotin', floor: 3, x: 150 },
    ],
  },
  {
    num: 16,
    name: 'Les déménageurs',
    time: 'september',
    // Canapé à deux porteurs : traverse les étages 1, 3, 0 à tour de rôle, pousse João et sonne les ennuis.
    difficulty: { chaseSpeed: 54, patrolSpeed: 52, keepCups: true, tips: false },
    floors: [800, 650, 520, 390, 250],
    start: { floor: 2, x: 60 },
    stairs: [
      { from: 0, bx: 90, tx: 200 },
      { from: 1, bx: 440, tx: 330 },
      { from: 2, bx: 150, tx: 60 },
      { from: 3, bx: 330, tx: 440 },
    ],
    holes: [{ floor: 2, a: 190, b: 250 }],
    slides: [{ top: 4, bottom: 2, x1: 220, x2: 380 }],
    poles: [{ top: 3, bottom: 0, x: 485 }],
    sofa: { floors: [3, 1, 0] },
    doors: [],
    traps: [{ floor: 1, x: 270 }],
    exit: { floor: 0, x: 405 },
    passants: [{ who: 'accueil', floor: 4, every: 12 }],
    finale: 'canape',
    family: [
      { who: 'charlie', kind: 'floor', floor: 2, x: 110, delay: 300, stay: 4500, say: 'Déjà 3 allers-retours, et ils cherchent encore où le poser !' },
      { who: 'eugenie', kind: 'window', floor: 1, x: 130, say: 'Pause déménagement ?', gift: 'espresso' },
    ],
    cups: [
      [0, 60], [0, 220], [0, 300],
      [1, 60], [1, 300], [1, 480],
      [2, 330], [2, 470],
      [3, 200], [3, 400],
      [4, 60], [4, 350],
    ],
    reams: [{ floor: 3, x: 130 }],
    boxes: [{ floor: 0, x: 330 }],
    enemies: [
      { type: 'gobetout', floor: 0, x: 200, a: 150, b: 290 },
      { type: 'dingding', floor: 1, x: 200, a: 110, b: 300 },
      { type: 'accuse', floor: 2, a: 290, b: 468 },
      { type: 'pourriel', floor: 3, x: 420, waitFloor: 3 },
      { type: 'bourrage', floor: 4, x: 70 },
    ],
  },
  {
    num: 17,
    name: 'L’électricien',
    time: 'dusk',
    // Escabeau au milieu du 2e (▼ pour passer dessous) et coupures de 3 s. Le toboggan ramène à gauche de l'escabeau.
    difficulty: { chaseSpeed: 54, patrolSpeed: 52, keepCups: true, tips: false },
    floors: [800, 650, 520, 390, 250],
    start: { floor: 0, x: 480 },
    stairs: [
      { from: 0, bx: 330, tx: 440 },
      { from: 1, bx: 120, tx: 230 },
      { from: 2, bx: 440, tx: 330 },
      { from: 3, bx: 120, tx: 230 },
    ],
    ladder: { floor: 2, x: 330 },
    cuts: { every: 10, dur: 3, lights: [2, 3, 4] },
    slides: [{ top: 4, bottom: 2, x1: 330, x2: 170 }],
    poles: [{ top: 3, bottom: 1, x: 485 }],
    doors: [],
    traps: [{ floor: 3, x: 270 }],
    dog: { floor: 4, x: 260 },
    hiddenCup: [4, 390],
    exit: { floor: 2, x: 92 },
    passants: [{ who: 'costume', floor: 3, every: 14 }],
    finale: 'electricien',
    family: [
      { who: 'charlie', kind: 'floor', floor: 1, x: 380, delay: 300, stay: 4500, say: 'Papa, passe sous l’escabeau avec ▼ !' },
      { who: 'eugenie', kind: 'window', floor: 3, x: 430, say: 'Un café avant la coupure ?', gift: 'espresso' },
    ],
    cups: [
      [0, 60], [0, 230],
      [1, 60], [1, 330],
      [2, 205], [2, 285], [2, 480],
      [3, 60], [3, 220], [3, 355],
      [4, 60],
    ],
    reams: [{ floor: 1, x: 280 }],
    boxes: [{ floor: 0, x: 400 }],
    enemies: [
      { type: 'accuse', floor: 0, a: 72, b: 290 },
      { type: 'pourriel', floor: 1, x: 180, waitFloor: 1, thief: true },
      { type: 'gobetout', floor: 2, x: 460, a: 400, b: 480 },
      { type: 'bourrage', floor: 3, x: 70 },
      { type: 'pivotin', floor: 4, x: 460 },
    ],
  },
];
