/**
 * Parametric flat SVG shoe illustrations — the demo catalog's product art.
 *
 * Seven footwear types (sneaker, runner, oxford, loafer, sandal, boot,
 * kids sneaker) × four views (side, three-quarter, top, detail) rendered
 * from ONE parametric shape set per type, tinted by a curated colorway
 * (primary / secondary / sole / lace). Flat tonal fills + stitching lines
 * only — no drop shadows, no blur filters, no shadow-like gradients.
 *
 * Every drawing lives on a 1200×1200 canvas with the shoe centered on a
 * light neutral ground, so the catalog reads as one consistent shoot.
 */

/** One colorway — the tint set a shoe type is rendered in. */
export interface Colorway {
	slug: string;
	nameBn: string;
	nameEn: string;
	primary: string;
	secondary: string;
	sole: string;
	lace: string;
	/** Stitching/darkline tone, derived per colorway for definition. */
	line: string;
	/** Very-light tone for toe caps / highlights. */
	highlight: string;
}

const cw = (
	slug: string,
	nameBn: string,
	nameEn: string,
	primary: string,
	secondary: string,
	sole: string,
	lace: string,
	line: string,
	highlight: string,
): Colorway => ({ slug, nameBn, nameEn, primary, secondary, sole, lace, line, highlight });

/** 12 curated colorways — every color variant renders from these. */
export const COLORWAYS: Colorway[] = [
	cw("black", "কালো", "Black", "#26262b", "#3b3b42", "#1d1d21", "#4d4d56", "#101013", "#3f3f47"),
	cw("white", "সাদা", "White", "#f1efe9", "#e2dfd6", "#c9c6ba", "#faf9f5", "#b9b5a6", "#fbfaf6"),
	cw("navy", "নেভি", "Navy", "#28324d", "#3c4a6b", "#1f2840", "#5a6a8f", "#161d30", "#4a5878"),
	cw("brown", "ব্রাউন", "Brown", "#6e4a2e", "#855d3c", "#54371f", "#8f6a45", "#432b17", "#9c7a55"),
	cw("tan", "ট্যান", "Tan", "#b98a54", "#cca26c", "#966c3c", "#d9b685", "#7a5528", "#e2c294"),
	cw("grey", "গ্রে", "Grey", "#8e8e96", "#a3a3ab", "#6f6f78", "#b9b9c1", "#5a5a62", "#b6b6bd"),
	cw("red", "লাল", "Red", "#b3273c", "#c8455a", "#8f1e2f", "#d96578", "#711520", "#d06a7c"),
	cw("olive", "অলিভ", "Olive", "#6b7245", "#828a58", "#535a30", "#98a06e", "#3d421f", "#a0a87b"),
	cw("blue", "নীল", "Blue", "#2f5f9e", "#487ab4", "#24497a", "#6d97c9", "#1b355c", "#7ba3cc"),
	cw("cream", "ক্রিম", "Cream", "#efe6d4", "#e2d6bd", "#d3c5a5", "#f7f1e3", "#b3a685", "#faf6ea"),
	cw("maroon", "মেরুন", "Maroon", "#6e2436", "#87344a", "#561b29", "#a04f63", "#430f1c", "#a56077"),
	cw("mustard", "সরিষা", "Mustard", "#c69a3a", "#d4ad55", "#a17c2b", "#dcbc6c", "#7d5f1c", "#e2c67f"),
];

export const colorwayFor = (slug: string): Colorway =>
	COLORWAYS.find((c) => c.slug === slug.toLowerCase()) ?? COLORWAYS[0]!;

/** Ground tones rotate so the catalog doesn't read as one flat page. */
const GROUNDS = ["#f5f4f0", "#f4f2ee", "#f3f4f1", "#f6f3ef"];

export function hashString(input: string): number {
	let h = 0;
	for (let i = 0; i < input.length; i += 1) h = (h * 31 + input.charCodeAt(i)) | 0;
	return Math.abs(h);
}

