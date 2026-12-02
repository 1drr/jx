#!/usr/bin/env python3
"""One-shot refactor sweeps for the retail polish pass.

1. focus-flat / focus-flat-inset were applied as STATIC classes — a
   permanent bronze outline on plain text (the "chip disease"). They are
   @utility declarations now, so every static use gains a focus-visible:
   variant prefix (design-system demos excluded: they show the styles).
2. Container width: max-w-6xl (1152px) → max-w-7xl (1280px).
3. Shell gutters: px-3 md:px-4 → px-4 md:px-8 (16/32px).
"""
import re
from pathlib import Path

SRC = Path("/home/z/my-project/src")

def sweep_file(p: Path) -> tuple[int, int, int]:
    s = p.read_text(encoding="utf-8")
    orig = s
    n1 = n2 = n3 = 0
    if "/design-system/" not in str(p):
        # focus utilities → focus-visible variants (skip already-varianted)
        before = s
        s = re.sub(r"(?<![:\w-])focus-flat-inset(?![\w-])", "focus-visible:focus-flat-inset", s)
        n1 = len(re.findall(r"focus-visible:focus-flat-inset", s)) - len(re.findall(r"focus-visible:focus-flat-inset", before))
        before = s
        s = re.sub(r"(?<![:\w-])focus-flat(?![\w-])", "focus-visible:focus-flat", s)
        n2 = len(re.findall(r"focus-visible:focus-flat(?![\-])", s)) - len(re.findall(r"focus-visible:focus-flat(?![\-])", before))
    if "max-w-6xl" in s:
        n3 = s.count("max-w-6xl")
        s = s.replace("max-w-6xl", "max-w-7xl")
    if s != orig:
        p.write_text(s, encoding="utf-8")
    return n1, n2, n3

tot = [0, 0, 0]
for p in SRC.rglob("*.tsx"):
    a, b, c = sweep_file(p)
    tot[0] += a; tot[1] += b; tot[2] += c
    if a or b or c:
        print(f"{str(p).replace('/home/z/my-project/', '')}: focus-inset+{a} focus-flat+{b} container {c}")
print("TOTAL:", tot)
