"""Icônes de l'app à partir du sprite joao_neutre. Usage : uv run --with pillow python tools/icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/icons"
OUT.mkdir(parents=True, exist_ok=True)
NAVY, GOLD = (23, 32, 64, 255), (242, 184, 75, 255)

src = Image.open(Path.home() / "Library/CloudStorage/GoogleDrive-davisthe8th@gmail.com/My Drive/CLAUDE_AI/APP_JEUX_JOAO/PERSONNAGES/joao/poses/neutre_01.png").convert("RGBA")
head = src.crop((0, 0, src.width, int(src.height * 0.36)))
head = head.crop(head.getchannel("A").getbbox())


def icon(size, pad, round_corners):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = int(size * 0.22) if round_corners else 0
    d.rounded_rectangle((0, 0, size - 1, size - 1), r, fill=NAVY)
    d.ellipse((size * 0.16, size * 0.16, size * 0.84, size * 0.84), fill=GOLD)
    inner = int(size * (1 - 2 * pad))
    h = head.copy()
    h.thumbnail((inner, inner), Image.LANCZOS)
    im.alpha_composite(h, ((size - h.width) // 2, (size - h.height) // 2 + int(size * 0.02)))
    return im


icon(512, 0.14, True).save(OUT / "icon-512.png")
icon(512, 0.14, True).resize((192, 192), Image.LANCZOS).save(OUT / "icon-192.png")
icon(512, 0.24, False).save(OUT / "icon-maskable-512.png")
icon(512, 0.12, False).resize((180, 180), Image.LANCZOS).save(OUT / "apple-touch-icon.png")
print("ok")