export type ShoeType = "sneaker" | "runner" | "oxford" | "loafer" | "sandal" | "boot" | "kids";
export type ShoeView = "side" | "three-quarter" | "top" | "detail";

/** Product slug → illustration type (matches the seeded catalog). */
export function typeForSlug(slug: string): ShoeType {
	const s = slug.toLowerCase();
	if (/slide|sandal/.test(s)) return "sandal";
	if (/boot|trek|monsoon|trail/.test(s)) return "boot";
	if (/oxford|derby|wingtip/.test(s)) return "oxford";
	if (/loafer|moccasin|penny/.test(s)) return "loafer";
	if (/kid|junior|school|mini/.test(s)) return "kids";
	if (/runner|running|dash|sprint|flow/.test(s)) return "runner";
	return "sneaker";
}

/* ───────────────────────── shared drawing helpers ───────────────────────── */

/** Stitch line — dashed stroke, the flat-design way to show panels. */
const stitch = (d: string, color: string, w = 3.5, o = 0.9) =>
	`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-dasharray="14 10" stroke-linecap="round" opacity="${o}"/>`;

/** Lace band — a rounded flat strap across the lace gap. */
const laceBand = (x: number, y: number, w: number, h: number, rot: number, color: string, line: string) =>
	`<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${color}" stroke="${line}" stroke-width="2"/></g>`;

/** Mesh dots — flat tonal texture for runner uppers. */
const meshDots = (cx: number, cy: number, color: string): string => {
	let dots = "";
	for (let r = 0; r < 4; r += 1) {
		for (let c = 0; c < 7 - r; c += 1) {
			const x = cx - 90 + c * 30 + r * 14;
			const y = cy + r * 26;
			dots += `<circle cx="${x}" cy="${y}" r="4.5" fill="${color}" opacity="0.5"/>`;
		}
	}
	return dots;
};

/* ───────────────────────────── side views ───────────────────────────── */

