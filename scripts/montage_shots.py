#!/usr/bin/env python3
"""Montage full-page screenshots into per-page contact sheets.

Usage: python3 scripts/montage_shots.py <shots_dir> <out_dir> [tag]
For each <page>-<w>.png triplet, scales every width to a common column
width, slices the tall pages into row tiles, and writes one labelled
JPEG per page: <page>-<tag>.jpg (columns = 360/768/1280).
"""
import sys
from PIL import Image, ImageDraw

src = sys.argv[1]
out = sys.argv[2]
tag = sys.argv[3] if len(sys.argv) > 3 else "before"

COL_W = 400      # each viewport rendered as a 400px-wide column
TILE_H = 980     # max slice height before wrapping into a new row
GUT = 14
LABEL_H = 26

PAGES = ["home", "listing", "product", "cart", "checkout"]
WIDTHS = [360, 768, 1280]

def prepare(path: str) -> Image.Image:
    im = Image.open(path).convert("RGB")
    w, h = im.size
    scale = COL_W / w
    return im.resize((COL_W, max(1, int(h * scale))), Image.LANCZOS)

import os
os.makedirs(out, exist_ok=True)
for page in PAGES:
    cols = []
    for w in WIDTHS:
        p = f"{src}/{page}-{w}.png"
        if os.path.exists(p):
            cols.append((w, prepare(p)))
    if not cols:
        continue
    rows = max(-(-im.height // TILE_H) for _, im in cols)
    sheet_w = len(cols) * (COL_W + GUT) + GUT
    tile_h = min(TILE_H, max(im.height for _, im in cols))
    sheet_h = LABEL_H + rows * (tile_h + GUT) + GUT
    sheet = Image.new("RGB", (sheet_w, sheet_h), "#e8e8e8")
    d = ImageDraw.Draw(sheet)
    for ci, (w, im) in enumerate(cols):
        x0 = GUT + ci * (COL_W + GUT)
        for r in range(rows):
            top = r * TILE_H
            y0 = LABEL_H + GUT + r * (tile_h + GUT)
            if top >= im.height:
                continue
            chunk = im.crop((0, top, COL_W, min(top + TILE_H, im.height)))
            sheet.paste(chunk, (x0, y0))
        d.text((x0 + 4, 6), f"{w}px", fill="#222")
    d.text((GUT + 4, 6), f"{page} — {tag}", fill="#111")
    out_path = f"{out}/{page}-{tag}.jpg"
    sheet.save(out_path, quality=72)
    print(f"✓ {out_path} {sheet.size} rows={rows}")
