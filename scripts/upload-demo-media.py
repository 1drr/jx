#!/usr/bin/env python3
"""Upload every rendered demo media file to the production R2 bucket
(boto3 S3 API) and refresh media_credits rows for photo-backed keys.

Reads credentials from .env.deploy. Files live under .scratch/demo-media/
mirroring their R2 keys.

Usage: python3 scripts/upload-demo-media.py
"""
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import boto3

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUCKET = "shoe-store-media-production"
BASE = os.path.join(ROOT, ".scratch", "demo-media")

env = {}
with open(os.path.join(ROOT, ".env.deploy"), encoding="utf-8") as f:
    for line in f:
        if "=" in line:
            k, v = line.strip().split("=", 1)
            env[k] = v

s3 = boto3.client(
    "s3",
    endpoint_url=f"https://{env['CLOUDFLARE_ACCOUNT_ID']}.r2.cloudflarestorage.com",
    aws_access_key_id=env["R2_ACCESS_KEY_ID"],
    aws_secret_access_key=env["R2_SECRET_ACCESS_KEY"],
    region_name="auto",
)

# 1 · Collect files (key = relative path from BASE).
keys = []
for root, _, files in os.walk(BASE):
    for f in files:
        if f == "manifest.json":
            continue
        full = os.path.join(root, f)
        keys.append((os.path.relpath(full, BASE).replace(os.sep, "/"), full))
print(f"files: {len(keys)}")

# 2 · Upload (8 threads).
def put(item):
    key, path = item
    try:
        s3.upload_file(path, BUCKET, key, ExtraArgs={"ContentType": "image/webp"})
        return True
    except Exception as e:  # noqa: BLE001
        print(f"✗ {key}: {e}")
        return False

with ThreadPoolExecutor(max_workers=8) as ex:
    ok = sum(ex.map(put, keys))
print(f"uploaded: {ok}/{len(keys)}")

# 3 · Photo-backed marketing keys get real Unsplash credits (the seed wrote
#    "generated" placeholders; real photography provenance wins).
PHOTO_IDS = {
    "content/hero-1-1600.webp": "photo-1603808033192-082d6919d3e1",
    "content/hero-2-1600.webp": "photo-1449505278894-297fdb3edbc1",
    "content/hero-3-1600.webp": "photo-1560343090-f0409e92791a",
    "content/hero-1-960.webp": "photo-1603808033192-082d6919d3e1",
    "content/hero-2-960.webp": "photo-1449505278894-297fdb3edbc1",
    "content/hero-3-960.webp": "photo-1560343090-f0409e92791a",
    "content/tile-men.webp": "photo-1595341888016-a392ef81b7de",
    "content/tile-women.webp": "photo-1543163521-1bf539c55dd2",
    "categories/sneakers.webp": "photo-1525966222134-fcfa99b8ae77",
    "categories/formal.webp": "photo-1560343090-f0409e92791a",
    "categories/boots.webp": "photo-1449505278894-297fdb3edbc1",
    "categories/sports.webp": "photo-1520256862855-398228c41684",
}
stmts = []
for key, pid in PHOTO_IDS.items():
    src = f"https://images.unsplash.com/{pid}"
    stmts.append(
        "UPDATE media_credits SET photographer='Unsplash contributor', "
        f"source_url='{src}', license='Unsplash License (free to use)', "
        "updated_at=strftime('%s','now') "
        f"WHERE r2_key='{key}';"
    )

os.makedirs(f"{ROOT}/.scratch/cf", exist_ok=True)
sql = os.path.join(ROOT, ".scratch", "cf", "media-credits.sql")
open(sql, "w", encoding="utf-8").write("\n".join(stmts))
out = subprocess.run(
    ["npx", "wrangler", "d1", "execute", "DB", "--env", "production",
     "--remote", "-y", "--file", sql],
    cwd=ROOT, capture_output=True, text=True, timeout=180,
    env={**os.environ,
         "CLOUDFLARE_API_TOKEN": env["CLOUDFLARE_API_TOKEN"],
         "CLOUDFLARE_ACCOUNT_ID": env["CLOUDFLARE_ACCOUNT_ID"]},
)
print("credits updated" if out.returncode == 0 else f"credits update FAILED: {out.stderr[-400:]}")
sys.exit(0 if ok == len(keys) else 1)