function sideSneaker(c: Colorway, kids = false): string {
	const L = c.line;
	const chunk = kids ? 24 : 0;
	return `
	<!-- outsole + midsole -->
	<path d="M252 ${754 + chunk} L982 ${748 + chunk} Q996 ${748 + chunk} 994 ${776 + chunk} L988 ${806 + chunk} Q984 ${838 + chunk} 942 ${838 + chunk} L300 ${838 + chunk} Q256 ${838 + chunk} 252 ${800 + chunk} Z" fill="${c.sole}" stroke="${L}" stroke-width="3"/>
	<path d="M254 ${792 + chunk} L992 ${786 + chunk} Q990 ${798 + chunk} 988 ${806 + chunk} Q984 ${838 + chunk} 942 ${838 + chunk} L300 ${838 + chunk} Q256 ${838 + chunk} 254 ${800 + chunk} Z" fill="${L}" opacity="0.5"/>
	${stitch(`M262 ${782 + chunk} L988 ${778 + chunk}`, "#ffffff", 3, 0.5)}
	<!-- toe cap -->
	<path d="M254 748 Q250 668 316 636 Q362 616 418 606 L432 706 Q338 712 258 750 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3"/>
	<!-- upper body — long, low profile -->
	<path d="M418 606 Q470 588 540 578 Q620 568 700 580 Q790 596 856 628 Q924 660 960 696 Q982 718 980 738 L980 ${750 + chunk} L256 ${750 + chunk} Q250 668 316 636 Q362 616 418 606 Z" fill="${c.primary}" stroke="${L}" stroke-width="3"/>
	<!-- collar dip + heel -->
	<path d="M700 580 Q760 588 800 612 L920 660 Q950 676 958 700 L958 ${748 + chunk} L810 ${748 + chunk} Q760 700 730 652 Q712 620 700 580 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3" opacity="0.92"/>
	<path d="M880 650 Q934 678 954 706 L956 ${746 + chunk} L850 ${746 + chunk} Q856 692 880 650 Z" fill="${c.highlight}" opacity="0.3"/>
	<!-- eyestay strip along the instep -->
	<path d="M452 608 Q560 578 656 578 L668 700 L494 706 Q462 652 452 608 Z" fill="${c.highlight}" stroke="${L}" stroke-width="3" opacity="0.45"/>
	<path d="M470 612 Q570 584 654 584" fill="none" stroke="${L}" stroke-width="5" opacity="0.35"/>
	<!-- laces cross the gap steeply -->
	${laceBand(492, 606, 58, 84, 58, c.lace, L)}
	${laceBand(530, 600, 58, 84, 56, c.lace, L)}
	${laceBand(568, 596, 58, 84, 54, c.lace, L)}
	${laceBand(606, 594, 58, 84, 52, c.lace, L)}
	${laceBand(644, 596, 56, 82, 50, c.lace, L)}
	<!-- tongue peeking above the collar -->
	<path d="M614 582 Q630 548 668 546 Q706 548 714 580 L718 604 Q678 588 640 592 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3"/>
	<!-- heel tab -->
	<path d="M912 654 Q934 648 942 664 L950 698 Q928 686 908 680 Z" fill="${c.lace}" stroke="${L}" stroke-width="2.5"/>
	<!-- stitching -->
	${stitch("M446 614 Q560 584 648 586", c.primary, 3.5)}
	${stitch("M436 694 Q560 668 668 674", c.highlight, 3.5, 0.8)}
	${stitch("M720 592 Q800 618 850 644", c.primary, 3)}
	<!-- side stripe accent (kids gets a bold one) -->
	${kids
		? `<path d="M540 712 L700 572 L764 620 L620 744 Z" fill="${c.lace}" opacity="0.9" stroke="${L}" stroke-width="2.5"/>`
		: `<path d="M470 738 L944 718 L946 742 L472 756 Z" fill="${c.lace}" opacity="0.35"/>`}
	<!-- eyelets -->
	${[0, 1, 2, 3, 4].map((i) => `<circle cx="${478 + i * 40}" cy="${618 - i * 6}" r="6" fill="${L}"/>`).join("")}`;
}

function sideRunner(c: Colorway): string {
	const L = c.line;
	return `
	<path d="M248 744 L986 744 Q998 744 996 772 L988 804 Q982 834 940 834 L296 834 Q250 834 248 796 Z" fill="${c.sole}" stroke="${L}" stroke-width="3"/>
	<path d="M248 790 L994 784 Q992 796 988 804 Q982 834 940 834 L296 834 Q250 834 248 796 Z" fill="${L}" opacity="0.45"/>
	<!-- rocker toe spring -->
	<path d="M252 744 Q300 706 356 696 L986 738 L986 746 Z" fill="${c.sole}" opacity="0.4"/>
	<!-- long low upper -->
	<path d="M300 700 Q400 618 520 588 Q640 560 760 582 Q880 606 950 664 Q972 684 970 706 L970 742 L256 742 Q250 718 300 700 Z" fill="${c.primary}" stroke="${L}" stroke-width="3"/>
	<!-- mesh mid panel -->
	<path d="M450 606 Q580 566 700 580 L672 692 Q560 668 456 690 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3" opacity="0.85"/>
	${meshDots(520, 616, c.primary)}
	<!-- speed lacing on the instep -->
	<path d="M486 600 Q580 570 664 576 L652 612 Q576 596 498 622 Z" fill="${c.highlight}" opacity="0.45" stroke="${L}" stroke-width="2.5"/>
	${laceBand(508, 610, 52, 76, 55, c.lace, L)}
	${laceBand(548, 604, 52, 76, 53, c.lace, L)}
	${laceBand(588, 602, 52, 76, 51, c.lace, L)}
	${laceBand(628, 604, 50, 74, 49, c.lace, L)}
	<!-- heel counter -->
	<path d="M800 596 Q890 626 942 682 Q962 704 962 724 L962 742 L806 742 Q800 660 800 596 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3"/>
	<path d="M846 640 Q912 676 940 716 L944 740 L846 740 Q846 686 846 640 Z" fill="${c.highlight}" opacity="0.28"/>
	<!-- tongue -->
	<path d="M596 582 Q616 548 656 550 Q694 556 698 588 L700 606 Q660 592 622 596 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3"/>
	<!-- heel pull tab -->
	<path d="M918 616 Q940 612 946 630 L952 660 Q930 650 910 646 Z" fill="${c.lace}" stroke="${L}" stroke-width="2.5"/>
	${stitch("M320 706 Q480 636 620 612", c.primary, 3.5)}
	${stitch("M456 692 Q600 664 692 670", c.highlight, 3, 0.7)}
	${stitch("M812 614 Q890 650 934 700", c.primary, 3)}`;
}

