"""Découpe et détoure les planches GDrive vers public/sprites/.

Usage : uv run --with pillow python tools/sprites.py
Les planches originales ne sont jamais modifiées.
"""
import json
from pathlib import Path
from PIL import Image, ImageDraw

GD = Path.home() / "Library/CloudStorage/GoogleDrive-davisthe8th@gmail.com/My Drive/CLAUDE_AI/APP_JEUX_JOAO/PERSONNAGES"
OUT = Path(__file__).resolve().parent.parent / "public/sprites"
OUT.mkdir(parents=True, exist_ok=True)

H_PERSO = 240  # hauteur cible ; le jeu réduit à l'affichage, ça garde du net sur écran Retina


def trim(im):
    box = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    return im.crop(box)


def scale_h(im, h):
    w = round(im.width * h / im.height)
    return im.resize((w, h), Image.LANCZOS)


def remove_white(im):
    # Remplissage depuis les bords : le blanc intérieur (yeux, papier) est entouré de contour et reste opaque.
    im = im.convert("RGBA")
    W, H = im.size
    for x in range(0, W, 8):
        for y in (0, H - 1):
            if im.getpixel((x, y))[3] and min(im.getpixel((x, y))[:3]) > 225:
                ImageDraw.floodfill(im, (x, y), (255, 255, 255, 0), thresh=40)
    for y in range(0, H, 8):
        for x in (0, W - 1):
            if im.getpixel((x, y))[3] and min(im.getpixel((x, y))[:3]) > 225:
                ImageDraw.floodfill(im, (x, y), (255, 255, 255, 0), thresh=40)
    return im


def panels(im, min_gap=25, min_w=120):
    a = im.getchannel("A")
    W, H = im.size
    cols = [any(a.getpixel((x, y)) > 8 for y in range(0, H, 3)) for x in range(W)]
    groups, start, gap = [], None, 0
    for x, c in enumerate(cols + [False] * min_gap):
        if c:
            if start is None:
                start = x
            gap, last = 0, x
        elif start is not None:
            gap += 1
            if gap >= min_gap:
                groups.append((start, last + 1))
                start = None
    return [g for g in groups if g[1] - g[0] >= min_w]


def save(im, name):
    im.save(OUT / f"{name}.png", optimize=True)
    print(name, im.size)


# João : cycle de marche (vers la droite) + poses de fin
for i in range(1, 7):
    im = trim(Image.open(GD / f"joao/poses/marche_0{i}.png").convert("RGBA"))
    save(scale_h(im, H_PERSO), f"joao_marche_{i}")
for pose in ("cafe_01", "triste_01", "eureka_01", "neutre_01"):
    p = GD / f"joao/poses/{pose}.png"
    if p.exists():
        save(scale_h(trim(Image.open(p).convert("RGBA")), H_PERSO), f"joao_{pose.removesuffix('_01')}")

# Ennemis : vue de profil (dernier panneau), regarde à droite
ENNEMIS = {
    "pourriel": "Pourriel/PLANCHE_POURRIEL.png",
    "gobetout": "Gobetout/PLANCHE_GOBETOUT.png",
    "dingding": "Ding-Ding/PLANCHE_DING_DING.png",
    "bourrage": "Bourrage/Bourrage, the furious office copier.png",
    "accuse": "Reçu/Accusé, the stubborn mail trolley.png",
    "pivotin": "Pivotin/Pivotin, the mischievous haunted chair.png",
}
for key, rel in ENNEMIS.items():
    sheet = remove_white(Image.open(GD / rel))
    g = panels(sheet)
    for idx, label in ((0, "face"), (len(g) - 1, "profil")):
        x0, x1 = g[idx]
        save(scale_h(trim(sheet.crop((x0, 0, x1, sheet.height))), 200), f"{key}_{label}")

