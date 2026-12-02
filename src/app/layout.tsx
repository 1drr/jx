import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Inter, Noto_Serif_Bengali } from "next/font/google";
import { getCurrentThemePref, THEME_COLOR } from "@/lib/theme/server";
import { getTheme } from "@/features/store/data";
import "./globals.css";

const inter = Inter({
	subsets: ["latin"],
	variable: "--font-inter",
	display: "swap",
});

// Hind Siliguri: proper Bangla glyphs across weights
const hindSiliguri = Hind_Siliguri({
	subsets: ["bengali", "latin"],
	weight: ["300", "400", "500", "600", "700"],
	variable: "--font-hind-siliguri",
	display: "swap",
});

// Noto Serif Bengali: serif option for the admin theme font allow-list
const notoSerifBengali = Noto_Serif_Bengali({
	subsets: ["bengali", "latin"],
	weight: ["400", "500", "600", "700"],
	variable: "--font-noto-serif-bengali",
	display: "swap",
});

/**
 * Favicon: admin-uploaded R2 icon when set, bundled light tile otherwise.
 * (generateMetadata instead of a static export so the favicon stays
 * zero-deploy editable from Admin → Settings & Theme.)
 */
export async function generateMetadata(): Promise<Metadata> {
	const theme = await getTheme();
	return {
		metadataBase: new URL("https://jxshoes.intactic.tech"),
		title: {
			default: "Juta Ghor — জুতা ঘর",
			template: "%s — Juta Ghor",
		},
		description:
			"Premium footwear with color and size variants, live stock, and Cash on Delivery / bKash / Nagad payments.",
		manifest: "/manifest.webmanifest",
		icons: theme.faviconMediaKey
			? { icon: `/api/media/${theme.faviconMediaKey}` }
			: undefined,
	};
}

/**
 * Theme resolution happens HERE, on the server, so the very first HTML
 * payload already carries the right class — no flash of wrong theme.
 *
 * Precedence: visitor's explicit choice (theme cookie, written by the
 * toggles) → owner-configured default (Admin → Settings & Theme, default
 * light) → bundled default (light). The OS dark preference is ignored
 * (enableSystem=false): a fresh visitor on a dark-mode OS still sees light.
 */
export default async function RootLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	const themePref = await getCurrentThemePref();
	return (
		<html
			lang="bn"
			className={themePref === "dark" ? "dark" : undefined}
			data-theme={themePref}
			style={{ colorScheme: themePref }}
			suppressHydrationWarning
		>
			<body
				className={`${inter.variable} ${hindSiliguri.variable} ${notoSerifBengali.variable} font-sans`}
			>
				{children}
			</body>
		</html>
	);
}

/** Browser-chrome color follows the resolved theme, not the OS setting. */
export async function generateViewport(): Promise<Viewport> {
	const themePref = await getCurrentThemePref();
	return {
		width: "device-width",
		initialScale: 1,
		themeColor: THEME_COLOR[themePref],
	};
}
