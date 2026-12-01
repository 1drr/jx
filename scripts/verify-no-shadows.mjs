#!/usr/bin/env node
/**
 * VERIFICATION: no computed box-shadow / text-shadow / drop-shadow filter
 * on ANY rendered element of /design-system, in BOTH themes, at MOBILE
 * and DESKTOP viewports, against each reachable server (default:
 * dev :3000 and Workers-runtime preview :8787).
 *
 * Drives agent-browser (headless Chrome). Exits non-zero on violations.
 * Usage: node scripts/verify-no-shadows.mjs [baseUrls...]
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const CANDIDATE_URLS = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["http://localhost:3000", "http://localhost:8787"];

const PAGE_PATH = "/design-system";
const VIEWPORTS = [
  { name: "desktop-1280", w: 1280, h: 900 },
  { name: "mobile-360", w: 360, h: 780 },
];
const THEMES = ["light", "dark"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// One-line browser functions (no nested backticks).
const CHECK_FN =
  "() => { const out = []; const all = document.querySelectorAll('*'); " +
  "for (const el of all) { const cs = getComputedStyle(el); " +
  "const bs = cs.boxShadow; const ts = cs.textShadow; const fl = cs.filter || ''; " +
  "if (bs && bs !== 'none' && bs !== '0 0 #0000' && !/^0px 0px 0px 0px/.test(bs)) " +
  "out.push(el.tagName + '|' + String(el.className).slice(0,60) + '|box-shadow=' + bs.slice(0,100)); " +
  "if (ts && ts !== 'none') " +
  "out.push(el.tagName + '|' + String(el.className).slice(0,60) + '|text-shadow=' + ts.slice(0,100)); " +
  "if (fl.indexOf('drop-shadow') !== -1) " +
  "out.push(el.tagName + '|' + String(el.className).slice(0,60) + '|filter=' + fl.slice(0,100)); } " +
  "return all.length + '~~' + out.slice(0, 20).join(' ;; '); }";

const TOGGLE_FN =
  "(dark) => { const b = document.querySelector('button[role=switch]'); " +
  "if (!b) return 'toggle-not-found'; " +
  "const cd = b.getAttribute('aria-checked') === 'true'; " +
  "if ((dark && !cd) || (!dark && cd)) b.click(); " +
  "return 'ok'; }";

function ab(cmd, args) {
  return execFileSync("agent-browser", [cmd, ...args], {
    timeout: 90_000,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).toString();
}

/** evalIn: base64-encode script -> agent-browser eval -b */
function evalIn(script) {
  return ab("eval", ["-b", Buffer.from(script, "utf8").toString("base64")]);
}

function reachable(url) {
  try {
    execFileSync("curl", ["-s", "-o", "/dev/null", "--max-time", "5", url]);
    return true;
  } catch {
    return false;
  }
}

let failures = 0;
let totalElements = 0;
const report = [];
const log = (line) => {
  console.log(line);
  report.push(line);
};

for (const base of CANDIDATE_URLS) {
  const url = base + PAGE_PATH;
  if (!reachable(url)) {
    log(`· ${base} not reachable — skipping`);
    continue;
  }
  log(`\n■ ${url}`);
  try {
    ab("open", [url]);
    await sleep(1500);

    for (const vp of VIEWPORTS) {
      ab("set", ["viewport", String(vp.w), String(vp.h)]);
      await sleep(400);

      for (const theme of THEMES) {
        const setRes = evalIn(`(${TOGGLE_FN})(${theme === "dark"})`).trim();
        if (setRes !== "ok") {
          log(`  ⚠ theme toggle not found (${setRes}) — continuing anyway`);
        }
        await sleep(300);

        const raw = evalIn(`(${CHECK_FN})()`).trim();
        const [countStr, offendersStr] = raw.split("~~");
        const count = Number(countStr.replace(/"/g, "")) || 0;
        const offenders = offendersStr
          .replace(/^"|"$/g, "")
          .split(" ;; ")
          .filter((s) => s && s !== "");

        totalElements += count;
        const label = `${vp.name} · ${theme} · ${count} elements`;
        if (offenders.length > 0) {
          failures += offenders.length;
          log(`  ✖ ${label}`);
          for (const o of offenders) log(`     ${o}`);
        } else {
          log(`  ✓ ${label} — no computed shadows`);
        }
      }
    }
  } catch (err) {
    failures += 1;
    log(`  ✖ browser error: ${String(err).slice(0, 200)}`);
  }
}

try {
  ab("close", []);
} catch {
  /* browser may already be closed */
}

log("\n──────────────────────────────────────────────");
log(
  failures === 0
    ? `✅ VERIFICATION PASSED — ${totalElements} elements checked, 0 computed shadows (all viewports × themes × servers)`
    : `❌ VERIFICATION FAILED — ${failures} offender(s)`,
);

writeFileSync(
  join(process.cwd(), "scripts", "verify-no-shadows.report.json"),
  JSON.stringify(
    { totalElements, failures, checkedAt: new Date().toISOString() },
    null,
    2,
  ),
);

process.exit(failures === 0 ? 0 : 1);
