# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: storefront.spec.ts >> quick choose-size flow adds a line and updates cart badges
- Location: tests/e2e/storefront.spec.ts:60:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('dialog').locator('button:enabled').filter({ hasText: 'UK 6' }).first()
    - locator resolved to <button type="button" aria-pressed="false" class="flex cursor-pointer flex-col items-center gap-1 rounded-tile border px-2 py-2 transition-colors duration-150 outline-offset-2 disabled:pointer-events-none disabled:opacity-40 border-border bg-surface-raised hover:border-border-strong hover:bg-secondary">…</button>
  - attempting click action
    2 × waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - <div data-state="open" aria-hidden="true" data-aria-hidden="true" class="fixed inset-0 z-[var(--z-overlay)] bg-black/50"></div> intercepts pointer events
    - retrying click action
    - waiting 20ms
    2 × waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - <div data-state="open" aria-hidden="true" data-aria-hidden="true" class="fixed inset-0 z-[var(--z-overlay)] bg-black/50"></div> intercepts pointer events
    - retrying click action
      - waiting 100ms
    56 × waiting for element to be visible, enabled and stable
       - element is visible, enabled and stable
       - scrolling into view if needed
       - done scrolling
       - <div data-state="open" aria-hidden="true" data-aria-hidden="true" class="fixed inset-0 z-[var(--z-overlay)] bg-black/50"></div> intercepts pointer events
     - retrying click action
       - waiting 500ms
    - waiting for element to be visible, enabled and stable

