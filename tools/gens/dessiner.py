# Collègues de la saison 2, dessinés en SVG dans le style de la planche de João
# (contour prune épais, tête = 1/3 de la hauteur, aplats, paupières mi-closes). Personnages inventés.
# Usage : uv run python tools/gens/dessiner.py  → tools/gens/*.svg, puis : rsvg-convert -h 240 <nom>.svg -o public/sprites/gens_<nom>.png
import pathlib
INK = '#2e1520'
OUT = pathlib.Path(__file__).parent

def p(d, fill='none', w=7, extra=''): return f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" {extra}/>'
def c(x, y, r, fill, w=7): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{INK}" stroke-width="{w}"/>'
def plat(d, fill, o=1): return f'<path d="{d}" fill="{fill}" opacity="{o}"/>'

def jambes(pant, ombre, shoe='#f7f3ea', large=0):
    a = 62 - large; b = 198 + large
    s = p(f'M{a} 470 L{b} 470 L{b-4} 656 L{150} 656 L134 520 L126 520 L110 656 L{a+4} 656 Z', pant)
    s += plat(f'M{a+6} 474 L{a+22} 474 L{a+22} 636 L{a+8} 636 Z M152 530 L166 530 L168 636 L154 636 Z', ombre, .55)
    for x, sgn in ((86, -1), (174, 1)):
        s += p(f'M{x-28} 704 Q{x-34+sgn*8} 664 {x-8} 648 L{x+18} 648 Q{x+34+sgn*8} 668 {x+32+sgn*6} 704 Z', shoe)
        s += p(f'M{x-28} 692 L{x+32+sgn*6} 692', w=5)
    return s

def torse(top, ombre, large=0):
    a = 58 - large; b = 202 + large
    s = p(f'M{a+4} 300 Q130 276 {b-4} 300 L{b} 482 Q130 496 {a} 482 Z', top)
    s += plat(f'M{a+7} 306 L{a+24} 300 L{a+22} 480 L{a+5} 478 Z', ombre, .5)
    return s

def bras(top, skin, large=0, pose='bas', manche='courte', tatou=False):
    s = ''
    for sgn in (-1, 1):
        ex = 130 + sgn * (72 + large)      # épaule
        f = lambda x: 130 + sgn * x
        if pose == 'bas':
            mx = f(100 + large)
            s += p(f'M{f(66+large)} 304 Q{f(100+large)} 312 {f(108+large)} 372 L{f(110+large)} 484 L{f(80+large)} 484 L{f(76+large)} 380 Z', skin if manche == 'courte' else top)
            if manche == 'courte': s += p(f'M{f(62+large)} 300 Q{f(100+large)} 304 {f(114+large)} 380 L{f(74+large)} 390 Z', top)
            if tatou: s += plat(f'M{f(84+large)} 404 q10 -10 20 2 q-8 14 -20 -2 M{f(88+large)} 440 q8 -12 18 0 q-6 14 -18 0', '#5b4a48', .8)
            s += c(f(96 + large), 498, 24, skin)
        elif pose == 'porte':              # bras tendus vers l'avant, à hauteur du canapé
            y = 372 if sgn > 0 else 388
            s += p(f'M{f(60+large)} 304 Q{f(100+large)} 306 {f(96+large)} {y+18} L{f(60+large)} {y+24} Z', top)
            s += p(f'M{f(92+large)} {y-26} L{f(98+large)} {y+14} L{f(98+large)+34} {y+4} L{f(98+large)+30} {y-34} Z', skin)
            s += c(f(98 + large) + 40, y - 14, 23, skin)
        elif pose == 'haut':               # bras levés vers le plafond
            s += p(f'M{f(56+large)} 330 L{f(82+large)} 300 L{f(150+large)} 176 L{f(124+large)} 160 L{f(60+large)} 270 Z', top)
            s += c(f(140 + large), 148, 23, skin)
    return s

