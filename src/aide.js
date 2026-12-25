// Aide « Comment jouer » et fiche de début de niveau, en fenêtres HTML par-dessus le jeu
// (texte net sur tous les écrans, défilement si l'écran est petit).
// Textes validés : APP_JEUX_JOAO/COMMENT_JOUER.md et PRESENTATIONS.md (GDrive).

const lire = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* navigation privée */ } };

export const aideVue = () => lire('jj-aide', false) === true;
export const ficheVue = (num) => lire('jj-fiches', []).includes(num);
const marquerFiche = (num) => { const f = lire('jj-fiches', []); if (!f.includes(num)) ecrire('jj-fiches', [...f, num]); };

// Une seule nouveauté mise en avant par niveau (GDD §4) ; `img` = texture du jeu.
export const FICHES = {
  13: { heure: 'matin de printemps', histoire: 'Dégât des eaux au 2e ! La vanne est au sous-sol.', but: 'Ramasse les 10 tasses.',
    nouveau: [['f_vanne', 'L’<b>eau</b> fait glisser João et l’empêche de sauter. Ferme la <b>vanne rouge</b> (▲ devant) : l’eau s’en va et la tasse grise est enfin prête.']],
    famille: [['charlie_0', 'Charlie sait où est la vanne, Eugénie l’espresso.']] },
  14: { heure: 'midi en fleurs', histoire: 'Tout le monde a la même idée en même temps.', but: 'Ramasse les 11 tasses, puis file à l’ascenseur.',
    nouveau: [['f_toboggan', 'Le <b>toboggan</b> : ▼ sous l’arche rouge, tu descends de 2 étages et tu sonnes ce que tu percutes. On ne le remonte pas.'], ['f_wc', 'La <b>porte des WC</b> : au vert, ▲ et c’est un raccourci. Au rouge, c’est occupé… et ça sort vite !']],
    famille: [['charlie_0', 'Charlie rêve du toboggan, Eugénie l’espresso.']] },
  15: { heure: 'canicule', histoire: 'On lave le 2e à grande eau. Panneau jaune !', but: 'Ramasse les 12 tasses, puis file à l’ascenseur.',
    nouveau: [['f_mop', 'Le <b>sol lavé</b> : tu files tout droit jusqu’au bout. HOP pour en sortir, ou attends que ça sèche. Bourrage s’y étale aussi : attire-le !']],
    famille: [['eugenie_0', 'Eugénie te lance des <b>chaussons</b> qui accrochent.']] },
  16: { heure: 'matin de septembre', histoire: 'Un canapé cherche sa place, étage après étage.', but: 'Ramasse les 12 tasses, puis file à l’ascenseur.',
    nouveau: [['f_sofa', 'Le <b>canapé</b> pousse tout devant lui et ne se saute pas. Il sonne les ennuis : marche derrière, ou change d’étage.']],
    famille: [['charlie_0', 'Charlie compte les allers-retours, Eugénie l’espresso.']] },
  17: { heure: 'soir d’automne', histoire: 'L’électricien répare le 2e. Il prévient avant de couper.', but: 'Ramasse les 12 tasses, puis file à l’ascenseur.',
    nouveau: [['f_escabeau', 'L’<b>escabeau</b> barre le couloir : ▼ tout près pour passer dessous. Toutes les 10 s, <b>noir pendant 3 s</b> : repère les ennuis avant.']],
    famille: [['charlie_0', 'Charlie te guide, Eugénie l’espresso, Popcorn aboie sur Pivotin.']] },
  1: { heure: 'aube', histoire: '6 h du matin. Le bureau dort encore, sauf deux ennuis.', but: 'Ramasse les 8 tasses de café.',
    nouveau: [['pourriel_face', '<b>Pourriel</b>, l’enveloppe à ailes, te poursuit partout.'], ['gobetout_profil', '<b>Gobetout</b>, l’aspirateur, fait ses allers-retours sans te voir.'], ['box', 'Pousse le <b>carton</b> sur eux, ou saute dessus avec HOP.']] },
  2: { heure: 'matin', histoire: 'Les collègues arrivent, Gobetout a pris de la vitesse.', but: 'Ramasse toutes les tasses.',
    nouveau: [['trap', 'La <b>trappe</b> : sur la plaque rayée, ▼ l’ouvre. L’ennui qui passe dessus reste coincé.'], ['ream', 'Une <b>ramette</b> : marche dessus, puis LANCE.']],
    famille: [['eugenie_0', 'Eugénie et Charlie passent te faire coucou.']] },
  3: { heure: 'après-midi', histoire: 'Coup de barre de 15 h.', but: 'Ramasse les 8 tasses.',
    nouveau: [['dingding_face', '<b>Ding-Ding</b>, la notif, te copie : quand tu avances, il avance. Ouvre la trappe et recule.']],
    famille: [['eugenie_0', 'Eugénie te lance un <b>double espresso</b> par la fenêtre : tu sonnes tout ce que tu touches.']] },
  4: { heure: 'soir', histoire: '18 h, tout le monde veut partir en même temps.', but: 'Ramasse les 10 tasses.',
    nouveau: [['bourrage_profil', '<b>Bourrage</b>, la photocopieuse, fonce sur toi à son étage. Roulettes : jamais d’escalier.']],
    famille: [['charlie_0', 'Charlie ouvre un <b>passage secret</b> du haut jusqu’en bas.']] },
  5: { heure: 'nuit', histoire: 'Il ne reste que toi… et le chariot du courrier.', but: 'Ramasse les tasses, puis prends l’ascenseur de sortie.',
    nouveau: [['accuse_profil', '<b>Accusé</b>, le chariot, file d’un mur à l’autre et s’arrête à chaque bout. Passe dans son dos pendant la pause.']],
    famille: [['eugenie_0', 'Eugénie et Charlie t’attendent dans l’ascenseur.']] },
  6: { heure: 'midi', histoire: 'Midi : la famille vient manger avec toi.', but: 'Ramasse les 10 tasses.',
    nouveau: [['pivotin_face', '<b>Pivotin</b>, le fauteuil hanté, avance quand tu lui tournes le dos. Regarde-le : il se fige.']],
    famille: [['popcorn_face', '<b>Popcorn</b> aboie, fige Pivotin et déniche une tasse cachée.']] },
  7: { heure: 'pluie', histoire: 'Orage sur la ville, la famille a pris le parapluie.', but: 'Ramasse les 11 tasses, de haut en bas.',
    nouveau: [['pourriel_face', 'Pourriel devient <b>chapardeur</b> : il vole les tasses. Sonne-le (HOP ou ramette) pour qu’il la lâche.']],
    famille: [['charlie_0', 'Charlie et son parapluie, Eugénie et l’espresso.']] },
  8: { heure: 'matin de neige', histoire: 'Il a neigé toute la nuit, le bureau est tout blanc.', but: 'Ramasse les 9 tasses.',
    nouveau: [['pole', 'La <b>barre de pompier</b>, en haut à gauche : ▼ pour glisser jusqu’au hall. En bas, le choc sonne les ennuis proches. On ne remonte pas par là : <b>finis le haut d’abord !</b>']],
    famille: [['charlie_0', 'Charlie te donne l’astuce, Eugénie l’espresso.']] },
  12: { heure: 'soir d’été', histoire: 'Soir d’été : concert sur le toit ! Ramasse le café pour tout le groupe.', but: 'Ramasse les 12 tasses.',
    nouveau: [['switch', 'Rien de nouveau : tout ce que tu as appris est réuni. Barre, corde, <b>sono</b> à brancher (▲, +200) et dernière ramette.']],
    famille: [['charlie_0', 'Charlie a ta guitare, Eugénie l’espresso, Popcorn garde le dernier étage.']] },
  11: { heure: 'soir de brouillard', histoire: 'Soir de brouillard. Il ne reste qu’une ramette dans tout le bureau.', but: 'Ramasse les 10 tasses.',
    nouveau: [['ream', 'La <b>dernière ramette</b> : HOP (le bouton dit PRENDS) pour la prendre. Lancée sur un ennui, elle ne revient plus ; ratée, elle tombe et se reprend. Ramette en main, HOP lance : plus de saut ! Ou laisse-la : <b>+500</b>.']],
    famille: [['charlie_0', 'Charlie te conseille, Eugénie l’espresso.']] },
  10: { heure: 'nuit de panne', histoire: 'Panne de courant dans tout le quartier ! Le 3e et le 4e sont dans le noir.', but: 'Ramasse les 11 tasses.',
    nouveau: [['switch', 'Le <b>tableau électrique</b>, dans le hall : ▲ pour lever le levier et rallumer. Dans le noir, ta lampe éclaire autour de toi et on voit les yeux des ennuis.']],
    famille: [['charlie_0', 'Charlie te montre le tableau, Eugénie l’espresso, Popcorn aboie sur Pivotin.']] },
  9: { heure: 'automne', histoire: 'Des travaux au 3e : un trou en plein milieu du plancher.', but: 'Ramasse les 10 tasses.',
    nouveau: [['rope', 'La <b>corde</b> : près du trou, HOP (le bouton dit CORDE) et João se balance de l’autre côté. Attends que le chariot s’éloigne, ou lance-lui la ramette d’abord.']],
    famille: [['charlie_0', 'Charlie te donne l’astuce, Eugénie l’espresso.']] },
};

