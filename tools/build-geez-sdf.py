#!/usr/bin/env python3
"""Build the distance-field atlas and the font subsets for the ዳግም hero.

Ge'ez writes every syllable as one of seven "orders" of a base letter (ደ ዱ ዲ ዳ ዴ ድ ዶ), so the
script is already a row of keyframes. The hero melts each letter of ዳግም through its row. To do that
smoothly on the GPU, each of the 21 syllables is stored as a signed distance field: blending two
fields gives clean in-between shapes, where morphing the outlines tears them apart.

Writes:
  public/hero/geez-sdf.png    7 x 3 tiles (columns = orders, rows = ደ ገ መ), grayscale, 0.5 = edge
  public/hero/geez-sdf.json   tile layout, the em-space window each tile covers, the field spread
  public/fonts/noto-serif-ethiopic-geez.woff2   the Ge'ez glyphs the pages use (weight axis kept)
  public/fonts/host-grotesk-latin.woff2         Host Grotesk, Latin subset (weight axis kept)

Both fonts are SIL Open Font License (texts in public/fonts). Source files: Google Fonts
(NotoSerifEthiopic[wdth,wght].ttf and HostGrotesk[wght].ttf).

  python3 -m venv .venv && .venv/bin/pip install fonttools brotli numpy scipy pillow
  .venv/bin/python tools/build-geez-sdf.py NotoSerifEthiopic[wdth,wght].ttf HostGrotesk[wght].ttf
"""
import json
import sys
import tempfile
from pathlib import Path

import numpy as np
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt

ROOT = Path(__file__).resolve().parent.parent
ROWS = ["ደዱዲዳዴድዶ", "ገጉጊጋጌግጎ", "መሙሚማሜምሞ"]
REST = [3, 5, 5]  # ዳ, ግ and ም: the orders that spell the name
NUMERALS = "፩፪፫፬፭"
WEIGHT = 700
TILE = 320  # atlas pixels for the longer side of a tile
SUPERSAMPLE = 4
SPREAD = 0.14  # em: how far outside and inside the edge the field still varies


def instance(path):
    font = TTFont(path)
    static = instancer.instantiateVariableFont(font, {"wght": WEIGHT, "wdth": 100})
    tmp = tempfile.NamedTemporaryFile(suffix=".ttf", delete=False)
    static.save(tmp.name)
    return tmp.name


def window(font_path):
    """Union of every glyph's box, in em with y pointing down from the baseline, plus the spread."""
    size = 1000
    font = ImageFont.truetype(font_path, size)
    boxes = [font.getbbox(ch, anchor="ls") for row in ROWS for ch in row]
    x0 = min(b[0] for b in boxes) / size - SPREAD
    y0 = min(b[1] for b in boxes) / size - SPREAD
    x1 = max(b[2] for b in boxes) / size + SPREAD
    y1 = max(b[3] for b in boxes) / size + SPREAD
    advances = [[font.getlength(ch) / size for ch in row] for row in ROWS]
    return (x0, y0, x1 - x0, y1 - y0), advances


def field(ch, font_path, win, px_per_em, tile_w, tile_h):
    s = SUPERSAMPLE
    big = px_per_em * s
    font = ImageFont.truetype(font_path, round(big))
    img = Image.new("L", (tile_w * s, tile_h * s), 0)
    ImageDraw.Draw(img).text((-win[0] * big, -win[1] * big), ch, font=font, fill=255, anchor="ls")
    inside = np.asarray(img) > 127
    signed = distance_transform_edt(~inside) - distance_transform_edt(inside)  # px, negative inside
    signed = signed.reshape(tile_h, s, tile_w, s).mean(axis=(1, 3)) / big  # em, per atlas pixel
    return np.clip(0.5 - signed / (2 * SPREAD), 0, 1)


def subset_font(src, out, text, unicodes=()):
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk"]
    opts.name_IDs = ["*"]
    font = TTFont(src)
    sub = subset.Subsetter(opts)
    sub.populate(text=text, unicodes=list(unicodes))
    sub.subset(font)
    font.flavor = "woff2"
    font.save(out)
    return Path(out).stat().st_size


def main(geez_src, latin_src):
    static = instance(geez_src)
    win, advances = window(static)
    px_per_em = TILE / max(win[2], win[3])
    tile_w, tile_h = round(win[2] * px_per_em), round(win[3] * px_per_em)
    atlas = np.zeros((tile_h * 3, tile_w * 7))
    for r, row in enumerate(ROWS):
        for c, ch in enumerate(row):
            atlas[r * tile_h:(r + 1) * tile_h, c * tile_w:(c + 1) * tile_w] = field(ch, static, win, px_per_em, tile_w, tile_h)
    hero = ROOT / "public/hero"
    hero.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.round(atlas * 255).astype("uint8")).save(hero / "geez-sdf.png", optimize=True)
    meta = {
        "cols": 7, "rows": 3, "tileW": tile_w, "tileH": tile_h, "pxPerEm": px_per_em,
        "window": {"x": win[0], "y": win[1], "w": win[2], "h": win[3]},
        "spread": SPREAD, "weight": WEIGHT, "glyphs": ROWS, "rest": REST, "advance": advances,
    }
    (hero / "geez-sdf.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1))
    fonts = ROOT / "public/fonts"
    g = subset_font(geez_src, fonts / "noto-serif-ethiopic-geez.woff2", "".join(ROWS) + NUMERALS)
    latin = [*range(0x20, 0x7F), *range(0xA0, 0x100), 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x2022, 0x2032, 0x2033]
    l = subset_font(latin_src, fonts / "host-grotesk-latin.woff2", "", latin)
    print(f"atlas {tile_w * 7}x{tile_h * 3}, {(hero / 'geez-sdf.png').stat().st_size // 1024} kB; "
          f"window {[round(v, 3) for v in win]} em; fonts {g // 1024} kB + {l // 1024} kB")


if __name__ == "__main__":
    main(*sys.argv[1:3])