```

# Page snapshot

```yaml
- generic:
  - generic [aria-hidden]:
    - link:
      - /url: "#main"
      - text: Skip to content
    - generic: ৳৩,০০০ টাকার বেশি অর্ডারে ডেলিভারি ফ্রি
    - banner:
      - generic:
        - button
        - link:
          - /url: /
          - generic: জু
          - generic:
            - text: জুতা ঘর
            - generic: Juta Ghor
        - button
        - button:
          - generic: "ভাষা: বাংলা"
        - link:
          - /url: /account
        - generic:
          - button
    - main:
      - generic:
        - generic:
          - generic:
            - generic:
              - paragraph: নতুন সিজন · নতুন আগমন
              - heading [level=1]:
                - text: আরামে হাঁটুন, গর্বে হাঁটুন
                - generic: আরামে হাঁটুন, গর্বে হাঁটুন
              - paragraph:
                - text: দোকানে যে রঙ ও সাইজ দেখেছেন, প্রতিটি মডেলে সেগুলোই পাবেন — লাইভ স্টক আর সারাদেশে ক্যাশ অন ডেলিভারি।
                - generic: দোকানে যে রঙ ও সাইজ দেখেছেন, প্রতিটি মডেলে সেগুলোই পাবেন — লাইভ স্টক আর সারাদেশে ক্যাশ অন ডেলিভারি।
              - generic:
                - link:
                  - /url: /products
                  - text: এখনই কিনুন
                - link:
                  - /url: /products?sort=newest
                  - text: নতুন দেখুন
        - region:
          - generic:
            - generic:
              - heading [level=2]: ক্যাটাগরি অনুযায়ী কিনুন
            - list:
              - listitem:
                - link:
                  - /url: /products?category=sneakers
                  - generic:
                    - text: স্নিকার্স
                    - generic: Sneakers
              - listitem:
                - link:
                  - /url: /products?category=formal
                  - generic:
                    - text: ফরমাল জুতা
                    - generic: Formal Shoes
              - listitem:
                - link:
                  - /url: /products?category=sandals
                  - generic:
                    - text: স্যান্ডেল
                    - generic: Sandals
              - listitem:
                - link:
                  - /url: /products?category=boots
                  - generic:
                    - text: বুটস
                    - generic: Boots
              - listitem:
                - link:
                  - /url: /products?category=sports
                  - generic:
                    - text: স্পোর্টস
                    - generic: Sports
            - link:
              - /url: /products
              - text: সব দেখুন
        - region:
          - generic:
            - generic:
              - generic:
                - paragraph: সবে এসেছে
                - heading [level=2]: নতুন আগমন
            - generic:
              - list:
                - listitem:
                  - article:
                    - link:
                      - /url: /products/velvet-loafer
                    - generic:
                      - paragraph: Rupali Shoes
                      - heading [level=3]:
                        - link:
                          - /url: /products/velvet-loafer
                          - text: ভেলভেট লোফার
                          - generic: / Velvet Loafer
                      - list:
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                      - generic:
                        - generic: ৳৪,৮০০
                        - button: সাইজ বাছুন
                - listitem:
                  - article:
                    - link:
                      - /url: /products/prime-court
                      - generic: −16%
                    - generic:
                      - paragraph: Meghna Footwear
                      - heading [level=3]:
                        - link:
                          - /url: /products/prime-court
                          - text: প্রাইম কোর্ট
                          - generic: / Prime Court
                      - list:
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                      - generic:
                        - generic:
                          - generic: ৳৩,২০০
                          - generic: ৳৩,৮০০
                        - button: সাইজ বাছুন
                - listitem:
                  - article:
                    - link:
                      - /url: /products/campus-low
                      - generic: −14%
                    - generic:
                      - paragraph: Meghna Footwear
                      - heading [level=3]:
                        - link:
                          - /url: /products/campus-low
                          - text: ক্যাম্পাস লো
                          - generic: / Campus Low
                      - list:
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                      - generic:
                        - generic:
                          - generic: ৳১,৮০০
                          - generic: ৳২,১০০
                        - button: সাইজ বাছুন
                - listitem:
                  - article:
                    - link:
                      - /url: /products/trail-blaze
                      - generic: −10%
                    - generic:
                      - paragraph: Duronto
                      - heading [level=3]:
                        - link:
                          - /url: /products/trail-blaze
                          - text: ট্রেইল ব্লেজ
                          - generic: / Trail Blaze
                      - list:
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                      - generic:
                        - generic:
                          - generic: ৳৫,২০০
                          - generic: ৳৫,৮০০
                        - button: সাইজ বাছুন
                - listitem:
                  - article:
                    - link:
                      - /url: /products/leather-sandal-pro
                    - generic:
                      - paragraph: Rupali Shoes
                      - heading [level=3]:
                        - link:
                          - /url: /products/leather-sandal-pro
                          - text: লেদার স্যান্ডেল প্রো
                          - generic: / Leather Sandal Pro
                      - list:
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                      - generic:
                        - generic: ৳২,২০০
                        - button: সাইজ বাছুন
                - listitem:
                  - article:
                    - link:
                      - /url: /products/comfy-slide
                      - generic: −20%
                    - generic:
                      - paragraph: Meghna Footwear
                      - heading [level=3]:
                        - link:
                          - /url: /products/comfy-slide
                          - text: কামফি স্লাইড
                          - generic: / Comfy Slide
                      - list:
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                      - generic:
                        - generic:
                          - generic: ৳১,২০০
                          - generic: ৳১,৫০০
                        - button: সাইজ বাছুন
                - listitem:
                  - article:
                    - link:
                      - /url: /products/monsoon-trek
                      - generic: −9%
                    - generic:
                      - paragraph: Duronto
                      - heading [level=3]:
                        - link:
                          - /url: /products/monsoon-trek
                          - text: মনসুন ট্রেক
                          - generic: / Monsoon Trek
                      - list:
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                      - generic:
                        - generic:
                          - generic: ৳৫,৯০০
                          - generic: ৳৬,৫০০
                        - button: সাইজ বাছুন
                - listitem:
                  - article:
                    - link:
                      - /url: /products/oxford-elite
                    - generic:
                      - paragraph: Rupali Shoes
                      - heading [level=3]:
                        - link:
                          - /url: /products/oxford-elite
                          - text: অক্সফোর্ড এলিট
                          - generic: / Oxford Elite
                      - list:
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                        - listitem [aria-hidden]
                      - generic:
                        - generic: ৳৬,৮০০
                        - button: সাইজ বাছুন
            - link:
              - /url: /products?sort=newest
              - text: সব দেখুন
        - region:
          - generic:
            - heading [level=2]: আমাদের ব্র্যান্ডগুলো
            - list:
              - listitem:
                - link:
                  - /url: /products?brand=duronto
                  - text: Duronto
                  - generic: Duronto
              - listitem:
                - link:
                  - /url: /products?brand=meghna
                  - text: Meghna Footwear
                  - generic: Meghna Footwear
              - listitem:
                - link:
                  - /url: /products?brand=rupali
                  - text: Rupali Shoes
                  - generic: Rupali Shoes
        - region:
          - generic:
            - generic:
              - generic:
                - paragraph: ক্রেতাদের পছন্দ
                - heading [level=2]: বেস্ট সেলার
            - list:
              - listitem:
                - article:
                  - link:
                    - /url: /products/classic-derby
                    - generic: −11%
                  - generic:
                    - paragraph: Rupali Shoes
                    - heading [level=3]:
                      - link:
                        - /url: /products/classic-derby
                        - text: ক্লাসিক ডার্বি
                        - generic: / Classic Derby
                    - list:
                      - listitem [aria-hidden]
                      - listitem [aria-hidden]
                    - generic:
                      - generic:
                        - generic: ৳৫,৫০০
                        - generic: ৳৬,২০০
                      - button: সাইজ বাছুন
              - listitem:
                - article:
                  - link:
                    - /url: /products/street-canvas
                    - generic: −14%
                  - generic:
                    - paragraph: Meghna Footwear
                    - heading [level=3]:
                      - link:
                        - /url: /products/street-canvas
                        - text: স্ট্রিট ক্যানভাস
                        - generic: / Street Canvas
                    - list:
                      - listitem [aria-hidden]
                      - listitem [aria-hidden]
                      - listitem [aria-hidden]
                      - listitem [aria-hidden]
                    - generic:
                      - generic:
                        - generic: ৳২,৪০০
                        - generic: ৳২,৮০০
                      - button: সাইজ বাছুন
              - listitem:
                - article:
                  - link:
                    - /url: /products/urban-runner
                    - generic: −14%
                  - generic:
                    - paragraph: Duronto
                    - heading [level=3]:
                      - link:
                        - /url: /products/urban-runner
                        - text: আরবান রানার
                        - generic: / Urban Runner
                    - list:
                      - listitem [aria-hidden]
                      - listitem [aria-hidden]
                      - listitem [aria-hidden]
                    - generic:
                      - generic:
                        - generic: ৳৪,২০০
                        - generic: ৳৪,৯০০
                      - button: সাইজ বাছুন
            - link:
              - /url: /products?sort=featured
              - text: সব দেখুন
        - region:
          - list:
            - listitem:
              - generic:
                - generic: ক্যাশ অন ডেলিভারি
                - generic: জুতা হাতে পেয়ে টাকা দিন
            - listitem:
              - generic:
                - generic: সহজ এক্সচেঞ্জ
                - generic: সাইজ মানায়নি? ৭ দিনে এক্সচেঞ্জ
            - listitem:
              - generic:
                - generic: দ্রুত ডেলিভারি
                - generic: ঢাকায় ২৪–৪৮ ঘণ্টা, সারাদেশে ২–৪ দিন
        - region:
          - generic:
            - heading [level=2]: সাইজ অনুযায়ী কিনুন (UK)
            - paragraph: শুধু যেসব জোড়ায় আপনার সাইজ স্টকে আছে — বাছুন, শেষ।
            - list:
              - listitem:
                - link:
                  - /url: /products?size=3
                  - button: UK 3
              - listitem:
                - link:
                  - /url: /products?size=4
                  - button: UK 4
              - listitem:
                - link:
                  - /url: /products?size=5
                  - button: UK 5
              - listitem:
                - link:
                  - /url: /products?size=6
                  - button: UK 6
              - listitem:
                - link:
                  - /url: /products?size=7
                  - button: UK 7
              - listitem:
                - link:
                  - /url: /products?size=8
                  - button: UK 8
              - listitem:
                - link:
                  - /url: /products?size=9
                  - button: UK 9
              - listitem:
                - link:
                  - /url: /products?size=10
                  - button: UK 10
              - listitem:
                - link:
                  - /url: /products?size=11
                  - button: UK 11
        - region:
          - generic:
            - heading [level=2]: ক্রেতারা যা বলছেন
            - list:
              - listitem:
                - paragraph: রাতে আরবান রানার অর্ডার করি, সকালেই সাইজ নিশ্চিত করতে ফোন পাই। ফিটিং একদম পারফেক্ট, দরজায় এসে ক্যাশ দিলাম।
                - generic:
                  - paragraph:
                    - text: রাশেদুল ইসলাম
                    - generic: · ঢাকা
              - listitem:
                - paragraph: ক্লাউড স্ট্রাইডের রঙগুলো ছবির মতোই হাতে পেয়েছি। অর্ধ সাইজ বড় নিতে এক্সচেঞ্জ দুই দিনেই হয়ে গেল।
                - generic:
                  - paragraph:
                    - text: ফারহানা আক্তার
                    - generic: · চট্টগ্রাম
              - listitem:
                - paragraph: ফরমাল ডার্বি ভালো বক্সিংসহ এল, অতিরিক্ত ফিতাও ছিল। মলের দোকানের তুলনায় দাম সৎ।
                - generic:
                  - paragraph:
                    - text: তানভীর হাসান
                    - generic: · সিলেট
        - region:
          - generic:
            - generic:
              - heading [level=2]: আপনাদের স্টাইলে
              - link:
                - /url: https://instagram.com/jutaghor
                - text: "@jutaghor"
            - list:
              - listitem:
                - link:
                  - /url: https://instagram.com/jutaghor
              - listitem:
                - link:
                  - /url: https://instagram.com/jutaghor
              - listitem:
                - link:
                  - /url: https://instagram.com/jutaghor
              - listitem:
                - link:
                  - /url: https://instagram.com/jutaghor
            - paragraph: "@jutaghor ট্যাগ করুন, ফিচার হোন"
    - contentinfo:
      - generic:
        - region:
          - paragraph:
            - generic: জু
            - generic: জুতা ঘর
            - generic: Juta Ghor
          - paragraph: প্রতিটি মডেলে সব রঙ ও সাইজ, লাইভ স্টক, সারাদেশে ক্যাশ অন ডেলিভারি।
        - navigation:
          - paragraph: পলিসি
          - list:
            - listitem:
              - link:
                - /url: /policies/shipping
                - text: ডেলিভারি পলিসি
            - listitem:
              - link:
                - /url: /policies/returns
                - text: রিটার্ন ও এক্সচেঞ্জ
            - listitem:
              - link:
                - /url: /policies/privacy
                - text: প্রাইভেসি পলিসি
            - listitem:
              - link:
                - /url: /policies/terms
                - text: সার্ভিসের শর্তাবলি
        - region:
          - paragraph: যোগাযোগ
          - list:
            - listitem:
              - link:
                - /url: tel:+8801700000000
                - generic: +8801700-000000
            - listitem:
              - link:
                - /url: mailto:hello@jutaghor.test
                - text: hello@jutaghor.test
            - listitem:
              - link:
                - /url: https://wa.me/8801700000000
                - text: WhatsApp
            - listitem:
              - link:
                - /url: https://facebook.com/jutaghor
              - link:
                - /url: https://instagram.com/jutaghor
        - region:
          - paragraph: নিউজলেটার
          - paragraph: নতুন আগমন ও সৎ অফার — সপ্তাহে একটি মেইল, স্প্যাম নয়।
          - generic:
            - generic:
              - generic:
                - textbox:
                  - /placeholder: you@example.com
                - button
              - paragraph: সাবস্ক্রাইব করলে আমাদের প্রাইভেসি পলিসিতে সম্মত হচ্ছেন।
          - generic:
            - paragraph: পেমেন্ট মাধ্যম
            - list:
              - listitem: bKash
              - listitem: Nagad
              - listitem: Rocket
              - listitem: Upay
              - listitem:
                - generic: Cash on Delivery
      - generic:
        - generic:
          - paragraph: © 2026 জুতা ঘর · সর্বস্বত্ব সংরক্ষিত।
          - paragraph: বাংলাদেশের জন্য তৈরি
    - navigation:
      - link:
        - /url: /
        - generic: হোম
      - link:
        - /url: /products
        - generic: শপ
      - link:
        - /url: /search
        - generic: সার্চ
      - button:
        - generic: কার্ট
        - generic: কার্ট
      - link:
        - /url: /account
        - generic: অ্যাকাউন্ট
  - alert
  - dialog "আরবান রানার / Urban Runner" [ref=e2]:
    - heading "আরবান রানার / Urban Runner" [level=2] [ref=e5]:
      - text: আরবান রানার
      - generic [ref=e6]: / Urban Runner
    - generic [ref=e7]:
      - paragraph [ref=e8]: সাইজ বাছুন
      - generic [ref=e9]:
        - button "UK 6" [ref=e10] [cursor=pointer]
        - button "UK 7" [ref=e13] [cursor=pointer]
        - button "UK 8" [ref=e16] [cursor=pointer]
      - button "কার্টে যোগ করুন" [disabled]
    - button "Close sheet" [active] [ref=e19] [cursor=pointer]