const css = document.createElement('style');
css.textContent = `
.jj-boite.jj-aide{text-align:left;width:min(400px,100%);padding:18px 16px}
.jj-aide h2{text-align:center}
.jj-boite.jj-aide p.jj-micro{font-size:15px;margin:4px 0;text-align:left}
.jj-aide h3{margin:12px 0 2px;font-size:15px;text-transform:uppercase;letter-spacing:.06em;color:#b8774a}
.jj-ligne{display:flex;align-items:center;gap:12px;margin:7px 0;font-size:15.5px;line-height:1.3;text-align:left}
.jj-ligne>span:last-child{flex:1}
.jj-touche{flex:none;min-width:46px;height:46px;border-radius:50%;background:#172040;color:#fff6e6;border:3px solid #f2b84b;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;padding:0 4px;box-sizing:border-box}
.jj-touche.large{border-radius:23px;width:64px;font-size:17px}
.jj-ligne img{flex:none;width:64px;height:46px;object-fit:contain}
.jj-sous{text-align:center;color:#8a6a55;font-size:14px;margin:-2px 0 10px}
.jj-but{background:#ffe6a8;border-radius:12px;padding:10px 12px;font-weight:700;margin:10px 0}`;
document.head.appendChild(css);

const v = document.createElement('div');
v.className = 'jj-voile';
v.innerHTML = '<div class="jj-boite jj-aide" role="dialog" aria-modal="true"></div>';
document.body.appendChild(v);
const boite = v.firstChild;

