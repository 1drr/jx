/**
 * The demo catalog — 24 products shared by the seed script and the demo
 * media renderer. Color names map 1:1 onto the curated colorways of
 * src/lib/media/shoe-art.ts so every colorway renders from the same
 * parametric shape set. Art keys per color: -1 side · -2 mirrored ·
 * -3 top · -4 detail.
 */
export interface ProductSpec {
  slug: string;
  nameEn: string;
  nameBn: string;
  brand: string;
  category: string;
  gender: "men" | "women" | "kids" | "unisex";
  priceTaka: number;
  compareAtTaka?: number;
  material: string;
  tags: string;
  featured?: boolean;
  colorNames: string[];
  /** Canonical UK size list for the product. */
  sizes: string[];
  descBn: string;
  descEn: string;
}

export const ADULT_SIZES = ["6", "7", "8", "9", "10", "11"];
export const KID_SIZES = ["1", "2", "3", "4", "5"];

/**
 * The 24-product demo catalog. Color names map 1:1 onto the curated
 * colorways of the SVG art library (src/lib/media/shoe-art.ts) so every
 * colorway renders from the same parametric shape set. Art keys per color:
 * -1 side · -2 mirrored · -3 top · -4 detail.
 */
export const PRODUCTS: ProductSpec[] = [
  // ── Sneakers ──
  { slug: "street-canvas", nameEn: "Street Canvas", nameBn: "স্ট্রিট ক্যানভাস", brand: "meghna", category: "sneakers", gender: "unisex", priceTaka: 2400, compareAtTaka: 2800, material: "Cotton canvas upper, vulcanized rubber sole", tags: "canvas casual ক্যাজুয়াল college everyday", featured: true, colorNames: ["Black", "White", "Olive", "Red"], sizes: ADULT_SIZES, descBn: "প্রতিদিনের প্রাণবন্ত পায়চারির জন্য ভালকানাইজড ক্যানভাস স্নিকার — হালকা, টেকসই আর সব পোশাকের সাথে মানানসই।", descEn: "A vulcanized canvas sneaker for everyday wear — light, durable and easy to pair with anything." },
  { slug: "prime-court", nameEn: "Prime Court", nameBn: "প্রাইম কোর্ট", brand: "meghna", category: "sneakers", gender: "unisex", priceTaka: 3200, compareAtTaka: 3800, material: "PU leather upper, cupsole", tags: "sneakers basketball court unisex", colorNames: ["White", "Navy", "Grey"], sizes: ADULT_SIZES, descBn: "ক্লাসিক কোর্ট-স্টাইল সিলুয়েট, প্যাডেড কাপসোল — ক্যাম্পাস থেকে কোর্ট, সব জায়গায় আরাম।", descEn: "A classic court silhouette on a padded cupsole — comfortable from campus to court." },
  { slug: "sky-pop", nameEn: "Sky Pop", nameBn: "স্কাই পপ", brand: "meghna", category: "sneakers", gender: "women", priceTaka: 2600, compareAtTaka: 3100, material: "Knit upper, foam midsole", tags: "women মহিলা sneakers knit light casual", featured: true, colorNames: ["Cream", "Blue", "Mustard"], sizes: ADULT_SIZES, descBn: "নরম নিট আপার আর হালকা ফোম মিডসোল — সারাদিন দাঁড়িয়ে থাকলেও পা থাকবে ফ্রেশ।", descEn: "Soft knit upper on a featherweight foam midsole — fresh feet through the longest day." },
  { slug: "campus-low", nameEn: "Campus Low", nameBn: "ক্যাম্পাস লো", brand: "meghna", category: "sneakers", gender: "kids", priceTaka: 1800, compareAtTaka: 2100, material: "Synthetic leather, flexible kids sole", tags: "kids বাচ্চা school স্কুল sneakers velcro", colorNames: ["White", "Mustard"], sizes: KID_SIZES, descBn: "স্কুলের জন্য মজবুত লো-কাট স্নিকার — ভেলক্রো বন্ধ, নমনীয় সোল, সহজে ধোয়া যায়।", descEn: "A sturdy low-cut school sneaker — velcro strap, flexible sole, easy to clean." },
  // ── Running ──
  { slug: "urban-runner", nameEn: "Urban Runner", nameBn: "আরবান রানার", brand: "duronto", category: "running", gender: "men", priceTaka: 4200, compareAtTaka: 4900, material: "Engineered mesh upper, EVA midsole, rubber outsole", tags: "running দৌড় sports sneakers comfort আরাম daily", featured: true, colorNames: ["Black", "Grey", "Navy"], sizes: ADULT_SIZES, descBn: "শহরের রাস্তায় প্রতিদিনের দৌড়ের জন্য ইঞ্জিনিয়ার্ড মেশ আপার আর শক-অ্যাবজর্বিং EVA মিডসোল।", descEn: "Built for city miles — engineered mesh upper over a shock-absorbing EVA midsole." },
  { slug: "cloud-stride", nameEn: "Cloud Stride", nameBn: "ক্লাউড স্ট্রাইড", brand: "duronto", category: "running", gender: "women", priceTaka: 4600, material: "Knit upper, memory-foam insole", tags: "running দৌড় women মহিলা lightweight", colorNames: ["White", "Blue", "Cream"], sizes: ADULT_SIZES, descBn: "মেমরি-ফোম ইনসোলে পা বসে যায় মেঘের মতো — লম্বা ওয়াক আর জগিং দুটোতেই আরাম।", descEn: "A memory-foam insole that feels like walking on clouds — for long walks and easy jogs." },
  { slug: "tempo-flow", nameEn: "Tempo Flow", nameBn: "টেম্পো ফ্লো", brand: "duronto", category: "running", gender: "unisex", priceTaka: 5100, compareAtTaka: 5800, material: "Ripstop mesh, carbon-rubber pods", tags: "running দৌড় tempo sport unisex", colorNames: ["Navy", "Red", "Olive"], sizes: ADULT_SIZES, descBn: "দ্রুত ছন্দের দৌড়ের জন্য হালকা রিপস্টপ আপার আর গ্রিপি রাবার পড।", descEn: "Light ripstop upper and grippy rubber pods for fast-tempo runs." },
  { slug: "dash-junior", nameEn: "Dash Junior", nameBn: "ড্যাশ জুনিয়র", brand: "duronto", category: "running", gender: "kids", priceTaka: 2400, material: "Breathable mesh, hook-and-loop strap", tags: "kids বাচ্চা running দৌড় sport", colorNames: ["Red", "Blue"], sizes: KID_SIZES, descBn: "খেলাধুলায় ছোট্ট পায়ের জন্য হালকা মেশ রানার — এক টানে ভেলক্রো বন্ধ।", descEn: "A light mesh runner for little feet — one-pull velcro closure." },
  // ── Formal ──
  { slug: "classic-derby", nameEn: "Classic Derby", nameBn: "ক্লাসিক ডার্বি", brand: "rupali", category: "formal", gender: "men", priceTaka: 5500, compareAtTaka: 6200, material: "Full-grain leather upper, leather-lined footbed", tags: "formal ফরমাল office অফিস leather wedding বিয়ে", featured: true, colorNames: ["Black", "Brown"], sizes: ADULT_SIZES, descBn: "ফুল-গ্রেইন লেদারের ক্লাসিক ডার্বি — অফিস হোক বা বিয়ের মঞ্চ, সব জায়গায় মানানসই।", descEn: "A classic derby in full-grain leather — at home in the office and at the wedding stage." },
  { slug: "oxford-elite", nameEn: "Oxford Elite", nameBn: "প্রিমিয়াম ফুল-গ্রেইন লেদার অক্সফোর্ড ফরমাল জুতা", brand: "rupali", category: "formal", gender: "men", priceTaka: 6800, material: "Calfskin leather, stitched leather sole", tags: "formal ফরমাল premium oxford wedding বিয়ে", colorNames: ["Black", "Brown", "Tan"], sizes: ADULT_SIZES, descBn: "ক্যালফস্কিন লেদার, হাতে সেলাই করা লেদার সোল — সাজানো পোশাকের সবচেয়ে পরিচিত সঙ্গী।", descEn: "Calfskin leather on a hand-stitched sole — the sharpest companion to tailored wear." },
  { slug: "velvet-loafer", nameEn: "Velvet Loafer", nameBn: "ভেলভেট লোফার", brand: "rupali", category: "formal", gender: "women", priceTaka: 4800, material: "Velvet upper, padded insole", tags: "loafer লোফার women মহিলা party formal", colorNames: ["Black", "Red", "Navy"], sizes: ADULT_SIZES, descBn: "পার্টির রাতের জন্য ভেলভেট লোফার — প্যাডেড ইনসোলে নাচতে থাকুন আরামে।", descEn: "A velvet loafer for party nights — dance on, the insole is padded." },
  { slug: "grace-derby", nameEn: "Grace Derby", nameBn: "গ্রেস ডার্বি", brand: "rupali", category: "formal", gender: "women", priceTaka: 5200, compareAtTaka: 6000, material: "Polished leather, low block heel", tags: "women মহিলা formal ফরমাল office leather", colorNames: ["Black", "Tan", "Maroon"], sizes: ADULT_SIZES, descBn: "নারীদের ফরমাল পোশাকের জন্য লো-ব্লক হিল ডার্বি — সারাদিনের অফিস আরামে।", descEn: "A low-block-heel derby for formal dressing — office-day comfort built in." },
  // ── Sandals ──
  { slug: "comfy-slide", nameEn: "Comfy Slide", nameBn: "কামফি স্লাইড", brand: "meghna", category: "sandals", gender: "unisex", priceTaka: 1200, compareAtTaka: 1500, material: "Soft EVA strap and footbed", tags: "sandals স্যান্ডেল slide home casual গরম", colorNames: ["Black", "Navy", "Grey"], sizes: ADULT_SIZES, descBn: "ঘরে-বাইরে এক পায়ে স্লাইড — নরম EVA ফুটবেড হাঁটাকে সহজ করে দেয়।", descEn: "Slide in and go — the soft EVA footbed makes every step easier." },
  { slug: "leather-sandal-pro", nameEn: "Leather Sandal Pro", nameBn: "লেদার স্যান্ডেল প্রো", brand: "rupali", category: "sandals", gender: "men", priceTaka: 2200, material: "Vegetable-tanned leather straps", tags: "leather sandals স্যান্ডেল summer গরম", colorNames: ["Tan", "Brown"], sizes: ADULT_SIZES, descBn: "ভেজিটেবল-ট্যানড লেদারের চওড়া স্ট্র্যাপ — গরমে পা থাকবে ঠান্ডা, মজবুত থাকবে স্যান্ডেল।", descEn: "Broad vegetable-tanned leather straps — cool feet in summer, sturdy underfoot." },
  { slug: "seaside-slide", nameEn: "Seaside Slide", nameBn: "সিসাইড স্লাইড", brand: "meghna", category: "sandals", gender: "women", priceTaka: 1500, compareAtTaka: 1800, material: "Padded strap, water-friendly build", tags: "women মহিলা sandals স্যান্ডেল beach sea", colorNames: ["Cream", "Blue", "Mustard"], sizes: ADULT_SIZES, descBn: "সমুদ্র-সৈকত থেকে দোকান-পাট — পানি-বান্ধব স্লাইড, ধুলেই নতুন।", descEn: "From the sea front to the bazaar — a water-friendly slide, new again after a rinse." },
  { slug: "jute-twin-strap", nameEn: "Jute Twin Strap", nameBn: "জুট টুইন স্ট্র্যাপ", brand: "meghna", category: "sandals", gender: "women", priceTaka: 1900, material: "Hand-woven jute footbed, leather straps", tags: "jute পাট handloom sandals স্যান্ডেল ethnic", featured: true, colorNames: ["Tan", "Cream"], sizes: ADULT_SIZES, descBn: "হাতে বোনা পাটের ফুটবেড, লেদার স্ট্র্যাপ — দেশি কায়দায় আধুনিক ডিজাইন।", descEn: "A hand-woven jute footbed under leather straps — local craft, modern line." },
  // ── Boots ──
  { slug: "monsoon-trek", nameEn: "Monsoon Trek", nameBn: "মনসুন ট্রেক", brand: "duronto", category: "boots", gender: "men", priceTaka: 5900, compareAtTaka: 6500, material: "Waterproof coated leather, lugged rubber outsole", tags: "boots বুট monsoon বর্ষা waterproof trek", colorNames: ["Olive", "Brown"], sizes: ADULT_SIZES, descBn: "বর্ষার কাদা-জলে নিশ্চিন্ত — ওয়াটারপ্রুফ লেদার আর লাগড সোলের হাই-টপ।", descEn: "Wade through the monsoon — waterproof leather on a lugged outsole, high-top support." },
  { slug: "trail-blaze", nameEn: "Trail Blaze", nameBn: "ট্রেইল ব্লেজ", brand: "duronto", category: "boots", gender: "men", priceTaka: 6300, material: "Ripstop upper, aggressive trail outsole", tags: "trail ট্রেইল hiking sports খেলা outdoor", colorNames: ["Olive", "Black", "Mustard"], sizes: ADULT_SIZES, descBn: "পাহাড়ি পথের জন্য আক্রমণাত্মক ট্রেড সোল — প্রতিটি ধাপে গ্রিপ।", descEn: "An aggressive tread for hill trails — grip in every step." },
  { slug: "winter-lace-boot", nameEn: "Winter Lace Boot", nameBn: "উইন্টার লেস বুট", brand: "rupali", category: "boots", gender: "women", priceTaka: 5600, compareAtTaka: 6400, material: "Waxed leather, fleece-lined cuff", tags: "women মহিলা boots বুট winter leather", colorNames: ["Brown", "Black", "Maroon"], sizes: ADULT_SIZES, descBn: "ফ্লিস-লাইন্ড কাফ আর মোম-লেদার — শীতের সকালেও পা উষ্ণ, সাজটাও পুরো বাঁধে।", descEn: "A fleece-lined cuff over waxed leather — warm winter mornings, finished look all day." },
  { slug: "junior-trek", nameEn: "Junior Trek", nameBn: "জুনিয়র ট্রেক", brand: "duronto", category: "boots", gender: "kids", priceTaka: 2900, material: "Coated leather, hook-and-loop shaft", tags: "kids বাচ্চা boots বুট outdoor", colorNames: ["Olive", "Brown"], sizes: KID_SIZES, descBn: "ছোট অভিযাত্রীদের জন্য হালকা হাই-টপ — ভেলক্রো শ্যাফট, কাদায়ও স্থির পা।", descEn: "A light high-top for small explorers — velcro shaft, steady feet in the mud." },
  // ── Sports ──
  { slug: "court-smash", nameEn: "Court Smash", nameBn: "কোর্ট স্ম্যাশ", brand: "duronto", category: "sports", gender: "men", priceTaka: 4400, compareAtTaka: 5000, material: "Abrasion-resistant upper, gum outsole", tags: "sports খেলা court badminton tennis grip", featured: true, colorNames: ["Navy", "White", "Red"], sizes: ADULT_SIZES, descBn: "কোর্টে দ্রুত লেটারাল মুভমেন্টের জন্য অ্যাব্রেশন-প্রতিরোধী আপার আর গাম সোল।", descEn: "Abrasion-resistant upper on a gum outsole — built for fast lateral court moves." },
  { slug: "rally-pro", nameEn: "Rally Pro", nameBn: "র‍্যালি প্রো", brand: "duronto", category: "sports", gender: "women", priceTaka: 4100, material: "Breathable mesh, TPU stability shank", tags: "women মহিলা sports খেলা training", colorNames: ["Blue", "Grey", "Cream"], sizes: ADULT_SIZES, descBn: "ট্রেনিং সেশনে স্থিরতা দেয় TPU শ্যাংক — মেশ আপারে পা থাকে ঠান্ডা।", descEn: "A TPU shank keeps training sessions steady while mesh keeps feet cool." },
  { slug: "trainer-x", nameEn: "Trainer X", nameBn: "ট্রেইনার এক্স", brand: "duronto", category: "sports", gender: "unisex", priceTaka: 3600, compareAtTaka: 4200, material: "Knit-mesh hybrid, drop-in cushioning", tags: "sports খেলা gym training unisex", colorNames: ["Black", "Olive", "Mustard"], sizes: ADULT_SIZES, descBn: "জিমের ওজন-তোলা থেকে ক্লাস-এর কার্ডিও — ড্রপ-ইন কুশনিং সব রুটিনে সঙ্গী।", descEn: "From the rack to the class floor — drop-in cushioning for every routine." },
  { slug: "junior-star", nameEn: "Junior Star", nameBn: "জুনিয়র স্টার", brand: "meghna", category: "sports", gender: "kids", priceTaka: 2100, compareAtTaka: 2500, material: "Synthetic upper, flexible non-marking sole", tags: "kids বাচ্চা sports খেলা school", colorNames: ["White", "Red", "Blue"], sizes: KID_SIZES, descBn: "স্কুল-স্পোর্টস ডে-র জন্য নন-মার্কিং সোলের হালকা জুতা — লাফালাফিতে নিরাপদ গ্রিপ।", descEn: "A light non-marking sole for school sports days — safe grip for every jump." },
];

