# jx — Production Tasklist

Derived from the Juta Ghor prompt series (P01–P24) and the repo audit. The Master Brief lives in `AGENTS.md`; the design law (flat, no shadows, no emoji, no glyph icons), the conventions (repos only for DB access, `can()` for auth, paisa integers, ULIDs, kvMemo + tag revalidation for zero-deploy content) and the Completion Report format are defined there and apply to every task below.

## Working protocol (applies to every task, no exceptions)

1. Read the relevant files completely before changing them; extend existing patterns.
2. Implement in small conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:` — no emoji anywhere).
3. Local gates green: `npm run typecheck && npm run lint && npm test` (+ `npm run e2e` when UI/flows change and time permits; CI always runs it).
4. Push to `main` on GitHub.
5. Watch the CI/CD run (jobs: quality, e2e, deploy to production `jxshoes.intactic.tech`).
6. Verify deployment: run status = success, `https://jxshoes.intactic.tech/api/health` returns 200, home returns 200, feature spot-check where applicable.
7. Only then mark the task `- [x]` in this file (with date + commit) and push the tick.

Legend: `[ ]` pending · `[x]` done · `[-]` blocked / needs owner decision · `[~]` in progress

---

## Phase 0 — Orientation

- [x] T0.1 Read the full prompt series and audit repository structure, CI, wrangler config (2025-12-05).

## Phase 1 — Foundation, hygiene and design system

### P01 — Repository hygiene and baseline (no product behavior changes)

- [ ] T1.1 Remove sandbox/dev artifacts from version control: `dev.pid`, `.zscripts/`, `Caddyfile`, `scripts/verify-no-shadows.report.json`; cover them in `.gitignore`.
- [ ] T1.2 Move one-off diagnostic scripts (`probe-minimal.cjs`, `probe-overflow.cjs`, `sweep_focus.py`, `montage_shots.py`, `cls-lcp.cjs`, `screenshot-store.cjs`, `shoe-art-contact-sheet.ts`, plus other read-once utilities) to `scripts/dev-tools/` with a README describing each, or delete the obsolete ones after reading. Keep everything used by `package.json` or CI.
- [ ] T1.3 Single package manager: keep `package-lock.json` (CI uses `npm ci`), remove `bun.lock`; document why CI still installs Bun (OpenNext preview/deploy cache population) in README.
- [ ] T1.4 Rewrite `README.md` to be accurate: real routes, environments, scripts, secrets table, zero-deploy architecture; remove stale claims (admin auth and Turnstile already exist). Fix `ADMIN_GUIDE.md` to only claim what exists; mark coupons/shipping/customers admin as "planned". Remove emoji from both.
- [ ] T1.5 `wrangler.jsonc`: keep required resource IDs, add a README binding/secret table (DB, NEXT_TAG_CACHE_D1, MEDIA, NEXT_INC_CACHE_R2_BUCKET, NEXT_INC_CACHE_KV, SESSIONS, NEXT_CACHE_DO_QUEUE, WORKER_SELF_REFERENCE, ASSETS + APP_ENV, TURNSTILE_*); add idempotent `scripts/bootstrap-cloudflare.sh` that creates resources and prints IDs.
- [ ] T1.6 Add `.env.example`; verify `.gitignore` covers `.env*`, `.dev.vars`, `.wrangler`, `.open-next`, `.next`.
- [ ] T1.7 Gate `/[locale]/design-system`: return 404 when `APP_ENV === "production"` (available in dev/preview); test added.
- [ ] T1.8 CI: add `npm audit --omit=dev` (report; block on high/critical) and verify `.github/dependabot.yml` groups minor/patch.
- [ ] T1.9 Add `AGENTS.md` at repo root containing the Master Brief text plus a folder map.
- [ ] T1.10 Create `scripts/check-no-emoji.mjs`, wire into `npm run lint`; in P01 it reports violations without failing (P02 makes it blocking). List every violation found; do not fix UI glyph/emoji in this task unless trivial.

### P02 — Icon system, emoji purge, premium design-system v2