let suite = null; // action du bouton principal (clavier : Entrée ou espace)
addEventListener('keydown', (e) => {
  if (!v.classList.contains('ouvert') || !suite) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); suite(); }
}, true);

function montrer(html, boutons) {
  boite.innerHTML = html + boutons.map((b, i) => `<button class="jj-btn${b.second ? ' second' : ''}" data-i="${i}">${b.label}</button>`).join('');
  boite.querySelectorAll('button').forEach((el) => el.addEventListener('click', () => boutons[el.dataset.i].go()));
  suite = boutons[0].go;
  boite.scrollTop = 0;
  v.classList.add('ouvert');
}
function fermer() { v.classList.remove('ouvert'); suite = null; }

const ligne = (gauche, texte) => `<div class="jj-ligne">${gauche}<span>${texte}</span></div>`;
const touche = (t, large) => `<span class="jj-touche${large ? ' large' : ''}">${t}</span>`;

function htmlCommentJouer(img, tactile) {
  const im = (k) => `<img src="${img(k)}" alt="">`;
  const T = tactile
    ? { marche: touche('◀ ▶', true), monte: touche('▲ ▼', true), hop: touche('HOP', true), lance: '<b>LANCE</b> (le bouton HOP)' }
    : { marche: touche('← →', true), monte: touche('↑ ↓', true), hop: touche('espace', true), lance: '<b>espace</b>' };
  return `<h2>Comment jouer</h2>
    <div class="jj-but">Ramasse toutes les tasses de café.</div>
    <h3>Bouger</h3>
    ${ligne(T.marche, 'Marcher.')}
    ${ligne(T.monte, 'Escalier, porte, ascenseur. Tout près suffit : João y va seul.')}
    ${ligne(im('f_toboggan'), 'Toboggan : ▼ sous l’arche rouge.')}
    ${ligne(im('trap'), '▼ sur la plaque rayée : la trappe s’ouvre, l’ennui reste coincé.')}
    <h3>Se défendre</h3>
    ${ligne(T.hop, 'Sauter. Retombe sur un ennui : il est <b>sonné 4 s</b>, tu passes.')}
    ${ligne(im('ream'), `Ramette : marche dessus, puis ${T.lance}. L’ennui touché est sonné.`)}
    ${ligne(im('box'), 'Carton : pousse-le sur un ennui, il est sonné.')}
    ${ligne(im('eugenie_0'), 'Espresso d’Eugénie : quelques secondes, tu sonnes tout ce que tu touches.')}
    <h3>Attention</h3>
    ${ligne(im('pourriel_face'), 'Un ennui pas sonné te touche : une vie perdue. La fiche de chaque niveau te dit sa manie.')}
    <h3>Micro (en option)</h3>
    <p class="jj-micro">« gauche », « droite », « stop », « monte », « descends », « porte », « trappe », « lumière », « vanne », « toboggan », « dessous », « saute », « lance ».</p>`;
}

