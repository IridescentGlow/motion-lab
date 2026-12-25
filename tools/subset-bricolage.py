"""Cut Bricolage Grotesque down to the characters the demos show, keeping all three axes.

  public/fonts/bricolage-grotesque-latin.woff2   the demos' text face (opsz, wght and wdth kept)

The demos use printable ASCII and a few marks (–, °, ²), so the 226-character Latin file carried
more than half its glyphs, and their kerning, for nothing (128 KB down to 79 KB). The kept set is
printable ASCII, the characters found in demos/ (HTML entities and \\u escapes included), and the
typographic marks in KEEP, so a quote mark or a dash added later still renders in the face.

Source: the Latin subset the lab served until 2026-12-25 (Fontsource, SIL OFL), kept in git:
  git show c686ed5:public/fonts/bricolage-grotesque-latin.woff2 > /tmp/bricolage-latin.woff2
Run with fonttools and brotli installed (see tools/build-geez-sdf.py for the venv line):
  .venv/bin/python tools/subset-bricolage.py /tmp/bricolage-latin.woff2
It prints the unicode-range for the @font-face rule in src/base.css; paste it there if it changed.
"""
import html
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/fonts/bricolage-grotesque-latin.woff2"
# The demos ask for no font-variant or font-feature-settings, so the fraction and figure-style
# alternates (frac, numr, dnom, tnum, pnum) go; kerning, marks and default substitutions stay.
FEATURES = ["ccmp", "locl", "kern", "mark", "mkmk"]
# no-break space, ° ² · ×, – —, ‘ ’ “ ”, • …, ↑ ↓, minus
KEEP = "\u00a0\u00b0\u00b2\u00b7\u00d7\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u2191\u2193\u2212"


def demo_characters():
    found = set()
    for path in (ROOT / "demos").rglob("*"):
        if path.suffix not in {".html", ".js", ".css"}:
            continue
        text = path.read_text(encoding="utf-8")
        if path.suffix == ".html":
            text = html.unescape(text)
        text = re.sub(r"\\u\{?([0-9a-fA-F]{4,5})\}?", lambda m: chr(int(m.group(1), 16)), text)
        found |= {ord(c) for c in text if ord(c) > 0x7E and not 0x1200 <= ord(c) <= 0x137F}
    return found


def ranges(codes):
    out, codes = [], sorted(codes)
    start = prev = codes[0]
    for c in codes[1:] + [None]:
        if c is not None and c == prev + 1:
            prev = c
            continue
        out.append(f"U+{start:04X}" if start == prev else f"U+{start:04X}-{prev:04X}")
        if c is not None:
            start = prev = c
    return ", ".join(out)


def main(source):
    font = TTFont(source)
    cmap = font.getBestCmap()
    wanted = set(range(0x20, 0x7F)) | {ord(c) for c in KEEP} | demo_characters()
    missing = sorted(c for c in wanted if c not in cmap)
    kept = sorted(c for c in wanted if c in cmap)
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = FEATURES
    options.name_IDs = ["*"]
    options.notdef_outline = True
    sub = subset.Subsetter(options)
    sub.populate(unicodes=kept)
    sub.subset(font)
    font.flavor = "woff2"
    font.save(OUT)
    print(f"{OUT.relative_to(ROOT)}: {len(kept)} characters, {OUT.stat().st_size / 1024:.1f} KB")
    if missing:
        print("not in the source font:", " ".join(f"U+{c:04X}" for c in missing))
    print("unicode-range:", ranges(kept))


if __name__ == "__main__":
    main(sys.argv[1])