# Famille : planche 8 vues (fond transparent, souvent sur 2 rangées). On exporte chaque vue, puis on garde celles utiles.
def views(sheet):
    rows = panels(sheet.transpose(Image.Transpose.TRANSPOSE), min_gap=15, min_w=120)
    out = []
    for y0, y1 in rows:
        band = sheet.crop((0, y0, sheet.width, y1))
        out += [trim(band.crop((x0, 0, x1, band.height))) for x0, x1 in panels(band, min_gap=15, min_w=60)]
    return out

eug = next((GD / "eugenie").glob("*.png"))
# seule la vue de face sert (Eugénie à la fenêtre) : on ne publie que celle-là
save(scale_h(views(Image.open(eug).convert("RGBA"))[0], H_PERSO), "eugenie_0")

ch = next((GD / "charlie").glob("*.png"))
save(scale_h(views(Image.open(ch).convert("RGBA"))[0], H_PERSO), "charlie_0")

# Popcorn (planche « trop réaliste », utilisée telle quelle en attendant la nouvelle : décision de João, 2026-12-18)
pop = views(Image.open(GD / "popcorn/Tawny dog eight-view sprite sheet.png").convert("RGBA"))
for i, name in ((0, "popcorn_face"), (3, "popcorn_profil"), (4, "popcorn_court_1"), (7, "popcorn_court_2")):
    save(scale_h(pop[i], 150), name)

# Collègues et passants (planches 8 vues de João, 2026-12-26) : face, dos, gauche, droite, marche ×2, course ×2.
# Les fichiers publiés portent le nom du rôle, jamais celui d'une personne.
# rôle → dossier et vues : le tableau reste avec les planches, hors du dépôt public
GENS = {k: (o["dossier"], o["vues"]) for k, o in json.loads((GD / "gens.json").read_text()).items()}


def huit_vues(sheet):
    # grille 4 × 2 : on coupe là où il y a le moins de dessin autour du milieu (parfois quelques pixels entre les rangées)
    W, H = sheet.size
    a = sheet.getchannel("A")
    plein = lambda y: sum(a.getpixel((x, y)) > 0 for x in range(0, W, 2))
    m = min(range(H // 2 - 30, H // 2 + 30), key=lambda y: (plein(y), abs(y - H // 2)))
    out = []
    for y0, y1 in ((0, m), (m, H)):
        band = sheet.crop((0, y0, W, y1))
        out += [trim(band.crop((x0, 0, x1, band.height))) for x0, x1 in panels(band, min_gap=15, min_w=60)]
    return out


def ferme_les_yeux(im):
    # le dormeur : le blanc des yeux et la pupille prennent la couleur de la peau, il reste l'arrondi du bas
    W, H = im.size
    px = im.load()
    zone = [(x, y) for y in range(int(H * 0.15), int(H * 0.38)) for x in range(int(W * 0.2), int(W * 0.8)) if px[x, y][3] > 200 and min(px[x, y][:3]) > 215]
    peau = px[W // 2, int(H * 0.36)]
    for cote in (0, 1):
        pts = [p for p in zone if (p[0] > W / 2) == bool(cote)]
        x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts)
        y0, y1 = min(p[1] for p in pts), max(p[1] for p in pts)
        d = ImageDraw.Draw(im)
        d.ellipse((x0 - 4, y0 - 5, x1 + 4, y1 + 4), fill=peau)
        d.arc((x0 - 2, y0 - 8, x1 + 2, y1 + 1), 15, 165, fill=(46, 21, 32, 255), width=5)
    return im


for role, (dossier, vues) in GENS.items():
    sheet = Image.open(GD / dossier / "planche_8_poses.png").convert("RGBA")
    sheet.putalpha(sheet.getchannel("A").point(lambda a: 0 if a < 48 else a))
    v = huit_vues(sheet)
    assert len(v) == 8, (role, len(v))
    k = H_PERSO / v[0].height
    for n, i in enumerate(vues):
        im = ferme_les_yeux(v[i].copy()) if role == "dormeur" else v[i]
        save(im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS), f"gens_{role}" + (f"_{n + 1}" if len(vues) > 1 else ""))