- [ ] T2.1 `src/components/ui/icon.tsx`: lucide-react wrapper, size scale (xs 14 … xl 32), strokeWidth 1.75, aria-hidden default, optional `label`; typed registry of icons used; `brand-icons.tsx` (Facebook, Instagram, YouTube, WhatsApp, bKash, Nagad, Visa, Mastercard) as monochrome-capable inline SVG.
- [ ] T2.2 Replace every emoji/glyph-as-icon with Icon components (product-grid, demos-forms, action-form, health page, language-switcher, chip, admin back links, messages sort labels become words, arrows in messages). Update affected tests.
- [ ] T2.3 Premium empty/placeholder product tile: neutral tonal tile + quiet footwear line-icon (custom inline SVG) + product name.
- [ ] T2.4 Design-system v2: Bangla/Latin type scale review; semantic tokens (price current/compare-at/discount, rating, stock states, badges, surface-elevated, divider, skeleton, scrim, focus outline); component audit/polish (Button with loading + 44px icon-only, inputs with error/hint slots, Sheet with drag handle + focus trap, Toast, Tooltip, Pagination, Breadcrumb, Skeleton, QuantityStepper, Price, RatingStars, EmptyState, DataTable).
- [ ] T2.5 New primitives: Drawer-filter container, StickyActionBar, SegmentedControl, ProgressSteps, Countdown, Rating input, Toggle group, accessible Combobox, Popover, ScrollArea with flat edge fade.
- [ ] T2.6 Dark theme parity for every new token + automated OKLCH contrast check script that fails below thresholds.
- [ ] T2.7 Make `check-no-emoji.mjs` blocking in lint. Zero emoji/glyph icons repo-wide; `check-no-shadows` stays green; design-system page documents every primitive at 360px and 1280px in both themes; Playwright visual snapshots stored.

### P03 — Mobile-first layout foundation and shell polish

- [ ] T3.1 Layout system + primitives (Container, Section, Stack, Grid; gutters 16/24/32; 12-col grid; replace ad-hoc `container-x`).
- [ ] T3.2 Mobile header (two-row, hide-on-scroll-down), full-height drawer with category accordion, account/language/theme/contact.
- [ ] T3.3 Desktop sticky header + mega menu from nav_items (keyboard accessible, hover intent).
- [ ] T3.4 Bottom nav (Home, Shop, Search, Wishlist, Account + cart badge; safe-area; hides on checkout/keyboard).
- [ ] T3.5 Predictive search Combobox (debounced 200ms, GET /api/search/suggest, FTS5, rate-limited, recent + popular searches).
- [ ] T3.6 Footer: mobile accordion / desktop 4 columns, payment marks, newsletter server action + Turnstile + `newsletter_subscribers` migration, back-to-top.
- [ ] T3.7 Global UX: route progress bar, scroll restoration, loading/error/not-found routes.
- [ ] T3.8 PWA: 192/512 + maskable PNG icons, manifest completion, minimal SW (static assets + offline page only), /offline, registration without breaking OpenNext caching.
- [ ] T3.9 Acceptance: no horizontal overflow at 320–1536 widths; touch targets >= 44px; Lighthouse mobile A11y/BP/SEO >= 95.

### P04 — Media and responsive image pipeline

- [ ] T4.1 Decide + implement image transformation strategy (default: Cloudflare `/cdn-cgi/image/` transformations on the custom domain, allow-listed widths 320–2000, AVIF/WebP, q75-80) behind `src/lib/media/loader.ts` with dev/preview fallback; document pricing implications.
- [ ] T4.2 MediaImage v2: aspect-ratio + srcset + LQIP/dominant-color (new nullable `blur_data`, `dominant_color`, `alt_bn`, `alt_en` columns via migration), fade-in, error tile, zero CLS.
- [ ] T4.3 Upload pipeline: EXIF strip, dimension checks, content-hash keys, alt text fields; client-side canvas resize trade-off documented if Worker cannot process.
- [ ] T4.4 Cache headers on media route (immutable for hashed keys, ETag/304), Cache Rules documentation.
- [ ] T4.5 Hero art direction (mobile 4:5 / desktop 16:9 via `<picture>`), `docs/photography-guide.md`.
- [ ] T4.6 Remove generated shoe-art from production path (dev/demo fallback only).
- [ ] T4.7 Acceptance: LCP image AVIF/WebP at right width (Playwright network assertion); CLS 0; Lighthouse mobile perf >= 90 on home + PDP.

