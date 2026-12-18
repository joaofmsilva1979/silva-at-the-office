"""Icônes de l'app : visage de João et sa tasse de café (pose cafe_06). Usage : uv run --with pillow python tools/icons.py"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/icons"
OUT.mkdir(parents=True, exist_ok=True)
NAVY, GOLD = (23, 32, 64, 255), (242, 184, 75, 255)

src = Image.open(Path.home() / "Library/CloudStorage/GoogleDrive-davisthe8th@gmail.com/My Drive/CLAUDE_AI/APP_JEUX_JOAO/PERSONNAGES/joao/poses/cafe_06.png").convert("RGBA")
src = src.crop(src.getchannel("A").getbbox())
# du haut des cheveux jusque sous la tasse
head = src.crop((0, 0, src.width, int(src.height * 0.58)))


def icon(size, inset, round_corners):
    """inset : marge du cercle doré ; le buste déborde jusqu'au bord du cercle, qui le découpe."""
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = int(size * 0.22) if round_corners else 0
    d.rounded_rectangle((0, 0, size - 1, size - 1), r, fill=NAVY)
    a, b = int(size * inset), int(size * (1 - inset))
    disc = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(disc).ellipse((a, a, b, b), fill=GOLD)
    hh = int((b - a) * 0.90)  # le haut des cheveux reste dans le cercle
    w = int(head.width * hh / head.height)
    h = head.resize((w, hh), Image.LANCZOS)
    disc.alpha_composite(h, ((size - w) // 2, b - h.height))
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((a, a, b, b), fill=255)
    disc.putalpha(ImageChops.multiply(disc.getchannel("A"), mask))
    im.alpha_composite(disc)
    return im


icon(512, 0.08, True).save(OUT / "icon-512.png")
icon(512, 0.08, True).resize((192, 192), Image.LANCZOS).save(OUT / "icon-192.png")
icon(512, 0.16, False).save(OUT / "icon-maskable-512.png")
icon(512, 0.06, False).resize((180, 180), Image.LANCZOS).save(OUT / "apple-touch-icon.png")
print("ok")