function sideOxford(c: Colorway): string {
	const L = c.line;
	return `
	<path d="M260 760 L978 760 Q992 760 990 780 L986 798 Q982 822 944 822 L300 822 Q260 822 260 798 Z" fill="${c.sole}" stroke="${L}" stroke-width="3"/>
	<path d="M260 796 L986 792 Q984 810 944 822 L300 822 Q260 822 260 796 Z" fill="${L}" opacity="0.45"/>
	<!-- welt -->
	${stitch("M268 756 L972 752", c.lace, 3.5, 0.75)}
	<!-- sleek long upper -->
	<path d="M260 758 Q256 684 312 650 Q384 618 466 604 Q590 586 690 602 Q812 624 906 668 Q952 690 956 714 L956 758 L260 758 Z" fill="${c.primary}" stroke="${L}" stroke-width="3"/>
	<!-- toe cap -->
	<path d="M260 756 Q256 688 314 654 Q356 630 414 618 L430 702 Q336 702 262 744 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3"/>
	<path d="M256 732 Q330 690 426 680 L430 702 Q336 702 262 744 Z" fill="${c.highlight}" opacity="0.22"/>
	<!-- vamp + blind lacing panel -->
	<path d="M436 616 Q552 598 650 610 L656 668 Q556 648 472 660 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3" opacity="0.9"/>
	${laceBand(496, 636, 100, 15, 0, c.lace, L)}
	${laceBand(500, 658, 104, 15, 0, c.lace, L)}
	<!-- quarter + heel -->
	<path d="M690 606 Q816 634 902 678 Q944 698 948 720 L948 756 L648 756 Q650 672 690 606 Z" fill="${c.primary}" stroke="${L}" stroke-width="3"/>
	<path d="M736 646 Q846 680 922 718 L930 750 L756 750 Q748 694 736 646 Z" fill="${c.highlight}" opacity="0.2"/>
	<!-- brogue stitching -->
	${stitch("M270 702 Q380 676 434 668", c.lace, 3.5)}
	${stitch("M676 618 Q818 648 914 700", c.lace, 3.5)}
	<path d="M418 612 q10 -10 22 0 q12 10 24 0 q12 -10 24 0" fill="none" stroke="${c.lace}" stroke-width="3.5" opacity="0.8"/>
	<!-- heel breast accent -->
	<path d="M910 700 Q948 718 952 736 L952 754 L894 754 Z" fill="${L}" opacity="0.22"/>`;
}