```

# Test source

```ts
  1   | import { expect, test, type Page } from "@playwright/test";
  2   | 
  3   | /**
  4   |  * Storefront shell + home page smoke (mobile-first).
  5   |  * DB-dependent assertions are derived at runtime from the variants API so
  6   |  * the suite survives seed changes.
  7   |  */
  8   | 
  9   | const BOTTOM_NAV = "nav.fixed";
  10  | 
  11  | async function firstVariant(page: Page) {
  12  |   const res = await page.request.get("/api/products/urban-runner/variants");
  13  |   expect(res.ok()).toBeTruthy();
  14  |   const data = (await res.json()) as {
  15  |     variants: { size: string; colorName: string; stock: string }[];
  16  |   };
  17  |   const inStock = data.variants.find((v) => v.stock !== "out");
  18  |   expect(inStock, "urban-runner has an in-stock variant").toBeTruthy();
  19  |   return inStock!;
  20  | }
  21  | 
  22  | test("home renders hero, categories, arrivals and best sellers", async ({ page }) => {
  23  |   await page.goto("/");
  24  |   await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  25  |   // Seeded product surfaces on the home page (Bangla default locale)
  26  |   await expect(page.getByText("আরবান রানার").first()).toBeVisible();
  27  |   await expect(page.getByRole("heading", { name: "বেস্ট সেলার" })).toBeVisible();
  28  |   await expect(page.getByRole("heading", { name: "নতুন আগমন" })).toBeVisible();
  29  |   // Announcement bar (free-delivery threshold) — admin-editable
  30  |   await expect(page.getByText(/ডেলিভারি ফ্রি|Free delivery/).first()).toBeVisible();
  31  | });
  32  | 
  33  | test("mobile bottom nav is visible with safe-area bar; desktop hides it", async ({ page }) => {
  34  |   await page.goto("/");
  35  |   const nav = page.locator(BOTTOM_NAV);
  36  |   if ((page.viewportSize()?.width ?? 0) >= 1024) {
  37  |     await expect(nav).toBeHidden();
  38  |   } else {
  39  |     await expect(nav).toBeVisible();
  40  |     await expect(nav.getByRole("button", { name: "কার্ট" })).toBeVisible();
  41  |   }
  42  | });
  43  | 
  44  | test("mobile hamburger opens the full-height category drawer", async ({ page }) => {
  45  |   test.skip((page.viewportSize()?.width ?? 0) >= 1024, "drawer is a mobile-only affordance");
  46  |   await page.goto("/");
  47  |   await page.getByRole("button", { name: "মেনু খুলুন" }).click();
  48  |   await expect(page.getByText("ক্যাটাগরি দেখুন")).toBeVisible();
  49  |   await expect(page.getByRole("link", { name: /স্নিকার্স|ফরমাল জুতা|স্যান্ডেল/ }).first()).toBeVisible();
  50  | });
  51  | 
  52  | test("desktop mega menu lists categories and featured tiles", async ({ page }) => {
  53  |   test.skip((page.viewportSize()?.width ?? 0) < 1024, "mega menu is desktop-only");
  54  |   await page.goto("/");
  55  |   await page.getByRole("button", { name: "শপ" }).hover();
  56  |   await expect(page.getByText("বাছাইকৃত")).toBeVisible();
  57  |   await expect(page.getByRole("link", { name: "স্নিকার্স" }).first()).toBeVisible();
  58  | });
  59  | 
  60  | test("quick choose-size flow adds a line and updates cart badges", async ({ page }) => {
  61  |   test.skip((page.viewportSize()?.width ?? 0) >= 640, "choose-size button is mobile-only");
  62  |   const variant = await firstVariant(page);
  63  |   await page.goto("/");
  64  |   const card = page.locator("article", { hasText: "আরবান রানার" }).first();
  65  |   await card.getByRole("button", { name: "সাইজ বাছুন" }).click();
  66  | 
  67  |   const sizeButton = page.getByRole("dialog").locator("button:enabled", { hasText: `UK ${variant.size}` }).first();
> 68  |   await sizeButton.click();
      |                    ^ Error: locator.click: Test timeout of 30000ms exceeded.
  69  |   await page.getByRole("button", { name: "কার্টে যোগ করুন" }).click();
  70  | 
  71  |   // Cart drawer opens with the line and the count badge shows 1
  72  |   await expect(page.getByText("আপনার কার্ট")).toBeVisible();
  73  |   await expect(page.getByText(/সাবটোটাল|Subtotal/)).toBeVisible();
  74  |   await expect(page.locator("header").getByText(/^1$/, { exact: true })).toBeVisible();
  75  | });
  76  | 
  77  | test("search sheet opens on mobile and search page returns results", async ({ page }) => {
  78  |   await page.goto("/");
  79  |   if ((page.viewportSize()?.width ?? 0) < 768) {
  80  |     await page.getByRole("button", { name: "প্রোডাক্ট খুঁজুন" }).click();
  81  |     await expect(page.getByText("জনপ্রিয় সার্চ")).toBeVisible();
  82  |     await page.keyboard.press("Escape");
  83  |   }
  84  |   await page.goto("/search?q=%E0%A6%B8%E0%A7%8D%E0%A6%A8%E0%A6%BF%E0%A6%95%E0%A6%BE%E0%A6%B0%E0%A7%8D%E0%A6%B8");
  85  |   await expect(page.getByText(/টি প্রোডাক্ট পাওয়া গেছে/)).toBeVisible();
  86  | });
  87  | 
  88  | test("PDP lists per-variant color/size rows", async ({ page }) => {
  89  |   const variant = await firstVariant(page);
  90  |   await page.goto("/products/urban-runner");
  91  |   await expect(page.getByText(`${variant.colorName} / ${variant.size}`).first()).toBeVisible();
  92  | });
  93  | 
  94  | test("language switcher flips to English and back", async ({ page }) => {
  95  |   await page.goto("/");
  96  |   await page.getByRole("button", { name: "ভাষা পরিবর্তন" }).click();
  97  |   await page.getByRole("menuitem", { name: /English/ }).click();
  98  |   await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  99  |   await expect(page.getByRole("heading", { name: "Best sellers" })).toBeVisible();
  100 | });
  101 | 
  102 | test("no horizontal scroll at mobile width", async ({ page }) => {
  103 |   await page.goto("/");
  104 |   const overflow = await page.evaluate(
  105 |     () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  106 |   );
  107 |   expect(overflow).toBeLessThanOrEqual(0);
  108 | });
  109 | 
```