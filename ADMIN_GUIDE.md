# Admin Guide — what updates instantly vs. what needs a deploy

This store is built on a **zero-deploy content architecture**: everything a
shop owner changes is stored in the database (D1) or object storage (R2) and
served live. The code/base (GitHub → Cloudflare deploy) only contains
**features and layout** — never business content. The project never depends
on GitHub for content or data changes.

## ⚡ Instant changes (admin panel only — live within seconds, no rebuild)

Log in at `/admin/login`. Every save purges the content caches
automatically (KV memo purge + cache-tag revalidation), so the public
storefront reflects the change on the very next request — measured at
**well under 5 seconds** by `tests/e2e/zero-deploy-content.spec.ts`.

| Module | What you can change | Where |
| --- | --- | --- |
| **Homepage Builder** (`/admin/homepage`) | Add / remove / reorder (drag & drop) / hide / schedule sections; per-section copy, images and product sources; draft → publish; one-click version rollback | `homepage_sections` table |
| **Pages** (`/admin/pages`) | Static pages (About, Privacy, Returns, Terms, any new page) — Bangla + English rich text, slug, SEO fields, publish toggle, versions, rollback | `content_pages` table |
| **Navigation** (`/admin/navigation`) | Header and footer menu items (labels bn/en, links, order, visibility) | `nav_items` table |
| **Products** (`/admin/products`) | Prices (price + compare-at), images (upload → R2), variants, colors, sizes, stock, featured flags, categories, brands | catalog tables |
| **Settings** (`/admin/settings`) | Shop name, **announcement bar** (text + on/off), contact info, WhatsApp, socials, payment instructions, footer about text, **SEO defaults**, free-delivery threshold | `settings` table |
| **Theme** (`/admin/settings` → Brand theme) | Accent color (WCAG AA contrast validated before save), corner-radius preset, font (allow-list), **default theme (light/dark)**, logo, favicon | `settings` table → injected as CSS variables at request time |
| **Coupons, shipping zones** | Discount codes, delivery pricing | catalog tables |
| **Images** | Uploads go straight to R2 with unique keys; replacing an image changes its key, so the CDN never serves a stale file | R2 |

**Publishing workflow (Homepage Builder & Pages):** save a **draft** →
open the **Preview as customer** link (signed, valid 30 minutes) → press
**Publish** when happy. Every publish snapshots the previous version;
**Restore** rolls back in one click. Every change is recorded in the
**Audit log** (`/admin/audit`).

**Cache tags** (for reference): `homepage`, `settings`, `nav`,
`products-list`, `product:{id}`, `category:{id}`, `page:{slug}`.
Admin mutations revalidate exactly the affected tags and purge the KV memo
layer (`src/lib/cache/revalidate.ts`). If you ever need a manual sweep:
**Health → Purge all caches** (owner only).

## 🔧 Requires a code deploy (developer + `git push`)

- A **new section type** for the Homepage Builder (e.g. a video section) —
  component + registry entry (`src/features/home/sections/`)
- Layout/design changes (new page types, storefront structure)
- New features (wishlist, reviews submission, etc.)
- Font additions to the theme allow-list, new icon types
- Bug fixes and dependency updates

**Deployment is automatic:** push to `main` → the GitHub Actions pipeline
runs quality gates + e2e (including the zero-deploy proof) and, when green,
applies D1 migrations and deploys to production itself (~4 minutes, no
human steps). The deployed commit shows on the admin **Health** page.
Manual fallback, if ever needed:

```bash
set -a; source .env.deploy; set +a
npx opennextjs-cloudflare build
npx wrangler deploy --env production
```

## 🩺 Health & ops (`/admin/health`)

- **Deployed app version** (from the `app_version` setting, stamped by deploy)
- **Last cache purge** (timestamp + who)
- **Connectivity checks**: D1, R2 media bucket, R2 incremental cache, KV sessions
- **Purge all caches** button (owner only) — normally unnecessary

## 🔐 Credentials & secrets

- All deploy credentials live in `.env.deploy` (gitignored, never committed)
- Cloudflare API token / R2 keys: `.env.deploy`
- Owner password: set at seed time via `ADMIN_PASSWORD`, changeable in the
  admin (staff management)
- Turnstile secret: stored as a Worker secret (`wrangler secret put`)
