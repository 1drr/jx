#!/usr/bin/env python3
"""Download image-search candidates, validate with PIL, emit optimized
public/ assets for the storefront (hero srcset, category tiles, lookbook).

Reads candidate JSONs from .scratch/img-search/, downloads into
.scratch/img-search/downloads/ (untrusted zone), writes processed WebP into
public/. Picks the first candidate that downloads and passes PIL checks.
"""
import io
import json
import os
import shutil
import subprocess
import sys

from PIL import Image

SCRATCH = "/home/z/my-project/.scratch/img-search"
DL = os.path.join(SCRATCH, "downloads")
PUBLIC = "/home/z/my-project/public"

PLAN = {
    # name -> (dest dir, kind)  kind: "hero" keeps aspect, others square-crop
    "hero": ("hero", "hero"),
    "men": ("categories", "square"),
    "women": ("categories", "square"),
    "kids": ("categories", "square"),
    "sports": ("categories", "square"),
    "formal": ("categories", "square"),
    "sandals": ("categories", "square"),
    "look1": ("lookbook", "square"),
    "look2": ("lookbook", "square"),
    "look3": ("lookbook", "square"),
    "look4": ("lookbook", "square"),
}

HERO_WIDTHS = [480, 768, 1200, 1600]
SQUARE_SIZE = 800
LOOKBOOK_SIZE = 700


def load_candidates(name):
    raw = open(os.path.join(SCRATCH, f"{name}.json"), encoding="utf-8").read()
    data = json.loads(raw[raw.find("{"):])
    return data.get("results", [])


def download(url, dest):
    subprocess.run(
        ["curl", "-fsSL", "--max-time", "60", "-o", dest, url],
        check=True,
        capture_output=True,
    )


def process(kind, src_path, dest_base):
    im = Image.open(src_path)
    im.load()
    if im.mode not in ("RGB", "L"):
        im = im.convert("RGB")

    if kind == "hero":
        sizes = []
        for w in HERO_WIDTHS:
            if w > im.width:
                continue
            h = round(im.height * w / im.width)
            sizes.append((w, im.resize((w, h), Image.LANCZOS)))
        if not sizes:  # source smaller than smallest width — upscale once
            w = HERO_WIDTHS[0]
            h = round(im.height * w / im.width)
            sizes = [(w, im.resize((w, h), Image.LANCZOS))]
        outs = []
        for w, variant in sizes:
            out = f"{dest_base}-{w}.webp"
            variant.save(out, "WEBP", quality=80, method=5)
            outs.append((w, out))
        return outs
    # square center-crop
    size = LOOKBOOK_SIZE if "lookbook" in dest_base else SQUARE_SIZE
    side = min(im.width, im.height)
    left = (im.width - side) // 2
    top = (im.height - side) // 2
    cropped = im.crop((left, top, left + side, top + side))
    cropped = cropped.resize((size, size), Image.LANCZOS)
    out = f"{dest_base}.webp"
    cropped.save(out, "WEBP", quality=80, method=5)
    return [(size, out)]


def main():
    os.makedirs(DL, exist_ok=True)
    for d in ("hero", "categories", "lookbook"):
        os.makedirs(os.path.join(PUBLIC, d), exist_ok=True)

    report = {}
    for name, (subdir, kind) in PLAN.items():
        dest_base = os.path.join(PUBLIC, subdir, name if subdir != "categories" else name)
        done = None
        for i, r in enumerate(load_candidates(name)):
            url = r["original_url"]
            ext = os.path.splitext(url)[1].split("?")[0] or ".jpg"
            tmp = os.path.join(DL, f"{name}-{i}{ext}")
            try:
                download(url, tmp)
                outs = process(kind, tmp, dest_base)
                done = [(w, os.path.relpath(o, PUBLIC)) for w, o in outs]
                break
            except Exception as exc:  # noqa: BLE001 — try next candidate
                print(f"  ! {name} candidate {i} failed: {exc}", file=sys.stderr)
        report[name] = done
        print(f"{name}: {done}")

    os.makedirs("/home/z/my-project/.scratch", exist_ok=True)
    with open(os.path.join(SCRATCH, "report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    missing = [n for n, v in report.items() if not v]
    if missing:
        print(f"MISSING: {missing}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
