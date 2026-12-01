#!/usr/bin/env bash
# Upload demo imagery to the production R2 bucket so product cards, category
# tiles and mega-menu tiles show photos instead of placeholders.
# Requires .env.deploy sourced (CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID).
set -u
cd /home/z/my-project

BUCKET="shoe-store-media-production"
put() { # $1 = R2 key, $2 = local file
  npx wrangler r2 object put "$BUCKET/$1" --file "$2" --remote --content-type "${3:-image/webp}" >/dev/null 2>&1 \
    && echo "✓ $1" || echo "✗ $1"
}

# Category tiles (seed keys: categories/<slug>.webp)
put "categories/sneakers.webp" public/lookbook/look4.webp
put "categories/formal.webp"   public/categories/formal.webp
put "categories/sandals.webp"  public/categories/sandals.webp
put "categories/boots.webp"    public/lookbook/look3.webp
put "categories/sports.webp"   public/categories/sports.webp

# Product primary images — keyed by category, cycled within a category.
npx wrangler d1 execute DB --env production --remote --json -y --command \
  "SELECT p.slug slug, lower(o.color_name) color, c.slug cat FROM products p JOIN product_options o ON o.product_id = p.id JOIN categories c ON c.id = p.category_id ORDER BY p.slug, o.sort_order" \
  > .scratch/cf/product-keys.json 2>/dev/null

python3 - <<'EOF' > .scratch/cf/upload-list.txt
import json
rows = json.load(open(".scratch/cf/product-keys.json"))[0]["results"]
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
for r in rows:
    cat = r["cat"]
    opts = pool.get(cat, ["public/hero/hero-768.webp"])
    i = cycle.get(cat, 0)
    cycle[cat] = i + 1
    print(f"products/{r['slug']}/{r['color']}-1.webp\t{opts[i % len(opts)]}")
EOF

total=0; ok=0
while IFS=$'\t' read -r key file; do
  total=$((total+1))
  if npx wrangler r2 object put "$BUCKET/$key" --file "$file" --remote --content-type image/webp >/dev/null 2>&1; then
    ok=$((ok+1))
  else
    echo "✗ $key"
  fi
done < .scratch/cf/upload-list.txt
echo "product images: $ok/$total uploaded"
