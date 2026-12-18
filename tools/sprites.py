"""Découpe et détoure les planches GDrive vers public/sprites/.

Usage : uv run --with pillow python tools/sprites.py
Les planches originales ne sont jamais modifiées.
"""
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
