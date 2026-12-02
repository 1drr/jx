#!/usr/bin/env python3
"""Upload missing product GALLERY images (-2.webp) to the production R2
bucket via the S3 API, and verify every primary (-1.webp) exists.

The primary images were uploaded by deploy-upload-images.sh (wrangler);
this script covers the gallery's second image per color variant, which
the PDP thumb rail renders. Source photos are the bundled public/ brand
photos, cycled per category. Credentials come from .env.deploy.

Usage: python3 scripts/upload-gallery-images.py
"""
import json
import os
import subprocess
import sys

import boto3

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUCKET = "shoe-store-media-production"

env = {}
with open(os.path.join(ROOT, ".env.deploy"), encoding="utf-8") as f:
    for line in f:
        if "=" in line:
            k, v = line.strip().split("=", 1)
            env[k] = v

ACC = env["CLOUDFLARE_ACCOUNT_ID"]
s3 = boto3.client(
    "s3",
    endpoint_url=f"https://{ACC}.r2.cloudflarestorage.com",
    aws_access_key_id=os.environ.get("R2_ACCESS_KEY_ID") or env.get("R2_ACCESS_KEY_ID", ""),
    aws_secret_access_key=os.environ.get("R2_SECRET_ACCESS_KEY") or env.get("R2_SECRET_ACCESS_KEY", ""),
    region_name="auto",
)

# 1 · Existing keys (never re-upload what is already there).
existing = set()
paginator = s3.get_paginator("list_objects_v2")
for page in paginator.paginate(Bucket=BUCKET):
    existing |= {o["Key"] for o in page.get("Contents", [])}
print(f"bucket: {len(existing)} objects")

# 2 · Product/color rows from the production D1 (same query as the -1
#    uploader so slugs and color slugs match the seeded keys exactly).
os.makedirs(f"{ROOT}/.scratch/cf", exist_ok=True)
out = subprocess.run(
    ["npx", "wrangler", "d1", "execute", "DB", "--env", "production",
     "--remote", "-y", "--json", "--command",
     "SELECT p.slug slug, lower(o.color_name) color, c.slug cat "
     "FROM products p JOIN product_options o ON o.product_id = p.id "
     "JOIN categories c ON c.id = p.category_id ORDER BY p.slug, o.sort_order"],
    cwd=ROOT, capture_output=True, text=True, timeout=120,
    env={**os.environ,
         "CLOUDFLARE_API_TOKEN": env["CLOUDFLARE_API_TOKEN"],
         "CLOUDFLARE_ACCOUNT_ID": ACC},
)
if out.returncode != 0:
    print(out.stderr[-800:])
    sys.exit(1)
rows = json.loads(out.stdout)[0]["results"]
print(f"db rows: {len(rows)} product/color pairs")

pool = {
    "running":  ["public/categories/sports.webp", "public/hero/hero-768.webp"],
    "sports":   ["public/categories/sports.webp", "public/hero/hero-768.webp"],
    "formal":   ["public/categories/formal.webp", "public/lookbook/look3.webp"],
    "sandals":  ["public/categories/sandals.webp", "public/lookbook/look2.webp"],
    "sneakers": ["public/categories/men.webp", "public/categories/women.webp",
                 "public/hero/hero-768.webp", "public/lookbook/look1.webp"],
    "boots":    ["public/lookbook/look3.webp", "public/categories/men.webp"],
    "kids":     ["public/categories/kids.webp"],
}
cycle = {}

missing_primary = []
todo = []
for r in rows:
    cat = r["cat"]
    opts = pool.get(cat, ["public/hero/hero-768.webp"])
    i = cycle.get(cat, 0)
    cycle[cat] = i + 1
    key1 = f"products/{r['slug']}/{r['color']}-1.webp"
    key2 = f"products/{r['slug']}/{r['color']}-2.webp"
    if key1 not in existing:
        missing_primary.append(key1)
    if key2 not in existing:
        # Gallery second image: one step ahead in the category pool so it
        # differs from the primary (flat-design tiles look intentional).
        todo.append((key2, opts[(i + 1) % len(opts)]))

if missing_primary:
    print(f"⚠ primary keys missing (not in this bucket): {missing_primary}")

ok = fail = 0
for key, src in todo:
    path = os.path.join(ROOT, src)
    try:
        s3.upload_file(path, BUCKET, key,
                       ExtraArgs={"ContentType": "image/webp"})
        ok += 1
    except Exception as e:  # noqa: BLE001 — report and continue
        print(f"✗ {key}: {e}")
        fail += 1
print(f"gallery: {ok}/{len(todo)} uploaded, {fail} failed")