function sideLoafer(c: Colorway): string {
	const L = c.line;
	return `
	<path d="M266 762 L946 762 Q960 762 958 784 L954 800 Q950 822 914 822 L302 822 Q264 822 264 798 Z" fill="${c.sole}" stroke="${L}" stroke-width="3"/>
	${stitch("M274 758 L944 754", c.lace, 3.5, 0.8)}
	<!-- moccasin body -->
	<path d="M266 760 Q262 676 322 644 Q398 610 470 600 Q600 580 700 604 Q820 634 904 672 Q950 692 952 718 L952 760 L266 760 Z" fill="${c.primary}" stroke="${L}" stroke-width="3"/>
	<!-- moccasin toe seam -->
	<path d="M330 700 Q420 636 520 622 Q600 614 660 630" fill="none" stroke="${c.secondary}" stroke-width="8" stroke-linecap="round"/>
	${stitch("M336 694 Q424 632 520 618", c.lace, 3)}
	<!-- penny strap -->
	<path d="M560 608 Q640 590 700 612 L694 656 Q636 636 568 650 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3"/>
	<path d="M636 614 Q668 606 688 620 L686 640 Q664 630 640 634 Z" fill="${c.primary}" stroke="${L}" stroke-width="2.5"/>
	<!-- heel seam + tassel-less vamp -->
	${stitch("M700 640 Q800 668 880 702", c.lace, 3.5)}
	<path d="M320 742 Q420 700 560 696 L660 700 L560 712 Q420 716 322 752 Z" fill="${c.highlight}" opacity="0.3"/>
	<path d="M880 690 Q934 712 948 736 L950 756 L860 756 Q862 716 880 690 Z" fill="${c.secondary}" opacity="0.9" stroke="${L}" stroke-width="3"/>`;
}

function sideSandal(c: Colorway): string {
	const L = c.line;
	return `
	<!-- layered footbed -->
	<path d="M262 742 L952 742 Q968 742 966 766 L962 788 Q958 812 918 812 L298 812 Q258 812 258 784 Z" fill="${c.sole}" stroke="${L}" stroke-width="3"/>
	<path d="M262 776 L964 772 Q962 784 958 788 Q954 812 918 812 L298 812 Q258 812 262 792 Z" fill="${L}" opacity="0.45"/>
	<path d="M258 742 L966 742 Q968 750 966 758 L260 758 Q256 750 258 742 Z" fill="${c.highlight}" opacity="0.5"/>
	<!-- toe strap (wide, angled) -->
	<path d="M340 742 Q360 640 440 616 Q520 596 560 640 Q596 682 600 742 L520 742 Q516 686 480 664 Q440 646 404 682 Q380 706 372 742 Z" fill="${c.primary}" stroke="${L}" stroke-width="3"/>
	<!-- ankle strap with buckle -->
	<path d="M600 742 Q616 660 680 640 Q760 622 810 656 L800 742 L740 742 Q744 694 712 678 Q672 662 652 742 Z" fill="${c.primary}" stroke="${L}" stroke-width="3"/>
	<rect x="768" y="668" width="44" height="56" rx="8" fill="none" stroke="${c.lace}" stroke-width="10"/>
	<path d="M790 668 L790 724" stroke="${c.lace}" stroke-width="10" stroke-linecap="round"/>
	<!-- strap stitching -->
	${stitch("M356 660 Q420 618 486 636", c.lace, 3)}
	${stitch("M626 672 Q676 646 744 654", c.lace, 3)}
	<!-- footbed perforations -->
	${[0, 1, 2, 3, 4].map((i) => `<circle cx="${640 + i * 56}" cy="726" r="5" fill="${L}" opacity="0.4"/>`).join("")}`;
}