---

## Phase 2 — Storefront experience

### P05 — Homepage premium sections and builder extensions

- [ ] T5.1 Design pass on all existing sections at 360px (snap carousels, aspect ratios, zero-CLS skeletons).
- [ ] T5.2 New section types: flash-sale (countdown), collection-grid, category-banner-pair, brand-grid, video-spotlight, trust-bar, recently-viewed, faq-accordion, newsletter-band, best-sellers (order_items aggregate) — registry + Zod config + admin editor + bn/en + e2e.
- [ ] T5.3 Hero: art-directed images, dual CTA, swipe, pause on hover/focus, reduced-motion, first slide priority only.
- [ ] T5.4 Typed product source union (manual/category/brand/tag/newest/best-selling/discounted/low-stock) through one shared query layer with kvMemo.
- [ ] T5.5 Admin builder: live preview iframe, presets, duplicate, per-section schedule, inline validation errors; usable on phone.
- [ ] T5.6 Suspense streaming below first two sections; e2e zero-deploy proof for new sections; home perf >= 90, CLS <= 0.05.

### P06 — Product listing, category and search experience

- [ ] T6.1 URL-state filters (multi brand/size/color, price range, discount, availability, rating, new, sale) with Zod validation and canonical URLs.
- [ ] T6.2 Facets with live counts (kvMemo, tag `products-list`), zero-count disabled state.
- [ ] T6.3 Mobile filter Sheet with "Show N results", chips + clear-all; desktop sidebar; sort dropdown.
- [ ] T6.4 ProductCard polish: 4:5 image, hover second image, color swatches (4 + count), badge stack, wishlist 44px, quick-add size sheet.
- [ ] T6.5 Accessible pagination + load-more, scroll preserved on back.
- [ ] T6.6 Category landing pages (banner/SEO columns migration), subcategory tiles, best sellers row.
- [ ] T6.7 Brand pages /brands, /brands/[slug].
- [ ] T6.8 Search page: same filters, "did you mean" fallback, zero-result state, `search_queries` table migration.
- [ ] T6.9 /sale and /new curated listings.
- [ ] T6.10 Covering indexes from EXPLAIN QUERY PLAN; 500-product realistic seed; p95 listing < 300ms.

### P07 — Product detail page (conversion-grade)

- [ ] T7.1 Gallery: mobile swipe + dots, desktop zoom lightbox (pinch, keyboard, focus trap), color-linked images, optional video slot.
- [ ] T7.2 Buy box: swatch thumbnails, size availability states, quantity by stock, variant price override, "Only N pairs left", district-based delivery estimate, payment availability marks, authenticity/returns list.
- [ ] T7.3 Size guide Sheet: size_charts (EU/UK/US/cm), foot-length finder, fit notes (new column), SVG illustrations.
- [ ] T7.4 Stock alerts ("notify me", Turnstile + rate limit, `stock_alerts` table).
- [ ] T7.5 Reviews: summary + distribution, verified badge, photo reviews, helpful votes, gated submission (delivered order), moderation flag; AggregateRating JSON-LD from approved only.
- [ ] T7.6 Content blocks: sanitized description, specs table, delivery/returns tabs, cross-sell (`product_relations`), related fallback, recently viewed.
- [ ] T7.7 Sticky mobile purchase bar; share + WhatsApp deep link; add-to-cart/buy-now with optimistic UI + cart drawer confirmation.
- [ ] T7.8 e2e 360px: color → size → cart drawer exact variant; out-of-stock not selectable; size guide 25.5cm recommendation; PDP perf >= 90, a11y >= 95.

### P08 — Server-side cart, wishlist and cart drawer

