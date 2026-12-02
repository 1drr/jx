# Juta Ghor — জুতা ঘর (Shoe Store)

[![CI/CD](https://github.com/1drr/jx/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/1drr/jx/actions/workflows/ci-cd.yml)
[![Live](https://img.shields.io/badge/live-jxshoes.intactic.tech-b3641c)](https://jxshoes.intactic.tech)
[![Design](https://img.shields.io/badge/design-flat%20%C2%B7%20zero%20shadows-111111)](#)

Production-grade e-commerce for a single shoe shop on **Cloudflare Workers**:
storefront at `/` (Bangla default, English switchable) and admin panel at `/admin`.
Products have **color × size variants** (own SKU, stock, optional price) in BDT (৳).
Payments: Cash on Delivery + manual bKash/Nagad (adapter interface for a future gateway).

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router) + TypeScript (strict) |
| Hosting | Cloudflare Workers via `@opennextjs/cloudflare` |
| Database | D1 + Drizzle ORM + drizzle-kit migrations |
| Media | R2 bucket `MEDIA` |
| Cache/Sessions | KV `NEXT_INC_CACHE_KV` (ISR cache) and `SESSIONS` (auth) |
| Validation | Zod (server-side, every input) |
| Styling | Tailwind CSS 4, flat design system — **zero shadows** |
| i18n | next-intl (`bn` default, `en`), Hind Siliguri + Inter |
| Tests | Vitest (unit) + Playwright (e2e) |

### Environments (wrangler.jsonc)

- **local** — top-level config; `npm run preview` runs the real Workers runtime (workerd) locally via miniflare with local D1/R2/KV state under `.wrangler/`.
- **preview** — `env.preview` (worker `shoe-store-preview`), staging resources.
- **production** — `env.production` (worker `shoe-store-production`), production resources.

## Local setup

```bash
bun install            # or: npm install

# 1. Create the Cloudflare resources once (requires wrangler login):
npx wrangler login
npx wrangler d1 create shoe-store-db
npx wrangler r2 bucket create shoe-store-media
npx wrangler kv namespace create CACHE        # paste its id into NEXT_INC_CACHE_KV
npx wrangler kv namespace create SESSIONS    # paste its id into SESSIONS
# For preview/production envs repeat with e.g. shoe-store-db-preview etc.

# 2. Paste the returned IDs into wrangler.jsonc (REPLACE_WITH_* placeholders).

# 3. Apply schema + seed data to the LOCAL D1:
npm run db:migrate:local     # wrangler d1 migrations apply DB --local
ADMIN_PASSWORD='choose-a-strong-password' npm run db:seed
# Seeds 3 brands, 6 categories, 12 products (100 variants incl. out/low
# stock), BD shipping zones, coupons, settings, demo orders, and the owner
# admin (email admin@jutaghor.test, password from ADMIN_PASSWORD — never
# hard-coded). Add -- --remote to seed the remote D1.

# 4. Regenerate binding types after editing wrangler.jsonc:
npm run cf-typegen

# 5. Run:
npm run dev        # next dev (bindings via initOpenNextCloudflareForDev)
npm run preview    # REAL Workers runtime (workerd) on :8787 ← use this to prove deploys
```

`npm run dev` serves on `http://localhost:3000` (the sandbox gateway maps it to the
preview panel). `npm run preview` builds via OpenNext then serves on `http://localhost:8787`.

## Deploy

**Push to `main` → automatic deployment.** The GitHub Actions pipeline
(`.github/workflows/ci-cd.yml`) runs quality gates, the full e2e suite
(including the zero-deploy <5 s proof) on the real OpenNext runtime, then —
only if everything is green — applies remote D1 migrations, deploys to
Cloudflare Workers (production), stamps `app_version` and smoke-tests the
live site. Latest run badge is at the top of this file. Public repo →
unlimited GitHub-hosted runner minutes.

| Repo secret (Actions) | Purpose |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Workers/D1/R2/KV deploy (stored encrypted; set once via `scripts/setup-github-secrets.py`) |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account |
| `ADMIN_E2E_PASSWORD` | owner password for the seeded CI database + admin-login e2e |

Manual fallback (same steps the pipeline runs):

```bash
# apply migrations to the remote D1 first
npm run db:migrate:remote      # wrangler d1 migrations apply DB --remote

npm run deploy                 # opennextjs-cloudflare build && deploy
# staging: npx wrangler deploy --env preview
# production: npx wrangler deploy --env production
```


## Scripts

| Script | Purpose |
| --- | --- |
| `dev` | next dev on :3000 with local bindings |
| `preview` | OpenNext build + Workers-runtime preview on :8787 |
| `deploy` | OpenNext build + deploy to Cloudflare |
| `build` | next build |
| `db:generate` | drizzle-kit generate SQL from `src/lib/db/schema.ts` |
| `db:migrate:local` / `:remote` | apply D1 migrations locally / remotely |
| `db:seed` | seed D1 with full demo catalog + owner admin (`ADMIN_PASSWORD` env, `-- --remote` supported) |
| `cf-typegen` | regenerate `cloudflare-env.d.ts` from wrangler.jsonc |
| `lint` | ESLint **+ no-shadows check** (fails the build on any shadow/ring) |
| `typecheck` | `tsc --noEmit` (strict) |
| `test` / `e2e` | Vitest unit tests / Playwright e2e |

## Folder structure

```
src/app/[locale]/(store)/…    storefront routes (home, products/[slug])
src/app/[locale]/admin/…     admin routes (auth in a later milestone)
src/app/api/…                route handlers (health check)
src/features/{catalog,…}     feature modules (queries, components, actions)
src/lib/{db,env,validation}  drizzle schema+client, binding helper, zod schemas
src/i18n/                    next-intl routing + request config
messages/{bn,en}.json        user-facing strings (both languages)
src/components/ui            flat design-system primitives
scripts/                     check-no-shadows.mjs, seed.ts
tests/{unit,e2e}             Vitest + Playwright
drizzle/migrations/          SQL migrations applied to D1
```

## Design law: NO SHADOWS

No `box-shadow`, `drop-shadow`, `text-shadow`, inset shadows, glows, or Tailwind
`ring-*` (ring renders as box-shadow) anywhere — enforced by
`scripts/check-no-shadows.mjs`, wired into `npm run lint` (and CI via lint).
Depth comes only from 1px borders, tonal surfaces, spacing and contrast.
Focus states use `outline` + `outline-offset`. Verified in the browser: 0 of 73
rendered elements had any shadow computed style.

## Theming: light is the default

`:root` in `globals.css` holds the LIGHT tokens; dark tokens live under the
`.dark` class selector only — there is no `prefers-color-scheme` media query,
so the OS dark preference is ignored (enableSystem=false). The root layout
resolves the theme on the SERVER — visitor's cookie (`theme`, written by the
toggles in the storefront header/drawer and the admin header) → owner default
(`default_theme` setting, Admin → Settings & Theme, zero-deploy) → light —
and renders `class`/`data-theme`/`color-scheme` on `<html>`: no flash of
wrong theme. Covered by `tests/e2e/theme-default.spec.ts` (runs with
`colorScheme: "dark"` to emulate the dark-OS incognito check).

## Bindings access rule

All binding access goes through `src/lib/env.ts` → `getCloudflareContext()`
(async form). `getDb()` opens D1 in one place. Never import the adapter directly
in features. KV binding for the ISR cache is named `NEXT_INC_CACHE_KV` because
OpenNext's kvIncrementalCache looks up that exact name (wired in
`open-next.config.ts`).

## Notes / placeholders

- `wrangler.jsonc` contains `REPLACE_WITH_*` placeholders for remote resource IDs — filled in the moment you create the resources (steps above).
- **Auth & security**: admin login at `/admin/login` (PBKDF2-SHA256 600k iters via Web Crypto, constant-time compare, legacy-scrypt hashes upgrade on login). Sessions live in the `SESSIONS` KV: random 256-bit tokens stored SHA-256-hashed, HttpOnly+Secure+SameSite=Lax cookies, 8h sliding TTL (30-day absolute cap), per-user version counter powers "log out everywhere". Roles (`owner`/`manager`/`staff`) are enforced by the central `can()` helper in `src/lib/auth/permissions.ts` — checked in the (panel) layout, every server action and the upload route handler. Login is protected by a KV sliding-window IP rate limit (10/5min), per-email lockout (5 fails → 15min), and Turnstile (fail-closed in production; set `TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET_KEY` in wrangler.jsonc). Logins, failed logins and every sensitive admin action write to `audit_logs`.
- **Customer accounts**: optional (guest checkout is default). Email+password register/login at `/account/*` with the same KDF/rate-limit/Turnstile machinery, separate `jg_cust` cookie, and guest→account upgrade in place (same phone keeps order history; guest carts merge on login).
- **Global headers** (src/proxy.ts): CSP with per-request nonce + strict-dynamic in production (style-src keeps 'unsafe-inline' for React style attributes), HSTS, nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options DENY. `/admin` always sends `X-Robots-Tag: noindex` + `Cache-Control: no-store`. Route handlers get an explicit same-origin (CSRF) check; server actions rely on Next's built-in origin validation. Uploads are validated by declared type + 5 MB cap + magic bytes before touching R2. Next.js 16 note: middleware is `src/proxy.ts`.
- Turnstile keys and admin auth land in later milestones (`SESSIONS` KV is reserved for it).
- `db:seed` targets the **local** D1 by default; `npm run db:seed -- --remote` applies the same SQL to the configured remote database (use with care — it deletes existing rows first). The owner password comes from `ADMIN_PASSWORD` and is stored scrypt-hashed.
- Schema: 21 tables with ULID text IDs, integer paisa money (1 taka = 100 paisa), unix-second UTC timestamps, CHECK-constrained enums, RESTRICTed FKs on history-carrying tables. FTS5 product search (Bangla + English) and the inventory oversell guard trigger live in migration `0001_fts5_and_inventory_guard.sql`.
- Repositories: `src/lib/db/repos/*` are the only place raw queries live — checkout decrements stock atomically via `db.batch` with a guarded `UPDATE … WHERE stock_quantity >= qty` plus an `inventory_movements` ledger row, and the `inventory_movements_no_oversell` trigger aborts any batch that would drive stock negative.

## Storefront shell & home page

- **Shell** (`src/features/store/`): admin-editable announcement bar, sticky header with desktop mega-menu (category columns + featured tiles) and a mobile full-height category drawer, full-screen search sheet on mobile + inline search on desktop, language switcher (bn/en), account + cart with live count, mobile bottom nav with safe-area padding, footer (contact/social/policies/payment badges/newsletter), cart drawer (right panel on desktop, bottom sheet on mobile).
- **Cart preview**: `CartProvider` (localStorage-backed) + quick "choose size" bottom sheet that fetches live variants from `GET /api/products/[slug]/variants`. Server-persisted carts land with the cart milestone.
- **Home sections** (`src/features/home/sections/`): hero (settings-driven copy, responsive WebP srcset), category snap-row/grid, New Arrivals snap carousel, brand strip, Best Sellers grid, value props, shop-by-size chips, testimonials, lookbook — each async section streams with its own skeleton.
- **ProductCard**: image hover-swap to second image (desktop), color dots, discount badge, struck compare price, mobile "choose size" quick action.
- **Caching**: storefront renders dynamically and memoizes data in KV (`src/lib/cache/kv-memo.ts`, 5-min TTL) — the adapter's SSG fallback spawns a miniflare per prerendered page and leaks it on small build boxes, so build-time prerendering is disabled for D1-backed segments. Media is served from R2 via `/api/media/[...key]` (sandboxed, ETag, immutable-style caching).
- **Images**: demo photography bundled under `public/hero|categories|lookbook` (fetched via image-search, processed to WebP); missing R2 objects fall back to flat placeholder tiles.
