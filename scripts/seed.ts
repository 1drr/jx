/**
 * Seeds the LOCAL D1 database (wrangler dev state under .wrangler/state).
 * Uses wrangler's local SQLite file directly for speed; falls back to
 * `wrangler d1 execute --local --file` when the file cannot be found.
 *
 * Run: npm run db:seed
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const MIGRATION_SQL = `
INSERT OR REPLACE INTO products (id, slug, name_en, name_bn, base_price_taka, description_en, description_bn, is_active, created_at)
VALUES
  ('p-runner', 'urban-runner', 'Urban Runner', 'আরবান রানার', 4200, 'Everyday cushioned running shoes.', 'প্রতিদিনের কুশনড রানিং জুতা।', 1, unixepoch()),
  ('p-derby', 'classic-derby', 'Classic Derby', 'ক্লাসিক ডার্বি', 5500, 'Formal leather derby shoes.', 'ফরমাল লেদার ডার্বি জুতা।', 1, unixepoch());

INSERT OR REPLACE INTO variants (id, product_id, sku, color, size, stock_qty, price_taka)
VALUES
  ('v-runner-blk-40', 'p-runner', 'RUN-BLK-40', 'Black', '40', 12, NULL),
  ('v-runner-blk-41', 'p-runner', 'RUN-BLK-41', 'Black', '41', 8, NULL),
  ('v-runner-wht-40', 'p-runner', 'RUN-WHT-40', 'White', '40', 0, NULL),
  ('v-runner-wht-41', 'p-runner', 'RUN-WHT-41', 'White', '41', 5, NULL),
  ('v-derby-tan-42', 'p-derby', 'DRB-TAN-42', 'Tan', '42', 3, 5900),
  ('v-derby-tan-43', 'p-derby', 'DRB-TAN-43', 'Tan', '43', 7, 5900);
`;

// Find the local D1 sqlite file created by `wrangler d1 migrations apply --local`
function findLocalDbFile(): string | null {
  const stateRoot = join(process.cwd(), ".wrangler", "state");
  if (!existsSync(stateRoot)) return null;
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
    );
  const sqlFiles = walk(stateRoot).filter(
    (f) => f.endsWith(".sqlite") && !f.endsWith("metadata.sqlite"),
  );
  return sqlFiles[0] ?? null;
}

const localFile = findLocalDbFile();
if (localFile) {
  // Fast path: write straight into the local D1 sqlite file (batch in one tx)
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(localFile);
  db.exec("BEGIN");
  try {
    db.exec(MIGRATION_SQL);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  console.log(`Seeded local D1 at ${localFile}`);
} else {
  // Fallback: route through wrangler CLI
  const tmp = join(process.cwd(), "seed.tmp.sql");
  const { writeFileSync } = await import("node:fs");
  writeFileSync(tmp, MIGRATION_SQL);
  try {
    execFileSync(
      "npx",
      ["wrangler", "d1", "execute", "DB", "--local", "--file", "seed.tmp.sql", "-y"],
      { stdio: "inherit" },
    );
  } finally {
    const { rmSync } = await import("node:fs");
    rmSync(tmp, { force: true });
  }
  console.log("Seeded local D1 via wrangler");
}
