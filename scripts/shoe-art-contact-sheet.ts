/* Contact sheet for visual QA of the parametric shoe art library.
 * Usage: npx tsx scripts/shoe-art-contact-sheet.ts [outPath]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
type ComposeInput = { input: Buffer; left: number; top: number };
import { COLORWAYS, shoeArtSvg, typeForSlug, type ShoeType } from "../src/lib/media/shoe-art";

const TYPES: ShoeType[] = ["sneaker", "runner", "oxford", "loafer", "sandal", "boot", "kids"];
const VIEWS = ["side", "three-quarter", "top", "detail"] as const;
const SHEET_TYPES = TYPES.slice(0, 4); // 4×5 grid keeps the sheet readable

async function main() {
	const out = process.argv[2] ?? "/tmp/shoe-art-sheet.png";
	mkdirSync("/tmp/shoe-art-cells", { recursive: true });
	const cell = 320;
	const cols = SHEET_TYPES.length;
	const rows = VIEWS.length;
	const comps: { input: Buffer; left: number; top: number }[] = [];

	for (let r = 0; r < rows; r += 1) {
		for (let cIdx = 0; cIdx < cols; cIdx += 1) {
			const type = SHEET_TYPES[cIdx]!;
			const view = VIEWS[r]!;
			const colorway = COLORWAYS[(r * 2 + cIdx) % COLORWAYS.length]!;
			const svg = shoeArtSvg({ type, view, colorway });
			const png = await sharp(Buffer.from(svg)).resize(cell, cell).png().toBuffer();
			comps.push({ input: png, left: cIdx * (cell + 8), top: r * (cell + 8) });
		}
	}

	await sharp({
		create: {
			width: cols * (cell + 8),
			height: rows * (cell + 8),
			channels: 3,
			background: { r: 255, g: 255, b: 255 },
		},
	})
		.composite(comps)
		.png()
		.toFile(out);

	// Also dump a few full-size samples for detail inspection.
	for (const t of ["sneaker", "oxford"] as const) {
		const svg = shoeArtSvg({ type: t, view: "side", colorway: COLORWAYS[2]! });
		writeFileSync(`/tmp/shoe-art-${t}-side.svg`, svg);
	}
	console.log("sheet:", out, `${cols * (cell + 8)}x${rows * (cell + 8)}`);
	for (const slug of ["velvet-loafer", "urban-runner", "oxford-elite", "monsoon-trek", "comfy-slide", "campus-low", "street-canvas"]) {
		console.log(slug, "→", typeForSlug(slug));
	}
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
