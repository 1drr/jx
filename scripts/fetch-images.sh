#!/usr/bin/env bash
# Fetch candidate images for the Juta Ghor storefront. Writes JSON responses
# to $SCRATCH (persistent workspace scratch — /tmp does not survive between
# sandbox commands). Sequential: concurrent CLI runs interfere with each other.
set -u
SCRATCH=/home/z/my-project/.scratch/img-search
mkdir -p "$SCRATCH"

declare -A Q=(
  [men]="men's leather casual shoes product photo on studio background"
  [women]="women's fashion sneakers product photo on studio background"
  [kids]="kids colorful sneakers pair product photo studio"
  [sports]="running shoes dynamic sports product photography studio"
  [formal]="men's formal brown leather dress shoes product photography studio"
  [sandals]="leather sandals pair product photography studio background"
  [look1]="person wearing sneakers street style fashion full body photo"
  [look2]="lifestyle photo of white sneakers walking on city pavement"
  [look3]="close up hands crafting leather shoe craftsmanship workshop"
  [look4]="collection of many different shoes flat lay top view"
)

for name in "${!Q[@]}"; do
  if [ -s "$SCRATCH/${name}.json" ]; then continue; fi
  echo "→ ${name}"
  z-ai image-search -q "${Q[$name]}" --count 4 --gl us --no-rank > "$SCRATCH/${name}.json" 2>"$SCRATCH/${name}.err"
done
echo done