- [ ] T8.1 Server cart of record: HttpOnly signed cart cookie for guests, customer carts on login, merge on login (verify `mergeSessionCart`), all mutations server actions, server-computed prices.
- [ ] T8.2 CartProvider optimistic layer (useOptimistic) over server actions; server-rendered initial count.
- [ ] T8.3 Cart drawer + /cart page: stock/price-change warnings, free-shipping progress, coupon live preview (server action), district shipping estimate, sticky checkout CTA.
- [ ] T8.4 30-day persistence + abandoned-cart cron skeleton.
- [ ] T8.5 Server wishlist (`wishlist_items` migration) with localStorage merge on login; wishlist page with badges.
- [ ] T8.6 Edge cases: two tabs, expired variants, deleted products, over-stock quantity, invalid coupon; pricing/coupon unit tests; cross-device cart e2e.

### P09 — Checkout, payments and order placement

- [ ] T9.1 Mobile-first checkout: BD phone validation, division→district→upazila cascade (bundled geo dataset), zone fee on district change, progressive sections, summary + sticky total bar, inline bn/en validation.
- [ ] T9.2 Server truth: full recompute, idempotency key (orders migration, unique index), rate limit + Turnstile, fraud signals.
- [ ] T9.3 Order numbers entropy verified; success page with payment instructions + tracking + account upgrade.
- [ ] T9.4 `PaymentProvider` interface + registry; cod + manual_mfs; ONE real gateway (default SSLCommerz: sandbox/live secrets, redirect + IPN webhook route, idempotent transitions, amount verification, retry payment, reconciliation cron). [-] owner decision on gateway choice.
- [ ] T9.5 COD guard rails: partial advance option, phone confirmation flag.
- [ ] T9.6 Inventory: reserve at placement, release unpaid after timeout (cron), inventory_movements.
- [ ] T9.7 Domain events dispatcher (order.placed, payment.paid, payment.failed).
- [ ] T9.8 Tests: totals engine, coupon edges, idempotency, webhook replay, amount mismatch, stock race; e2e COD + MFS + mocked gateway at 360px.

### P10 — Customer accounts and order tracking

- [ ] T10.1 Phone OTP login/registration (hashed in KV, rate limited, resend cooldown), email+password secondary, password reset (email + OTP), session management page.
- [ ] T10.2 Account dashboard: Overview, Orders (timeline, reorder, invoice, returns), Addresses, Wishlist, Reviews, Profile (marketing_consent, preferred_locale columns), Security.
- [ ] T10.3 /track hardening (no enumeration, uniform errors, rate limit, Turnstile), courier link placeholder.
- [ ] T10.4 Data rights: export JSON, delete/anonymize account.
- [ ] T10.5 e2e: OTP login (mocked SMS), guest→claim by phone, timeline, cancel pending order, reorder; OTP brute force lock tests.

### P11 — Notifications: email, SMS and WhatsApp

- [ ] T11.1 `src/lib/notify/` with EmailProvider/SmsProvider interfaces + `notification_outbox` table + retrying cron consumer.
- [ ] T11.2 Pick email provider (Workers-compatible HTTPS API) and BD SMS gateway; SPF/DKIM/DMARC docs; Unicode Bangla segmentation.
- [ ] T11.3 Bilingual branded templates (no emoji, mobile-first HTML + text alt): order/payment/shipped/delivered/review request, cancellation, refund, OTP, reset, back-in-stock, abandoned cart (max 2, consent), newsletter welcome.
- [ ] T11.4 Admin notification settings (per-event toggles, test-send, quiet hours) via settings (zero-deploy).
- [ ] T11.5 Staff alerts + optional admin Web Push; printable invoice route (print stylesheet, no PDF libs in Worker).
- [ ] T11.6 Compliance: unsubscribe, consent, delivery logs per order/customer; failed provider never blocks placement; outbox/retry/template unit tests + lifecycle e2e (mocked).

---

## Phase 3 — Admin panel

### P12 — Admin foundation and design pass

