#!/usr/bin/env node
/**
 * CI guard: FAILS the build if any shadow/ring utilities appear in source.
 * Master rule: ABSOLUTELY NO SHADOWS — no box-shadow, drop-shadow, text-shadow,
 * inset shadow, glow, or Tailwind ring-* (ring renders via box-shadow).
 *
 * Wired into `npm run lint` (runs after ESLint) and CI.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const SRC_DIRS = ["src", "public"];
// Tailwind 4 preflight/theme layer — static, ours to control.
const SCAN_EXTENSIONS = [
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".css",
  ".html",
  ".mdx",
  ".md",
];

// Patterns that indicate shadows. Order matters for message clarity.
const PATTERNS = [
  {
    name: "box-shadow (any)",
    regex: /(^|[^-\w])box-shadow\s*:/,
    message: "box-shadow is banned; use 1px borders / tonal surfaces",
  },
  {
    name: "drop-shadow filter",
    regex: /drop-shadow\s*\(/,
    message: "drop-shadow is banned; use borders / tonal surfaces",
  },
  {
    name: "text-shadow (any)",
    regex: /(^|[^-\w])text-shadow\s*:/,
    message: "text-shadow is banned",
  },
  {
    name: "Tailwind ring utility",
    regex: /(^|\s|")ring(-|\s|")/,
    message: "ring-* renders box-shadow — banned; use outline utilities",
  },
  {
    name: "Tailwind shadow utility",
    regex: /(^|\s|")(shadow-(sm|md|lg|xl|2xl|inner|none)|shadow)(\s|"|$)/,
    message: "shadow-* utilities are banned",
  },
  {
    name: "tw-animate-css shadow keyframe",
    regex: /--tw-shadow/,
    message: "--tw-shadow variables imply shadow utilities",
  },
];

const IGNORE_FILES = new Set(["check-no-shadows.mjs"]); // this file
const violations = [];

function scanFile(filePath) {
  const base = filePath.split("/").pop() ?? "";
  if (IGNORE_FILES.has(base)) return;
  const ext = filePath.slice(filePath.lastIndexOf("."));
  if (!SCAN_EXTENSIONS.includes(ext)) return;
  const content = readFileSync(filePath, "utf8");
  const lines = content.split("\n");
  lines.forEach((line, i) => {
    for (const p of PATTERNS) {
      if (p.regex.test(line)) {
        violations.push(
          `${filePath}:${i + 1} [${p.name}] ${p.message}\n    ${line.trim().slice(0, 120)}`,
        );
      }
    }
  });
}

function walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    try {
      if (statSync(full).isDirectory()) {
        if (entry === "node_modules" || entry === ".next" || entry === ".open-next") continue;
        walk(full);
      } else {
        scanFile(full);
      }
    } catch {
      /* unreadable entry — skip */
    }
  }
}

for (const dir of SRC_DIRS) walk(join(ROOT, dir));

if (violations.length > 0) {
  console.error("\n✖ no-shadows check FAILED — shadows are banned:\n");
  for (const v of violations) console.error("  " + v);
  console.error(
    `\n${violations.length} violation(s). Depth must come from 1px borders,`,
  );
  console.error("  tonal surfaces, spacing and contrast only.\n");
  process.exit(1);
}

console.log(
  "✓ no-shadows check passed — 0 shadow/ring utilities found in src/ public/",
);