def tete(skin, ombre, dx=8, yeux='mi', sourcils='#2e1520', bouche='sourire', barbe=None, bouc=None, joues=False):
    s = p('M104 270 L104 306 Q130 318 156 306 L156 270 Z', ombre)
    for x in (26, 234): s += c(x, 196, 23, skin) + p(f'M{x-8 if x<99 else x+8} 188 Q{x} 184 {x+6 if x<99 else x-6} 200', w=4)
    s += p('M48 120 Q44 60 130 58 Q216 60 212 120 L210 214 Q200 284 130 288 Q60 284 50 214 Z', skin)
    if barbe: s += p(f'M49 196 Q62 206 70 214 Q{100+dx} 200 {130+dx} 212 Q{160+dx} 200 196 214 Q204 206 211 196 L209 226 Q196 296 130 300 Q64 296 51 226 Z', barbe, 6)
    if bouc: s += p(f'M{102+dx} 230 Q{130+dx} 212 {158+dx} 230 L{154+dx} 270 Q{130+dx} 298 {106+dx} 270 Z', bouc, 5)
    ex = (94 + dx, 164 + dx)
    if yeux == 'dort':
        for x in ex: s += p(f'M{x-22} 176 Q{x} 192 {x+22} 176', w=7)
    elif yeux == 'noires':
        for x in ex: s += p(f'M{x-32} 154 L{x+30} 154 L{x+24} 192 Q{x} 202 {x-24} 192 Z', '#1f1a24', 6) + plat(f'M{x-20} 162 L{x-6} 162 L{x-16} 184 Z', '#ffffff', .35)
        s += p(f'M{ex[0]+28} 160 L{ex[1]-30} 160 M{ex[0]-32} 160 L40 170 M{ex[1]+30} 160 L220 170', w=6)
    else:
        for x in ex:
            s += f'<ellipse cx="{x}" cy="176" rx="24" ry="21" fill="#fff" stroke="{INK}" stroke-width="6"/>' + f'<circle cx="{x+5}" cy="181" r="9" fill="{INK}"/>'
            if yeux == 'mi': s += p(f'M{x-24} 174 Q{x} 146 {x+24} 174 Z', skin, 5)
    if yeux != 'noires':
        for x, sg in ((ex[0], 1), (ex[1], -1)): s += f'<path d="M{x-24} {140 if sg>0 else 134} Q{x} 122 {x+24} {134 if sg>0 else 140}" fill="none" stroke="{sourcils}" stroke-width="11" stroke-linecap="round"/>'
    s += p(f'M{126+dx} 196 Q{146+dx} 208 {128+dx} 212', w=5)
    if joues: s += ''.join(f'<ellipse cx="{x}" cy="226" rx="17" ry="11" fill="#e8604a" opacity=".45"/>' for x in (ex[0]-12, ex[1]+12))
    m = {'sourire': f'M{104+dx} 240 Q{132+dx} 262 {160+dx} 236', 'gene': f'M{108+dx} 246 q10 -9 18 0 q10 9 18 0 q8 -7 12 0', 'effort': f'M{112+dx} 246 Q{132+dx} 236 {152+dx} 246'}
    if bouche == 'o': s += f'<ellipse cx="{132+dx}" cy="246" rx="12" ry="14" fill="#7a2a30" stroke="{INK}" stroke-width="6"/>'
    else: s += p(m[bouche], w=6)
    return s

G = {}
# le dormeur : cheveux longs, gilet vert, chaussettes dépareillées
G['dormeur'] = (p('M44 96 Q30 190 34 268 Q64 290 84 262 L176 262 Q200 290 226 268 Q230 190 216 96 Z', '#5a3a2a')
  + jambes('#6b6f85', '#4f5268', '#8a5a3c') + bras('#5fa67a', '#e8ad82', manche='longue') + torse('#5fa67a', '#3f8560')
  + p('M104 296 L130 350 L156 296 Q130 284 104 296 Z', '#fff6e6', 6) + ''.join(c(130, y, 5, '#f2b84b', 4) for y in (385, 420, 455))
  + tete('#e8ad82', '#c98a62', 4, 'dort', '#4a2e20', 'o')
  + p('M42 170 Q28 60 100 36 Q150 14 196 50 Q232 90 218 172 Q206 120 176 92 Q140 116 118 88 Q70 112 42 170 Z', '#5a3a2a')
  + p('M86 70 Q104 50 128 48', w=4))