- [ ] T12.1 Responsive admin shell: desktop sidebar (permission-aware, counters), command palette (Ctrl+K), mobile app bar + sheet nav + sticky action bars.
- [ ] T12.2 Standardize all admin forms on design-system primitives (FormField, inline Zod errors, unsaved-changes guard); remove raw inputs.
- [ ] T12.3 Server-side DataTable pattern: URL-driven search/filters/sort/pagination, bulk actions + CSV export, mobile card rows.
- [ ] T12.4 Reusable components: PageHeader, StatCard, StatusBadge, ConfirmDialog, EmptyState, FilterBar, DateRangePicker, RichTextEditor, MediaPicker, KeyValue, Timeline.
- [ ] T12.5 New permissions (reviews:manage, media:manage, shipping:manage, analytics:read, notifications:manage) + role-matrix unit tests; 403 page.
- [ ] T12.6 Admin security: re-auth before sensitive actions, idle timeout, TOTP 2FA (Web Crypto, recovery codes), session list with IP/UA.
- [ ] T12.7 Admin i18n pass; e2e admin usable at 360px; axe clean on shell + table page.

### P13 — Admin dashboard, analytics and media library

- [ ] T13.1 Permission-aware dashboard: KPIs (revenue, orders, AOV, units, customers, refund rate, COD mix), trend charts (flat inline SVG), top products/categories, low stock, pending actions queue, zero-result search terms; repos/analytics.ts aggregates, kvMemo cached.
- [ ] T13.2 Reports (product/category/brand/district/payment, inventory valuation, cohorts, coupon performance) + CSV export; Asia/Dhaka timezone correct.
- [ ] T13.3 Media library /admin/media: grid, search, upload with progress, alt text bn/en, usage lookup, safe delete, replace-in-place, storage summary.
- [ ] T13.4 Health page: icons (not glyphs), D1 sizes, cron status, outbox backlog, webhook failures, error viewer, version info.
- [ ] T13.5 Acceptance: dashboard p95 < 1s at 10k orders seeded; aggregate unit tests on fixture data.

### P14 — Admin catalog: products, variants, categories, brands

- [ ] T14.1 Product list: server table with filters/bulk actions/CSV export/inline featured toggle.
- [ ] T14.2 Product editor: Basics/Pricing (cost price column)/Media (drag reorder, color assign)/Variants matrix generator + bulk fill/Details/SEO/Relations/Visibility tabs, sticky save bar, duplicate, autosave draft.
- [ ] T14.3 Size charts CRUD; categories tree CRUD (images, banners, SEO); brands CRUD.
- [ ] T14.4 CSV import with dry-run report + idempotent upsert; full export.
- [ ] T14.5 Audit diffs, tag revalidation (product:{id}, products-list, category:{id}); storefront-update-under-5s e2e for price/stock/image/color.
- [ ] T14.6 Acceptance: 3 colors x 8 sizes product in < 2 minutes (Playwright timing), then purchase it on storefront; CSV round-trip identical.

### P15 — Admin orders, payments and returns

- [ ] T15.1 Orders list: filters, saved views, bulk actions, SLA highlighting.
- [ ] T15.2 Order detail: customer card, payment panel (verify MFS, gateway, refund), internal notes, timeline, allowed-states-only transitions, address edit, add/remove items pre-packing, resend confirmation, print invoice/label.
- [ ] T15.3 Staff order creation (phone/Facebook orders) with `orders.source` migration.
- [ ] T15.4 Returns/exchanges: `returns` + `return_items` migration, state machine + tests, restock option, refund paths.
- [ ] T15.5 Cancellations + failed delivery handling; fraud/blocklist (`blocked_contacts`) with risk hints.
- [ ] T15.6 e2e full lifecycle with mock courier; illegal-transition unit tests.

### P16 — Courier integrations and shipping management

- [ ] T16.1 `CourierProvider` interface + registry; Steadfast + Pathao adapters, RedX skeleton; credentials in secrets. [-] owner decision on couriers.
- [ ] T16.2 Send-to-courier (single + bulk), consignment tracking, webhook + polling backup, customer-visible status.
- [ ] T16.3 Shipping zones admin CRUD (district multi-select, fees, thresholds, ETA, COD flags, weight surcharge columns).
- [ ] T16.4 COD reconciliation (settlement CSV import, remitted dashboard).
- [ ] T16.5 Delivery slot/ETA messaging (cutoff setting).
- [ ] T16.6 Contract tests with recorded fixtures; webhook replay safe; mock-courier e2e.

### P17 — Admin: inventory, customers, coupons, reviews, staff, settings