function htmlFiche(L, img) {
  const f = FICHES[L.num];
  if (!f) return `<h2>Niveau ${L.num} · ${L.name}</h2>`;
  const lignes = (l) => l.map(([k, t]) => ligne(`<img src="${img(k)}" alt="">`, t)).join('');
  return `<h2>Niveau ${L.num} · ${L.name}</h2>
    <div class="jj-sous">${f.heure}</div>
    <p style="text-align:center;margin:4px 0">${f.histoire}</p>
    <div class="jj-but">${f.but}</div>
    <h3>Nouveau</h3>${lignes(f.nouveau)}
    ${f.famille ? `<h3>La famille</h3>${lignes(f.famille)}` : ''}`;
}

// Fiche « Comment jouer » seule (écran des niveaux).
export function ouvrirCommentJouer(img, tactile, onClose) {
  montrer(htmlCommentJouer(img, tactile), [{ label: 'Compris', go: () => { ecrire('jj-aide', true); fermer(); onClose?.(); } }]);
}

// Début de niveau : Comment jouer au tout premier lancement, puis la fiche du niveau (une fois par niveau).
// relire = ouverte par le bouton ? en cours de partie.
export function ouvrirFiche(L, img, tactile, onGo, relire = false) {
  const fiche = () => montrer(htmlFiche(L, img), [
    { label: relire ? 'Reprendre' : 'Go !', go: () => { marquerFiche(L.num); fermer(); onGo(); } },
    { label: 'Comment jouer ?', second: true, go: () => montrer(htmlCommentJouer(img, tactile), [{ label: 'Retour au niveau', go: () => { ecrire('jj-aide', true); fiche(); } }]) },
  ]);
  if (!relire && !aideVue()) montrer(htmlCommentJouer(img, tactile), [{ label: 'C’est parti', go: () => { ecrire('jj-aide', true); fiche(); } }]);
  else fiche();
}

export const aideOuverte = () => v.classList.contains('ouvert');