# le salarié pressé : chemise, cravate de travers, mèches, journal sous le bras
G['salarie'] = (jambes('#4a4f63', '#363a4b', '#3a2a24') + bras('#a9cdea', '#f2b98c') + torse('#a9cdea', '#82aed0')
  + p('M104 292 L130 318 L156 292 L166 312 L130 334 L94 312 Z', '#ffffff', 6)
  + p('M122 322 L142 324 L156 436 L136 456 L118 430 Z', '#d9483b', 6)
  + p('M182 420 L250 400 L262 462 L194 484 Z', '#f4f1e6', 6) + p('M198 436 L240 424 M202 452 L244 440', w=4) + c(226, 498, 24, '#f2b98c')
  + tete('#f2b98c', '#d4946a', 14, 'ouvert', '#7a4a2a', 'gene')
  + p('M46 150 Q30 96 60 66 L56 40 Q92 44 104 28 Q128 42 150 24 Q166 42 196 38 Q196 58 216 76 Q222 112 214 150 Q200 110 186 98 L160 112 L150 92 L118 114 L106 94 L74 114 Q56 120 46 150 Z', '#8a5632'))
# le ménage : boucles rousses, bandeau, blouse bleu canard, tablier
boucles = ''.join(c(x, y, r, '#b5562e', 6) for x, y, r in ((36,120,30),(30,176,28),(40,232,28),(224,120,30),(230,176,28),(220,232,28),(62,70,32),(104,44,32),(152,42,32),(198,68,32)))
G['menage'] = (boucles + jambes('#2f5f78', '#224a5f', '#f7f3ea') + bras('#3f9fae', '#f6c6a2') + torse('#3f9fae', '#2d7f8c')
  + p('M82 340 L178 340 L188 520 Q130 534 72 520 Z', '#fff6e6', 6) + p('M100 420 L160 420 L156 462 L104 462 Z', '#fff6e6', 5) + p('M84 340 L96 292 M176 340 L164 292', w=6)
  + tete('#f6c6a2', '#dba27c', 14, 'mi', '#8a3f22', 'sourire', joues=True)
  + p('M50 128 Q52 74 100 74 Q130 100 210 128 Q214 66 130 52 Q48 60 50 128 Z', '#b5562e', 6)
  + p('M48 98 Q130 34 212 98 L210 76 Q130 14 50 76 Z', '#f2b84b', 6))
# le déménageur : très costaud, t-shirt orange, barbe, bras tatoués
G['demenageur'] = (jambes('#3d5a8a', '#2c4470', '#c98a4a', 8) + torse('#e8843a', '#c4652a', 22) + bras('#e8843a', '#e0a074', 22, 'porte', tatou=True)
  + p('M92 296 L92 400 M168 296 L168 400', '#none', 0) + p('M78 400 L182 400 L186 484 L74 484 Z', '#3d5a8a', 6) + p('M84 402 L78 298 M176 402 L182 298', w=12)
  + tete('#e0a074', '#bd7e54', 14, 'mi', '#3a2418', 'effort', barbe='#5a3826', joues=True)
  + p('M46 118 Q46 40 130 38 Q214 40 214 118 Z', '#e8843a') + p('M120 106 Q190 92 246 116 Q250 130 236 132 Q180 118 120 122 Z', '#c4652a', 6))
# l'électricien : lunettes de protection noires, bouc, casque jaune, bras levés
G['electricien'] = (jambes('#4a5a7a', '#38465f', '#5a3a2a') + p('M58 470 L202 470 L202 496 L58 496 Z', '#8a5a3a', 6) + p('M70 484 L70 530 L94 530 L94 484 Z', '#a8703f', 5)
  + bras('#3a4666', '#c98a5e', 0, 'haut') + torse('#3a4666', '#2b3550') + p('M62 300 L98 292 L104 486 L60 482 Z', '#f2c230', 6) + p('M198 300 L162 292 L156 486 L200 482 Z', '#f2c230', 6)
  + plat('M63 400 L101 400 L102 420 L62 420 Z M197 400 L159 400 L158 420 L198 420 Z', '#ffffff', .85)
  + p('M272 120 L276 50', '#none', 9) + p('M264 142 L267 96 L283 98 L280 142 Z', '#e0453a', 5)
  + tete('#c98a5e', '#a66c44', 6, 'noires', '#1f1614', 'sourire', bouc='#33231f')
  + p('M40 126 Q36 34 130 30 Q224 34 220 126 Z', '#f2c230') + p('M28 126 Q130 104 232 126 Q236 142 224 142 Q130 122 36 142 Q24 142 28 126 Z', '#d9a51e', 6) + p('M112 34 L112 106 M148 34 L148 106', w=5))

for n, s in G.items():
    s = s.replace('fill="#none"', 'fill="none"')
    (OUT / f'{n}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-30 0 320 716" width="107" height="240">{s}</svg>', encoding='utf8')
print(list(G))