- [ ] T17.1 Inventory: variant table, inline adjust with reason (applyStockDelta), movement history, CSV stock-take, suppliers + stock_receipts, low-stock/dead-stock reports, stock_alerts demand report.
- [ ] T17.2 Customers: segments, detail page, merge duplicates, export with consent filter.
- [ ] T17.3 Coupons: full CRUD + bulk code generation + usage stats + plain-language rules preview; single validation engine shared with storefront.
- [ ] T17.4 Reviews moderation queue + aggregate recompute (denormalized columns migration).
- [ ] T17.5 Staff management (invite, roles, deactivate, sessions, 2FA status, audit view).
- [ ] T17.6 Settings expansion (store profile, checkout rules, providers, maintenance mode, retention...).
- [ ] T17.7 Role-matrix e2e; audit + revalidation coverage; stock adjustment visible on PDP immediately.

---

## Phase 4 — Growth, performance, security, quality

### P18 — SEO, structured data, analytics and marketing feeds

- [ ] T18.1 Dynamic sitemap index (bn/en alternates, lastmod, chunked) + robots for facets.
- [ ] T18.2 Metadata API: templates, canonicals, hreflang, OG/Twitter with dynamic OG images, noindex on thin pages.
- [ ] T18.3 JSON-LD: Organization, WebSite+SearchAction, Breadcrumb, Product+offers, AggregateRating (approved only), ItemList, FAQ; schema-shape unit tests.
- [ ] T18.4 Analytics layer: typed event API + GA4, Meta Pixel + Conversions API (hashed PII, event_id dedup); consent banner (bilingual) gating tags; CSP-safe loading after idle.
- [ ] T18.5 Product feeds /feeds/meta.xml + /feeds/google.xml with admin toggle.
- [ ] T18.6 Redirects table honored in proxy.ts (slug-change 301s); internal linking, 404 suggestions.
- [ ] T18.7 CI technical-SEO crawl script; Rich Results validation; SEO 100 targets.

### P19 — Performance engineering on Cloudflare Workers

- [ ] T19.1 Baseline measurement (Lighthouse, throttling, Server-Timing headers in non-prod, per-request query counter, Worker CPU, D1 counts).
- [ ] T19.2 Caching strategy per route class (edge cache/ISR tags/KV memo) for anonymous traffic without busting on personalized fragments; docs/caching.md.
- [ ] T19.3 D1: missing indexes, batch reads, N+1 removal, read replication/Smart Placement if beneficial (measured).
- [ ] T19.4 Bundle: analyze worker + client chunks, remove dead deps, 20% headroom budget file in CI.
- [ ] T19.5 Fonts: self-hosted subset WOFF2 (Hind Siliguri + Inter), preload critical weights, size-adjust fallback metrics.
- [ ] T19.6 Network: HTTP/3, early hints, immutable caching, cookie sizes, no blocking third parties.
- [ ] T19.7 Lighthouse CI regression gate with budgets; before/after table; TTFB <= 200ms from Dhaka edge for cached anonymous pages.

### P20 — Security hardening and data protection

- [ ] T20.1 Threat model doc (docs/security.md).
- [ ] T20.2 Harden: CSP (no unsafe-inline styles if feasible), COOP/CORP, cookie prefixes, CSRF on route handlers, SSRF-safe fetching, upload guards (decompression bombs), sanitizer XSS corpus tests, open-redirect checks, rate limits per public write endpoint (documented budgets).
- [ ] T20.3 Secrets runbook + gitleaks in CI; no secret history.
- [ ] T20.4 Cloudflare edge: WAF managed rules, rate-limit rules, bot policy, TLS/HSTS, DNSSEC, optional Access in front of /admin; docs/cloudflare-edge.md with reproducible config.
- [ ] T20.5 Data protection: PII inventory, retention cron, encrypted sensitive settings, D1 Time Travel + scheduled R2 export with restore drill.
- [ ] T20.6 Privacy/legal pages seeded bilingual drafts; consent logs; export/delete flow tested.
- [ ] T20.7 Automated security tests: auth edge cases, authorization matrix auto-discovery (fails when an action lacks can()), audit gate, ZAP baseline (report first).

### P21 — Accessibility, Bangla localization QA and content polish

