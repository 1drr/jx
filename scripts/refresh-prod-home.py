#!/usr/bin/env python3
"""Refresh the PRODUCTION homepage_sections to the retail configuration.

The production D1 was seeded from the pre-retail seed; this replaces the
sections with the retail design's configs (hero slider, promo tiles with
gender hrefs, tabbed best sellers with gender sources, lookbook, …).
Content is owner-editable afterwards (Homepage Builder) — this is a
one-time bootstrap, not a sync. Runs via wrangler (CF token from
.env.deploy).

Usage: python3 scripts/refresh-prod-home.py
"""
import json
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

env = {}
with open(os.path.join(ROOT, ".env.deploy"), encoding="utf-8") as f:
    for line in f:
        if "=" in line:
            k, v = line.strip().split("=", 1)
            env[k] = v

SECTIONS = [
    ("hero", "hero", {
        "imageKey": "content/hero-1200.webp",
        "slides": [
            {"eyebrowBn": "নতুন সিজন · নতুন আগমন", "eyebrowEn": "New season · New arrivals",
             "titleBn": "আরামে হাঁটুন, গর্বে হাঁটুন", "titleEn": "Walk comfortable, walk proud",
             "subtitleBn": "প্রতিটি মডেল প্রতিটি রঙ ও সাইজে — লাইভ স্টক আর ক্যাশ অন ডেলিভারি সুবিধায়।",
             "subtitleEn": "Every model in every color and size — with live stock and cash on delivery.",
             "ctaLabelBn": "শপিং শুরু করুন", "ctaLabelEn": "Shop now",
             "href": "/products", "imageKey": "content/hero-1200.webp", "mobileImageKey": "content/look1.webp"},
            {"eyebrowBn": "ঈদ কালেকশন ২০২৬", "eyebrowEn": "Eid Collection 2026",
             "titleBn": "উৎসবের জন্য প্রিমিয়াম ফরমাল", "titleEn": "Premium formal for the festive season",
             "subtitleBn": "চামড়ার ফিনিশ, আরামদায়ক ফিট — ঈদের প্রতিটি মুহূর্তের জন্য।",
             "subtitleEn": "Leather finishes and a comfortable fit for every Eid moment.",
             "ctaLabelBn": "কালেকশন দেখুন", "ctaLabelEn": "Shop the collection",
             "href": "/products?category=formal", "imageKey": "content/look3.webp", "mobileImageKey": "content/look3.webp"},
            {"eyebrowBn": "স্ট্রিট স্টাইল", "eyebrowEn": "Street style",
             "titleBn": "প্রতিদিনের স্নিকার্স", "titleEn": "Everyday sneakers, every color",
             "subtitleBn": "ক্যানভাস থেকে রানিং — স্টক লাইভ, সাইজ সব আছে।",
             "subtitleEn": "Canvas to running — live stock, every size.",
             "ctaLabelBn": "স্নিকার্স দেখুন", "ctaLabelEn": "Shop sneakers",
             "href": "/products?category=sneakers", "imageKey": "content/look4.webp", "mobileImageKey": "content/look4.webp"},
        ],
    }),
    ("promo-tiles", "promo_tiles", {
        "tiles": [
            {"titleBn": "মেন", "titleEn": "Men", "href": "/products?gender=men", "imageKey": "categories/men.webp"},
            {"titleBn": "উমেন", "titleEn": "Women", "href": "/products?gender=women", "imageKey": "categories/women.webp"},
            {"titleBn": "কিডস", "titleEn": "Kids", "href": "/products?gender=kids", "imageKey": "categories/kids.webp"},
            {"titleBn": "সেল", "titleEn": "Sale", "href": "/products?sale=1", "imageKey": "content/look2.webp"},
        ],
    }),
    ("value-props", "value_props", {
        "items": [
            {"icon": "cod", "labelBn": "ক্যাশ অন ডেলিভারি", "labelEn": "Cash on Delivery", "hintBn": "পণ্য হাতে পেয়ে পেমেন্ট", "hintEn": "Pay when it arrives"},
            {"icon": "exchange", "labelBn": "সহজ এক্সচেঞ্জ", "labelEn": "Easy exchange", "hintBn": "৭ দিনের এক্সচেঞ্জ", "hintEn": "7-day exchange"},
            {"icon": "truck", "labelBn": "দ্রুত ডেলিভারি", "labelEn": "Fast delivery", "hintBn": "সারাদেশে ২৪–৭২ ঘণ্টা", "hintEn": "24–72h nationwide"},
        ],
    }),
    ("category-tiles", "category_tiles", {}),
    ("new-arrivals", "product_carousel", {
        "eyebrowBn": "নতুন", "eyebrowEn": "New", "titleBn": "নতুন আগমন", "titleEn": "New arrivals",
        "source": "newest", "layout": "carousel", "limit": 8,
    }),
    ("banner-eid", "banner", {
        "titleBn": "ঈদ কালেকশন ২০২৬", "titleEn": "Eid Collection 2026",
        "bodyBn": "প্রিমিয়াম ফরমাল ও স্নিকার্স — আপনার পছন্দের রঙে।", "bodyEn": "Premium formal & sneakers — in your color.",
        "ctaLabelBn": "কালেকশন দেখুন", "ctaLabelEn": "Shop the collection",
        "href": "/products?category=formal", "imageKey": "content/look2.webp",
    }),
    ("best-sellers", "product_carousel", {
        "eyebrowBn": "জনপ্রিয়", "eyebrowEn": "Popular",
        "titleBn": "বেস্ট সেলার", "titleEn": "Best sellers",
        "source": "featured", "layout": "grid", "limit": 8,
        "tabs": [
            {"labelBn": "মেন", "labelEn": "Men", "source": "gender:men", "limit": 8},
            {"labelBn": "উমেন", "labelEn": "Women", "source": "gender:women", "limit": 8},
            {"labelBn": "কিডস", "labelEn": "Kids", "source": "gender:kids", "limit": 8},
        ],
    }),
    ("brand-strip", "brand_strip", {}),
    ("testimonials", "testimonials", {
        "titleBn": "কাস্টমার রিভিউ", "titleEn": "Customer reviews",
        "items": [
            {"authorBn": "তানজিল আহমেদ", "authorEn": "Tanzil Ahmed", "cityBn": "ঢাকা", "cityEn": "Dhaka",
             "textBn": "জুতার কোয়ালিটি দুর্দান্ত, ডেলিভারিও দ্রুত ছিল।", "textEn": "Excellent quality and quick delivery.", "rating": 5},
            {"authorBn": "নুসরাত জাহান", "authorEn": "Nusrat Jahan", "cityBn": "চট্টগ্রাম", "cityEn": "Chattogram",
             "textBn": "সাইজ পারফেক্ট ছিল, ধন্যবাদ!", "textEn": "Perfect fit, thank you!", "rating": 5},
            {"authorBn": "রাফি হাসান", "authorEn": "Rafi Hassan", "cityBn": "সিলেট", "cityEn": "Sylhet",
             "textBn": "ভালো লাগল, এক্সচেঞ্জও সহজ ছিল।", "textEn": "Liked it; exchange was easy too.", "rating": 4},
        ],
    }),
    ("shop-by-size", "shop_by_size", {}),
    ("lookbook", "lookbook", {
        "titleBn": "লুকবুক", "titleEn": "Lookbook",
        "images": [
            {"key": "content/look1.webp", "altBn": "রাস্তার স্টাইল", "altEn": "Street style"},
            {"key": "content/look2.webp", "altBn": "সাদা স্নিকার্স", "altEn": "White sneakers"},
            {"key": "content/look3.webp", "altBn": "লেদার কারুকাজ", "altEn": "Leather craftsmanship"},
            {"key": "content/look4.webp", "altBn": "জুতার কালেকশন", "altEn": "Shoe collection flat lay"},
        ],
    }),
    ("rich-text-about", "rich_text", {
        "titleBn": "জুতা ঘর সম্পর্কে", "titleEn": "About Juta Ghor",
        "bodyHtmlBn": "<p>জুতা ঘর — বাংলাদেশের প্রিমিয়াম জুতার অনলাইন শপ। আমরা ক্যাশ অন ডেলিভারি, bKash ও Nagad-এ পেমেন্ট নিই এবং সারাদেশে দ্রুত ডেলিভারি করি।</p>",
        "bodyHtmlEn": "<p>Juta Ghor — a premium footwear shop in Bangladesh. We accept Cash on Delivery, bKash and Nagad, and deliver fast nationwide.</p>",
    }),
]


