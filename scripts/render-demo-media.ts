/**
 * Demo media renderer — generates every seeded demo asset:
 *  1. Product art: 24 products × colors × 4 views → 1200×1200 WebP
 *     (parametric flat SVG → sharp → WebP; light neutral ground).
 *  2. Marketing media: hero slides (16:7 desktop + 4:5 mobile crops),
 *     promo/category tiles (4:5), banners (3:1 + mobile) — from free-license
 *     Unsplash photography when downloadable, else art-directed flat
 *     compositions built from the SVG shoes and color blocks.
 *
 * Output: .scratch/demo-media/<r2-key> + a manifest for the uploader.
 * Usage: npx tsx scripts/render-demo-media.ts [--photos-only|--art-only]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { join } from "node:path";
import sharp from "sharp";
import { PRODUCTS, MARKETING_ASSETS, type MarketingAsset } from "./demo-catalog";
import { colorwayFor, shoeDrawing, shoeArtSvg, typeForSlug, hashString, type Colorway, type ShoeView, type ShoeType } from "../src/lib/media/shoe-art";

const OUT = ".scratch/demo-media";
const PHOTOS = "/tmp/demo-photos";
const GROUNDS = ["#f5f4f0", "#f4f2ee", "#f3f4f1", "#f6f3ef"];
const ACCENTS = ["#c36500", "#b3273c", "#2f6f6a", "#28324d"];

/** Product art key views: -1 side · -2 mirrored · -3 top · -4 detail. */
const VIEW_BY_SUFFIX: Record<number, ShoeView> = { 1: "side", 2: "three-quarter", 3: "top", 4: "detail" };

async function svgToWebp(svg: string, size: [number, number], out: string): Promise<void> {
	mkdirSync(dirname(out), { recursive: true });
	await sharp(Buffer.from(svg)).resize(size[0], size[1]).webp({ quality: 82 }).toFile(out);
}

async function renderProductArt(): Promise<number> {
	let n = 0;
	for (const spec of PRODUCTS) {
		const type = typeForSlug(spec.slug);
		for (const colorName of spec.colorNames) {
			const colorSlug = colorName.toLowerCase();
			const colorway = colorwayFor(colorSlug);
			for (const suffix of [1, 2, 3, 4] as const) {
				const key = `products/${spec.slug}/${colorSlug}-${suffix}.webp`;
				const svg = shoeArtSvg({
					type,
					view: VIEW_BY_SUFFIX[suffix] ?? "side",
					colorway,
				});
				await svgToWebp(svg, [1200, 1200], join(OUT, key));
				n += 1;
			}
		}
	}
	return n;
}

/* ───────────────────── marketing compositions ───────────────────── */

/** Composition recipe per generated marketing subject. */
function compositionSvg(a: MarketingAsset): string {
	const [w, h] = a.size;
	const hsh = hashString(a.subject);
	const ground = GROUNDS[hsh % GROUNDS.length]!;
	const accent = ACCENTS[hsh % ACCENTS.length]!;

	const typeFor = (subject: string): ShoeType => {
		if (/kids|junior/.test(subject)) return "kids";
		if (/sandal|slide/.test(subject)) return "sandal";
		if (/running|runner/.test(subject)) return "runner";
		if (/formal/.test(subject)) return "oxford";
		if (/boot/.test(subject)) return "boot";
		if (/sport/.test(subject)) return "runner";
		return "sneaker";
	};
	const colorFor = (subject: string): Colorway => {
		if (/sale/.test(subject)) return colorwayFor("red");
		if (/kids/.test(subject)) return colorwayFor("mustard");
		if (/sandal/.test(subject)) return colorwayFor("tan");
		if (/running/.test(subject)) return colorwayFor("navy");
		return colorwayFor(["white", "navy", "brown", "olive", "blue"][hsh % 5]!);
	};

	// Vertical tiles/banners: one dominant shoe on a two-tone split.
	if (h > w) {
		const c = colorFor(a.subject);
		const type = typeFor(a.subject);
		const split = h * 0.42;
		const scale = (w / 1250) * 1.45;
		const x = w * 0.5 - 600 * scale;
		const y = split - 560 * scale;
		return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">
			<rect width="${w}" height="${h}" fill="${ground}"/>
			<rect width="${w}" height="${split}" fill="${c.secondary}" opacity="0.28"/>
			<circle cx="${w * 0.82}" cy="${split * 0.34}" r="${w * 0.17}" fill="${accent}" opacity="0.22"/>
			<rect x="${-w * 0.06}" y="${split - h * 0.05}" width="${w * 0.4}" height="${h * 0.09}" rx="${h * 0.02}" fill="${c.primary}" opacity="0.16"/>
			<g transform="translate(${x} ${y}) scale(${scale})">${shoeDrawing(c, type, "side")}</g>
			<rect x="${w * 0.5 - w * 0.26}" y="${h * 0.86}" width="${w * 0.52}" height="${h * 0.016}" rx="${h * 0.008}" fill="${c.primary}" opacity="0.45"/>
		</svg>`;
	}

	// Wide banners: a row of large shoes on pedestals.
	const types: ShoeType[] = ["sneaker", "runner", "oxford"];
	const colors = [colorwayFor("cream"), colorwayFor("red"), colorwayFor("tan")];
	const slots = w > h ? 3 : 2;
	const step = w / (slots + 1);
	const shoes = [...Array(slots)].map((_, i) => {
		const c = colors[i % colors.length]!;
		const scale = (h / 1250) * 1.9;
		const x = step * (i + 1) - 600 * scale;
		const y = h * 0.58 - 640 * scale;
		return `
			<rect x="${step * (i + 1) - w * 0.15}" y="${h * 0.76}" width="${w * 0.3}" height="${h * 0.05}" rx="${h * 0.01}" fill="${ACCENTS[i % ACCENTS.length]!}" opacity="0.3"/>
			<g transform="translate(${x} ${y}) scale(${scale})">${shoeDrawing(c, types[i % types.length]!, "side")}</g>`;
	});
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">
		<rect width="${w}" height="${h}" fill="#28324d"/>
		<rect width="${w}" height="${h * 0.14}" fill="#f1efe9" opacity="0.08"/>
		<rect x="0" y="${h * 0.2}" width="${w * 0.22}" height="${h * 0.66}" fill="#b3273c" opacity="0.14"/>
		${shoes.join("\n")}
	</svg>`;
}

async function renderMarketing(): Promise<number> {
	let n = 0;
	for (const a of MARKETING_ASSETS) {
		const out = join(OUT, a.key);
		if (a.unsplashId) {
			const photo = join(PHOTOS, `${a.unsplashId}.jpg`);
			try {
				await sharp(photo)
					.resize(a.size[0], a.size[1], { fit: "cover", position: "attention" })
					.webp({ quality: 80 })
					.toFile(out);
				n += 1;
				continue;
			} catch {
				console.log(`photo missing for ${a.key} — composing`);
			}
		}
		await svgToWebp(compositionSvg(a), a.size, out);
		n += 1;
	}
	return n;
}

async function main() {
	mkdirSync(OUT, { recursive: true });
	const only = process.argv[2];
	let count = 0;
	if (only !== "--photos-only") {
		count += await renderProductArt();
		console.log(`product art: ${count} files`);
	}
	if (only !== "--art-only") {
		const m = await renderMarketing();
		console.log(`marketing: ${m} files`);
		count += m;
	}
	writeFileSync(join(OUT, "manifest.json"), JSON.stringify({ count, generatedAt: new Date().toISOString() }));
	console.log(`total: ${count} files → ${OUT}/`);
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
