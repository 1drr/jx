import { Mail, MessageCircle, Phone } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { Link } from "@/i18n/routing";
import { pickLocale } from "./footer-copy";
import type { NavLink, StoreSettings } from "../data";
import { NewsletterForm } from "./newsletter-form";
import { PaymentIcons } from "./payment-icons";

/** Brand glyphs (lucide dropped brand icons) — flat single-path marks. */
function FacebookGlyph({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
			<path d="M13.5 21v-7h2.4l.4-2.9h-2.8V9.3c0-.8.3-1.4 1.5-1.4h1.4V5.3c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5v2.4H8.6V14H11v7h2.5Z" />
		</svg>
	);
}

function InstagramGlyph({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
			<rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
			<circle cx="12" cy="12" r="4" />
			<circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
		</svg>
	);
}

/**
 * Storefront footer: about, DB-driven link menu (Navigation module → footer
 * location), contact, social, payment badges and newsletter. All copy is
 * settings/nav_items driven — nothing hardcoded here.
 */
export function StoreFooter({
	settings,
	navLinks,
	logoKey,
	locale = "bn",
}: {
	settings: StoreSettings;
	navLinks: NavLink[];
	logoKey: string | null;
	locale?: "bn" | "en";
}) {
	const year = new Date().getFullYear();
	const about = pickLocale(locale, settings.footerAboutBn, settings.footerAboutEn);
	const shopName = pickLocale(locale, settings.shopNameBn, settings.shopNameEn);

	return (
		<footer className="border-t bg-surface-muted pb-[calc(env(safe-area-inset-bottom)+4.5rem)] lg:pb-0">
			<div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-10 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.4fr]">
				<section aria-label="about">
					<p className="flex items-center gap-2 text-lg font-semibold tracking-tight">
						{logoKey ? (
							<MediaImage
								src={`/api/media/${logoKey}`}
								alt={shopName}
								className="size-8 rounded-md border bg-surface-inset"
								placeholderGlyph={false}
							/>
						) : (
							<span className="flex size-8 items-center justify-center rounded-md border border-border bg-surface-inset text-sm font-bold text-accent-700">
								জু
							</span>
						)}
						<span lang="bn">{shopName}</span>
					</p>
					<p className="mt-3 max-w-xs text-body-sm text-muted-c">{about}</p>
				</section>

				{navLinks.length > 0 && (
					<nav aria-label="footer links">
						<p className="text-overline uppercase text-muted-c">
							{locale === "bn" ? "প্রয়োজনীয় লিংক" : "Links"}
						</p>
						<ul className="mt-3 space-y-2">
							{navLinks.map((item) => (
								<li key={item.id}>
									<Link
										href={item.href}
										className="focus-visible:focus-flat-inset rounded-sm text-body-sm text-text outline-offset-2 hover:text-accent-700"
									>
										{pickLocale(locale, item.labelBn, item.labelEn)}
									</Link>
								</li>
							))}
						</ul>
					</nav>
				)}

				<section aria-label="contact">
					<p className="text-overline uppercase text-muted-c">
						{locale === "bn" ? "যোগাযোগ" : "Contact"}
					</p>
					<ul className="mt-3 space-y-2 text-body-sm">
						<li>
							<a
								href={`tel:${settings.contactPhone.replace(/[\s-]/g, "")}`}
								className="focus-visible:focus-flat-inset flex items-center gap-2 rounded-sm text-text outline-offset-2 hover:text-accent-700"
							>
								<Phone className="size-4 text-muted-c" aria-hidden="true" />
								<span dir="ltr">{settings.contactPhone}</span>
							</a>
						</li>
						<li>
							<a
								href={`mailto:${settings.contactEmail}`}
								className="focus-visible:focus-flat-inset flex items-center gap-2 rounded-sm text-text outline-offset-2 hover:text-accent-700"
							>
								<Mail className="size-4 text-muted-c" aria-hidden="true" />
								{settings.contactEmail}
							</a>
						</li>
						<li>
							<a
								href={`https://wa.me/${settings.whatsappNumber.replace(/[^\d]/g, "")}`}
								target="_blank"
								rel="noopener noreferrer"
								className="focus-visible:focus-flat-inset flex items-center gap-2 rounded-sm text-text outline-offset-2 hover:text-accent-700"
							>
								<MessageCircle className="size-4 text-muted-c" aria-hidden="true" />
								WhatsApp
							</a>
						</li>
						<li className="flex items-center gap-2 pt-2">
							<a
								href={settings.facebookUrl}
								target="_blank"
								rel="noopener noreferrer"
								aria-label="Facebook"
								className="flex size-9 items-center justify-center rounded-md border border-border bg-surface-raised text-text outline-offset-2 transition-colors hover:border-accent-600 hover:text-accent-700"
							>
								<FacebookGlyph className="size-4" />
							</a>
							<a
								href={settings.instagramUrl}
								target="_blank"
								rel="noopener noreferrer"
								aria-label="Instagram"
								className="flex size-9 items-center justify-center rounded-md border border-border bg-surface-raised text-text outline-offset-2 transition-colors hover:border-accent-600 hover:text-accent-700"
							>
								<InstagramGlyph className="size-4" />
							</a>
						</li>
					</ul>
				</section>

				<section aria-label="newsletter">
					<p className="text-overline uppercase text-muted-c">
						{locale === "bn" ? "নিউজলেটার" : "Newsletter"}
					</p>
					<p className="mt-3 text-body-sm text-muted-c">
						{locale === "bn"
							? "নতুন কালেকশন ও অফারের খবর সবার আগে পান।"
							: "Be first to hear about new collections and offers."}
					</p>
					<div className="mt-4">
						<NewsletterForm />
					</div>
					<div className="mt-6">
						<p className="text-overline uppercase text-muted-c">
							{locale === "bn" ? "পেমেন্ট" : "Payments"}
						</p>
						<PaymentIcons className="mt-3" />
					</div>
				</section>
			</div>

			<div className="border-t">
				<div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-caption text-muted-c sm:flex-row">
					<p>
						© {year} <span lang="bn">{shopName}</span>
						{" · "}
						{locale === "bn" ? "সর্বস্বত্ব সংরক্ষিত" : "All rights reserved"}
					</p>
					<p>{locale === "bn" ? "বাংলাদেশে তৈরি" : "Made in Bangladesh"}</p>
				</div>
			</div>
		</footer>
	);
}