def q(v: str) -> str:
    return "'" + v.replace("'", "''") + "'"


stmts = ["DELETE FROM homepage_sections;"]
for i, (key, type_, config) in enumerate(SECTIONS):
    uid = f"hs-prod-{i:02d}-{os.urandom(4).hex()}"
    stmts.append(
        f"INSERT INTO homepage_sections (id, seed_key, type, sort, is_visible, status, config_json, updated_at) "
        f"VALUES ({q(uid)}, {q(key)}, {q(type_)}, {i}, 1, 'published', {q(json.dumps(config, ensure_ascii=False))}, strftime('%s','now'));"
    )

os.makedirs(f"{ROOT}/.scratch/cf", exist_ok=True)
sql_path = f"{ROOT}/.scratch/cf/refresh-home.sql"
with open(sql_path, "w", encoding="utf-8") as f:
    f.write("\n".join(stmts) + "\n")
print(f"{len(stmts)} statements → {sql_path}")

out = subprocess.run(
    ["npx", "wrangler", "d1", "execute", "DB", "--env", "production",
     "--remote", "-y", "--file", sql_path],
    cwd=ROOT, capture_output=True, text=True, timeout=180,
    env={**os.environ,
         "CLOUDFLARE_API_TOKEN": env["CLOUDFLARE_API_TOKEN"],
         "CLOUDFLARE_ACCOUNT_ID": env["CLOUDFLARE_ACCOUNT_ID"]},
)
tail = (out.stdout or "")[-400:] + (out.stderr or "")[-600:]
print(tail)
if out.returncode != 0:
    sys.exit(1)
print("✓ production homepage_sections refreshed")