/** View suffix → art view, matching the four seeded product_images rows. */
export const ART_VIEW_BY_SUFFIX: Record<1 | 2 | 3 | 4, "side" | "mirrored" | "top" | "detail"> = {
	1: "side",
	2: "mirrored",
	3: "top",
	4: "detail",
};

/** Marketing media set — keys, aspect ratios and sources. Photos carry
 *  Unsplash provenance; compositions are generated in code (fallback). */
export interface MarketingAsset {
	key: string;
	/** Target pixel size (width × height). */
	size: [number, number];
	/** Unsplash photo id — when null, generate an art-directed composition. */
	unsplashId: string | null;
	/** What the asset illustrates (also the composition subject). */
	subject: "hero1" | "hero2" | "hero3" | "tile-men" | "tile-women" | "tile-kids" | "tile-sale" | "cat-sneakers" | "cat-formal" | "cat-sandals" | "cat-boots" | "cat-sports" | "cat-running" | "banner" | "banner-m";
}

export const MARKETING_ASSETS: MarketingAsset[] = [
	{ key: "content/hero-1-1600.webp", size: [1600, 700], unsplashId: "photo-1603808033192-082d6919d3e1", subject: "hero1" },
	{ key: "content/hero-2-1600.webp", size: [1600, 700], unsplashId: "photo-1449505278894-297fdb3edbc1", subject: "hero2" },
	{ key: "content/hero-3-1600.webp", size: [1600, 700], unsplashId: "photo-1560343090-f0409e92791a", subject: "hero3" },
	{ key: "content/hero-1-960.webp", size: [960, 1200], unsplashId: "photo-1603808033192-082d6919d3e1", subject: "hero1" },
	{ key: "content/hero-2-960.webp", size: [960, 1200], unsplashId: "photo-1449505278894-297fdb3edbc1", subject: "hero2" },
	{ key: "content/hero-3-960.webp", size: [960, 1200], unsplashId: "photo-1560343090-f0409e92791a", subject: "hero3" },
	{ key: "content/tile-men.webp", size: [800, 1000], unsplashId: "photo-1595341888016-a392ef81b7de", subject: "tile-men" },
	{ key: "content/tile-women.webp", size: [800, 1000], unsplashId: "photo-1543163521-1bf539c55dd2", subject: "tile-women" },
	{ key: "content/tile-kids.webp", size: [800, 1000], unsplashId: null, subject: "tile-kids" },
	{ key: "content/tile-sale.webp", size: [800, 1000], unsplashId: null, subject: "tile-sale" },
	{ key: "categories/sneakers.webp", size: [800, 1000], unsplashId: "photo-1525966222134-fcfa99b8ae77", subject: "cat-sneakers" },
	{ key: "categories/formal.webp", size: [800, 1000], unsplashId: "photo-1560343090-f0409e92791a", subject: "cat-formal" },
	{ key: "categories/sandals.webp", size: [800, 1000], unsplashId: null, subject: "cat-sandals" },
	{ key: "categories/boots.webp", size: [800, 1000], unsplashId: "photo-1449505278894-297fdb3edbc1", subject: "cat-boots" },
	{ key: "categories/sports.webp", size: [800, 1000], unsplashId: "photo-1520256862855-398228c41684", subject: "cat-sports" },
	{ key: "categories/running.webp", size: [800, 1000], unsplashId: null, subject: "cat-running" },
	{ key: "content/banner-eid-1600.webp", size: [1600, 533], unsplashId: null, subject: "banner" },
	{ key: "content/banner-eid-m.webp", size: [800, 1000], unsplashId: null, subject: "banner-m" },
];