function sideBoot(c: Colorway): string {
	const L = c.line;
	return `
	<!-- lug outsole -->
	<path d="M300 806 L966 806 Q976 806 974 818 L970 830 Q966 842 948 842 L318 842 Q300 842 300 826 Z" fill="${L}" opacity="0.85"/>
	${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${316 + i * 108}" y="${830}" width="76" height="12" rx="6" fill="${c.sole}" opacity="0.9"/>`).join("")}
	<path d="M300 748 L972 748 Q976 752 976 780 L974 806 L300 806 Q296 780 300 748 Z" fill="${c.sole}" stroke="${L}" stroke-width="3"/>
	<!-- shaft -->
	<path d="M340 748 Q336 560 356 470 Q362 434 402 430 L500 428 Q544 430 548 470 Q560 560 560 600 Q640 586 730 616 Q850 654 940 700 Q972 718 972 744 L972 748 L340 748 Z" fill="${c.primary}" stroke="${L}" stroke-width="3"/>
	<!-- padded collar -->
	<path d="M352 470 Q356 436 402 432 L500 430 Q542 432 546 468 Q500 454 450 456 Q396 458 352 470 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3"/>
	<!-- lower lace zone -->
	<path d="M372 700 Q470 668 560 690 L554 738 L374 738 Z" fill="${c.highlight}" opacity="0.4"/>
	${laceBand(420, 700, 110, 22, 0, c.lace, L)}
	${laceBand(432, 662, 116, 22, 0, c.lace, L)}
	${laceBand(448, 624, 122, 22, 0, c.lace, L)}
	${laceBand(468, 586, 128, 22, 0, c.lace, L)}
	<!-- shaft straps -->
	<path d="M560 640 L596 640 L596 690 L560 690 Z" fill="${c.lace}" stroke="${L}" stroke-width="2.5"/>
	<!-- toe + heel patches -->
	<path d="M790 640 Q880 678 946 716 Q966 728 968 744 L968 748 L760 748 Q756 690 790 640 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3"/>
	${stitch("M372 716 Q470 690 556 706", c.primary, 3.5)}
	${stitch("M566 596 Q700 606 800 654", c.lace, 3.5)}`;
}

/* ─────────────────────────── top / sole views ─────────────────────────── */

function topView(c: Colorway, type: ShoeType): string {
	const L = c.line;
	return `
	<!-- outline (top-down shoe) -->
	<path d="M600 300 Q${600 - 150} 318 ${600 - 170} 430 Q${600 - 180} 520 ${600 - 164} 620 Q${600 - 150} 740 ${600 - 120} 828 Q${600 - 96} 892 600 894 Q${600 + 96} 892 ${600 + 120} 828 Q${600 + 150} 740 ${600 + 164} 620 Q${600 + 180} 520 ${600 + 170} 430 Q${600 + 150} 318 600 300 Z" fill="${c.primary}" stroke="${L}" stroke-width="3"/>
	<!-- side walls -->
	<path d="M${600 - 170} 430 Q${600 - 178} 560 ${600 - 150} 700 L${600 - 118} 700 Q${600 - 148} 560 ${600 - 140} 432 Z" fill="${c.secondary}" opacity="0.9"/>
	<path d="M${600 + 170} 430 Q${600 + 178} 560 ${600 + 150} 700 L${600 + 118} 700 Q${600 + 148} 560 ${600 + 140} 432 Z" fill="${c.secondary}" opacity="0.9"/>
	<!-- toe box seam -->
	<path d="M${600 - 168} 470 Q600 424 ${600 + 168} 470" fill="none" stroke="${c.secondary}" stroke-width="7"/>
	${stitch(`M${600 - 158} 478 Q600 436 ${600 + 158} 478`, c.lace, 3)}
	<!-- tongue -->
	<path d="M560 300 Q600 268 640 300 L648 420 Q600 404 552 420 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3"/>
	<!-- lace panel -->
	<path d="M548 430 Q600 414 652 430 L656 640 Q600 660 544 640 Z" fill="${c.highlight}" opacity="0.55" stroke="${L}" stroke-width="3"/>
	${[0, 1, 2, 3, 4, 5].map((i) => laceBand(600, 462 + i * 36, 96, 20, 0, c.lace, L)).join("")}
	<!-- heel -->
	<path d="M544 800 Q600 776 656 800 L640 866 Q600 882 560 866 Z" fill="${c.secondary}" stroke="${L}" stroke-width="3"/>
	${stitch("M556 796 Q600 774 644 796", c.lace, 3)}`;
}

/* ─────────────────────────── detail crop view ─────────────────────────── */

function detailView(c: Colorway, type: ShoeType): string {
	// A macro crop centered on the instep/lace zone of the side view.
	const inner =
		type === "sandal"
			? sideSandal(c)
		: type === "oxford"
			? sideOxford(c)
		: type === "loafer"
			? sideLoafer(c)
		: type === "boot"
			? sideBoot(c)
		: type === "runner"
			? sideRunner(c)
		: sideSneaker(c, type === "kids");
	return `
	<clipPath id="zoom"><rect x="260" y="300" width="680" height="680"/></clipPath>
	<g clip-path="url(#zoom)">
		<g transform="translate(-462 -480) scale(1.8)">${inner}</g>
	</g>
	<rect x="260" y="300" width="680" height="680" fill="none" stroke="${c.line}" stroke-width="2" opacity="0.18"/>`;
}

/* ─────────────────────────── three-quarter view ─────────────────────────── */

function threeQuarterView(c: Colorway, type: ShoeType): string {
	// A true 3/4 needs dedicated art; the flat library's second view is the
	// mirrored side (toe-right) — the standard catalog hover-swap pairing.
	const inner =
		type === "sandal"
			? sideSandal(c)
		: type === "oxford"
			? sideOxford(c)
		: type === "loafer"
			? sideLoafer(c)
		: type === "boot"
			? sideBoot(c)
		: type === "runner"
			? sideRunner(c)
		: sideSneaker(c, type === "kids");
	return `<g transform="translate(1200 0) scale(-1 1)">${inner}</g>`;
}

/* ───────────────────────────── composition ───────────────────────────── */

const TYPE_LABEL: Record<ShoeType, string> = {
	sneaker: "sneaker",
	runner: "runner",
	oxford: "oxford",
	loafer: "loafer",
	sandal: "sandal",
	boot: "boot",
	kids: "kids",
};

/** The raw drawing for a type/view/colorway — no canvas. Compositions
 *  (hero tiles, banners) embed this group inside their own SVG. */
export function shoeDrawing(c: Colorway, type: ShoeType, view: ShoeView = "side"): string {
	return innerView(c, type, view);
}

function innerView(c: Colorway, type: ShoeType, view: ShoeView): string {
	switch (view) {
		case "top":
			return topView(c, type);
		case "three-quarter":
			return threeQuarterView(c, type);
		case "detail":
			return detailView(c, type);
		default:
			return type === "runner"
				? sideRunner(c)
			: type === "oxford"
				? sideOxford(c)
			: type === "loafer"
				? sideLoafer(c)
			: type === "sandal"
				? sideSandal(c)
			: type === "boot"
				? sideBoot(c)
			: sideSneaker(c, type === "kids");
	}
}

/**
 * A complete 1200×1200 product shot: neutral ground, tonal corner accent,
 * ground shadow line, and the parametric shoe in the requested view.
 * Flat only — no gradients, blurs, or drop shadows anywhere.
 */
export function shoeArtSvg(opts: {
	type: ShoeType;
	view?: ShoeView;
	colorway: Colorway;
	ground?: string;
	accent?: string;
}): string {
	const { type, colorway: c } = opts;
	const view = opts.view ?? "side";
	const h = hashString(`${type}/${c.slug}/${view}`);
	const ground = opts.ground ?? GROUNDS[h % GROUNDS.length]!;
	const accent = opts.accent ?? ["#c36500", "#b3273c", "#2f6f6a", "#28324d"][h % 4]!;
	const corner =
		h % 2 === 0
			? `<rect x="150" y="140" width="330" height="330" rx="28" fill="${accent}" opacity="0.09"/>`
			: `<circle cx="920" cy="330" r="168" fill="${accent}" opacity="0.10"/>`;
	// Detail view fills its own frame — no ground line under the crop.
	const groundLine = view === "detail" ? "" : `<rect x="230" y="864" width="740" height="5" rx="2.5" fill="${c.line}" opacity="0.1"/>`;
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200" role="img" aria-label="${TYPE_LABEL[type]} ${view} ${c.nameEn}">
	<rect width="1200" height="1200" fill="${ground}"/>
	${corner}
	${groundLine}
	${innerView(c, type, view)}
</svg>`;
}
