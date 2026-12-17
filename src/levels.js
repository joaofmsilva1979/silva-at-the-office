// Plans originaux. Monde vertical 540×960 (smartphone en portrait) ; floors = surface du sol, de bas en haut.
export const W = 540, H = 960;
export const MIN_X = 52, MAX_X = 488;

export const LEVELS = [
  {
    num: 1,
    name: 'Premier café',
    // Niveau d'apprentissage : ennemi lent, tasses gardées après une chute, conseils à l'écran.
    // Si on perd dès la première minute, on abandonne : la difficulté monte ensuite niveau par niveau (GDD §4).
    difficulty: { chaseSpeed: 48, patrolSpeed: 50, keepCups: true, tips: true },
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
];