- [ ] T21.1 axe + manual keyboard/screen-reader pass on all key pages; fix serious/critical; verify focus, aria-live, skip links, reduced motion, 200% zoom, text spacing overrides.
- [ ] T21.2 Bangla QA of every message (glossary docs/glossary-bn.md, numerals, Asia/Dhaka dates, plurals, mixed-script lang attributes).
- [ ] T21.3 Parity tooling: fail on key mismatch/unused key/emoji; hard-coded strings moved to messages.
- [ ] T21.4 Professional default content seeded (About, Contact, Delivery, Return, Privacy, Terms, FAQ, Size guide, Stores) + copywriting guide.
- [ ] T21.5 Microcopy review (empty/error/confirm/loading).
- [ ] T21.6 Acceptance: axe zero serious/critical at 360 + 1280; parity green.

### P22 — Test strategy and CI quality gates

- [ ] T22.1 Test pyramid docs/testing.md; >= 85% coverage on src/lib + repos with CI gate; repos tested against real migrations (miniflare).
- [ ] T22.2 E2E device matrix + journeys (storefront + admin), deterministic (seeded, fixed clock, mocked network).
- [ ] T22.3 Visual regression baselines (mobile + desktop, light + dark).
- [ ] T22.4 axe in e2e + Lighthouse CI + k6 load test documented.
- [ ] T22.5 CI restructure: parallel jobs, caching, traces, required checks, PR preview deployments, production only from main after gates.
- [ ] T22.6 Flake policy (quarantine with owner + expiry).
- [ ] T22.7 Acceptance: pipeline < 12 min; deliberate regression caught (demonstrated then reverted).

---

## Phase 5 — Cloudflare deployment and launch

### P23 — Cloudflare infrastructure, environments and release process

- [ ] T23.1 Three isolated environments (local/preview/production) + idempotent bootstrap script + docs/infrastructure.md (Mermaid diagram).
- [ ] T23.2 Domain/DNS: apex + www redirect, staging subdomain behind Access, HTTPS/HSTS, email auth records (SPF/DKIM/DMARC), CAA, route collision checks.
- [ ] T23.3 Release flow: PR → preview + gates → merge → staging → production via manual approval; versions/gradual rollout + documented rollback.
- [ ] T23.4 Migration safety: snapshot diff gate, reject destructive without annotation, test on preview copy, auto D1 export before production apply.
- [ ] T23.5 Cron triggers for all scheduled jobs (idempotent, time-bounded, job_runs table surfaced in Health).
- [ ] T23.6 Observability: structured logging (no PII), pluggable error reporter, uptime checks, alert rules (error rate, p95, D1 errors, queue backlog, webhooks).
- [ ] T23.7 Cost/limits review + alarms.
- [ ] T23.8 CI hardening: pinned actions, least-privilege tokens, environments, concurrency, artifacts, post-deploy smoke with auto-rollback.

### P24 — Production readiness review, data migration and launch

- [ ] T24.1 Pre-launch audit (gates, Lighthouse 10 URLs, axe, security checklist, SEO crawl, load test, backup restore, monitoring alert test).
- [ ] T24.2 Catalog/content readiness: demo purge, real catalog CSV import, real photography, zones, live keys, legal pages, contact/social, analytics IDs, homepage composition; launch content checklist.
- [ ] T24.3 Business rules verification with owner on staging.
- [ ] T24.4 UAT: 40 numbered manual cases recorded.
- [ ] T24.5 Launch plan: freeze, DNS cutover, rollback plan, comms, first-48h + day-7/day-30 reviews.
- [ ] T24.6 Handover docs: ADMIN_GUIDE (bilingual staff), RUNBOOK, ARCHITECTURE, CONTRIBUTING.
- [ ] T24.7 Post-launch backlog grooming (loyalty, gift cards, size rec ML, chat, B2B...).
- [ ] T24.8 Acceptance: signed-off checklist; smoke suite green; alerts verified; staff can operate from docs alone.

---

## Deployment log

| Task | Commit | CI | Deployed (production) | Verified |
|------|--------|-----|----------------------|----------|
| T0.1 | — | — | — | repo audited locally |
