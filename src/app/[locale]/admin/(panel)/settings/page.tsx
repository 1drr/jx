import { getTranslations, setRequestLocale } from "next-intl/server";
import { getDb } from "@/lib/db";
import { getSettings } from "@/lib/db/repos/settings";
import { getStoreSettings } from "@/features/store/data";
import { getTheme } from "@/features/store/data";
import { FONT_ALLOWLIST, RADIUS_ALLOWLIST } from "@/lib/theme/theme";
import { saveStoreSettingsAction, saveThemeSettingsAction } from "@/lib/auth/content-actions";
import { ActionForm } from "@/components/admin/action-form";
import { ImageField } from "@/components/admin/image-field";
import { getAdminSession } from "@/lib/auth/session";
import { demoCounts } from "@/lib/db/repos/demo";
import { DemoPurgeForm } from "@/components/admin/demo-purge-form";
import { can } from "@/lib/auth/permissions";
import type { Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

const inputClass =
	"min-h-11 w-full rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600";

/**
 * Store settings + brand theme. Every field here is a settings-table row;
 * saves purge the KV memo so announcement bar, contact, SEO defaults and
 * theme tokens go live within seconds — no rebuild.
 */
export default async function AdminSettingsPage({
	params,
}: {
	params: Promise<{ locale: Locale }>;
}) {
	const { locale } = await params;
	const bn = locale === "bn";
	setRequestLocale(locale);

	const session = await getAdminSession();
	if (!session || !can(session, "settings:read")) {
		return <p className="text-body text-destructive">{bn ? "অনুমতি নেই।" : "Forbidden."}</p>;
	}
	const canManage = can(session, "settings:manage");
	const db = await getDb();
	const [settings, theme, raw, counts] = await Promise.all([
		getStoreSettings(),
		getTheme(),
		getSettings(db),
		demoCounts(db),
	]);
	const t = await getTranslations("admin");

	return (
		<div className="grid gap-8">
			<header>
				<h2 className="text-xl font-bold tracking-tight">
					{bn ? "সেটিংস ও থিম" : "Settings & Theme"}
				</h2>
				<p className="mt-1 max-w-2xl text-body-sm text-muted-c">
					{bn
						? "সব মান ডেটাবেজে (settings টেবিল) — সংরক্ষণের সাথে সাথেই লাইভ হয়।"
						: "All values live in the settings table — saves go live within seconds."}
				</p>
			</header>

			<section className="rounded-card border p-5">
				<h3 className="text-h4">{bn ? "স্টোর সেটিংস" : "Store settings"}</h3>
				{canManage && (
					<ActionForm action={saveStoreSettingsAction} submitLabel={bn ? "সংরক্ষণ (লাইভ)" : "Save (goes live)"} className="mt-4 grid gap-4">
						<div className="grid gap-3 sm:grid-cols-2">
							<div className="grid gap-1">
								<label htmlFor="s-name-bn" className="text-caption font-semibold text-muted-c">শপের নাম (বাংলা)</label>
								<input id="s-name-bn" name="shopNameBn" defaultValue={settings.shopNameBn} className={inputClass} />
							</div>
							<div className="grid gap-1">
								<label htmlFor="s-name-en" className="text-caption font-semibold text-muted-c">Shop name (EN)</label>
								<input id="s-name-en" name="shopNameEn" defaultValue={settings.shopNameEn} className={inputClass} />
							</div>
						</div>
						<fieldset className="rounded-md border p-3">
							<legend className="px-1 text-caption font-semibold">{bn ? "ঘোষণা বার" : "Announcement bar"}</legend>
							<label className="mt-1 flex items-center gap-2 text-body-sm">
								<input type="checkbox" name="announcementEnabled" defaultChecked={settings.announcementEnabled} />
								{bn ? "চালু" : "Enabled"}
							</label>
							<div className="mt-2 grid gap-3 sm:grid-cols-2">
								<div className="grid gap-1">
									<label htmlFor="s-ann-bn" className="text-caption text-muted-c">লেখা (বাংলা — খালি হলে ফ্রি-ডেলিভারি বার্তা)</label>
									<input id="s-ann-bn" name="announcementTextBn" defaultValue={settings.announcementTextBn} className={inputClass} />
								</div>
								<div className="grid gap-1">
									<label htmlFor="s-ann-en" className="text-caption text-muted-c">Text (EN)</label>
									<input id="s-ann-en" name="announcementTextEn" defaultValue={settings.announcementTextEn} className={inputClass} />
								</div>
							</div>
						</fieldset>
						<div className="grid gap-3 sm:grid-cols-3">
							<div className="grid gap-1">
								<label htmlFor="s-phone" className="text-caption font-semibold text-muted-c">ফোন</label>
								<input id="s-phone" name="contactPhone" defaultValue={settings.contactPhone} className={inputClass} />
							</div>
							<div className="grid gap-1">
								<label htmlFor="s-email" className="text-caption font-semibold text-muted-c">ইমেইল</label>
								<input id="s-email" name="contactEmail" defaultValue={settings.contactEmail} className={inputClass} />
							</div>
							<div className="grid gap-1">
								<label htmlFor="s-wa" className="text-caption font-semibold text-muted-c">WhatsApp</label>
								<input id="s-wa" name="whatsappNumber" defaultValue={settings.whatsappNumber} className={inputClass} />
							</div>
							<div className="grid gap-1">
								<label htmlFor="s-fb" className="text-caption font-semibold text-muted-c">Facebook URL</label>
								<input id="s-fb" name="facebookUrl" defaultValue={settings.facebookUrl} className={inputClass} />
							</div>
							<div className="grid gap-1">
								<label htmlFor="s-ig" className="text-caption font-semibold text-muted-c">Instagram URL</label>
								<input id="s-ig" name="instagramUrl" defaultValue={settings.instagramUrl} className={inputClass} />
							</div>
							<div className="grid gap-1">
								<label htmlFor="s-threshold" className="text-caption font-semibold text-muted-c">
									{bn ? "ফ্রি ডেলিভারি থ্রেশহোল্ড (৳)" : "Free delivery threshold (৳)"}
								</label>
								<input
									id="s-threshold"
									name="freeShippingThresholdTaka"
									type="number"
									min={0}
									defaultValue={settings.freeShippingThresholdPaisa ? settings.freeShippingThresholdPaisa / 100 : ""}
									className={inputClass}
								/>
							</div>
						</div>
						<div className="grid gap-1">
							<label htmlFor="s-pay" className="text-caption font-semibold text-muted-c">
								{bn ? "পেমেন্ট নির্দেশনা (চেকআউটে দেখায়)" : "Payment instructions (shown at checkout)"}
							</label>
							<textarea id="s-pay" name="paymentInstructions" rows={3} defaultValue={settings.paymentInstructions} className={inputClass} />
						</div>
						<div className="grid gap-3 sm:grid-cols-2">
							<div className="grid gap-1">
								<label htmlFor="s-about-bn" className="text-caption font-semibold text-muted-c">ফুটার সম্পর্কে (বাংলা)</label>
								<textarea id="s-about-bn" name="footerAboutBn" rows={3} defaultValue={settings.footerAboutBn} className={inputClass} />
							</div>
							<div className="grid gap-1">
								<label htmlFor="s-about-en" className="text-caption font-semibold text-muted-c">Footer about (EN)</label>
								<textarea id="s-about-en" name="footerAboutEn" rows={3} defaultValue={settings.footerAboutEn} className={inputClass} />
							</div>
						</div>
						<details className="rounded-md border px-3 py-2">
							<summary className="cursor-pointer text-caption font-semibold text-muted-c">SEO ডিফল্ট</summary>
							<div className="mt-3 grid gap-3 sm:grid-cols-2">
								<div className="grid gap-1">
									<label htmlFor="s-seo-t-bn" className="text-caption">SEO টাইটেল (বাংলা)</label>
									<input id="s-seo-t-bn" name="seoTitleBn" defaultValue={settings.seoTitleBn} className={inputClass} />
								</div>
								<div className="grid gap-1">
									<label htmlFor="s-seo-t-en" className="text-caption">SEO title (EN)</label>
									<input id="s-seo-t-en" name="seoTitleEn" defaultValue={settings.seoTitleEn} className={inputClass} />
								</div>
								<div className="grid gap-1">
									<label htmlFor="s-seo-d-bn" className="text-caption">SEO বর্ণনা (বাংলা)</label>
									<textarea id="s-seo-d-bn" name="seoDescriptionBn" rows={2} defaultValue={settings.seoDescriptionBn} className={inputClass} />
								</div>
								<div className="grid gap-1">
									<label htmlFor="s-seo-d-en" className="text-caption">SEO description (EN)</label>
									<textarea id="s-seo-d-en" name="seoDescriptionEn" rows={2} defaultValue={settings.seoDescriptionEn} className={inputClass} />
								</div>
							</div>
						</details>
					</ActionForm>
				)}
			</section>

			<section className="rounded-card border p-5">
				<h3 className="text-h4">{bn ? "ব্র্যান্ড থিম" : "Brand theme"}</h3>
				<p className="mt-1 text-caption text-muted-c">
					{bn
						? "অ্যাকসেন্ট রঙ WCAG AA (৪.৫:১) কনট্রাস্ট ভ্যালিডেশন পাস করতে হবে; CSS ভেরিয়েবল হিসেবে রিকোয়েস্ট-টাইমে ইনজেক্ট হয় — নো-শ্যাডো ডিজাইন অপরিবর্তিত।"
						: "Accent must pass WCAG AA (4.5:1) contrast validation; tokens inject as CSS variables at request time — flat no-shadow design untouched."}
				</p>
				{canManage && (
					<ActionForm action={saveThemeSettingsAction} submitLabel={bn ? "সংরক্ষণ (লাইভ)" : "Save (goes live)"} className="mt-4 grid gap-4">
						<div className="grid gap-3 sm:grid-cols-3">
							<div className="grid gap-1">
								<label htmlFor="t-accent" className="text-caption font-semibold text-muted-c">
									{bn ? "অ্যাকসেন্ট রঙ" : "Accent color"}
								</label>
								<div className="flex items-center gap-2">
									<input id="t-accent" name="accentHex" type="color" defaultValue={theme.accentHex} className="h-11 w-14 rounded-md border bg-surface-raised p-1" />
									<code className="text-caption text-muted-c">{theme.accentHex}</code>
								</div>
							</div>
							<div className="grid gap-1">
								<label htmlFor="t-radius" className="text-caption font-semibold text-muted-c">{bn ? "রেডিয়াস" : "Radius"}</label>
								<select id="t-radius" name="radius" defaultValue={theme.radius} className={inputClass}>
									{RADIUS_ALLOWLIST.map((r) => (
										<option key={r.id} value={r.id}>{bn ? r.labelBn : r.labelEn}</option>
									))}
								</select>
							</div>
							<div className="grid gap-1">
								<label htmlFor="t-font" className="text-caption font-semibold text-muted-c">{bn ? "ফন্ট" : "Font"}</label>
								<select id="t-font" name="font" defaultValue={theme.font} className={inputClass}>
									{FONT_ALLOWLIST.map((f) => (
										<option key={f.id} value={f.id}>{bn ? f.labelBn : f.labelEn}</option>
									))}
								</select>
							</div>
						</div>
						<div className="grid gap-1">
							<label htmlFor="t-default-theme" className="text-caption font-semibold text-muted-c">
								{bn ? "ডিফল্ট থিম (নতুন ভিজিটর)" : "Default theme (new visitors)"}
							</label>
							<select id="t-default-theme" name="defaultTheme" defaultValue={theme.defaultTheme} className={inputClass}>
								<option value="light">{bn ? "লাইট (ডিফল্ট)" : "Light (default)"}</option>
								<option value="dark">{bn ? "ডার্ক" : "Dark"}</option>
							</select>
							<p className="text-caption text-muted-c">
								{bn
									? "OS-এর ডার্ক পছন্দ উপেক্ষা করা হয়; যে ভিজিটর নিজে টগল করেছে, তার পছন্দ এই ডিফল্টকে ওভাররাইড করবে (কুকিতে সংরক্ষিত)।"
									: "The OS dark preference is ignored; a visitor's own toggle choice (stored in a cookie) always overrides this default."}
							</p>
						</div>
						<div className="grid gap-4 sm:grid-cols-2">
							<ImageField name="logoMediaKey" label={bn ? "লোগো (R2 কী)" : "Logo (R2 key)"} initialKey={theme.logoMediaKey} />
							<ImageField name="faviconMediaKey" label={bn ? "ফেভিকন (R2 কী)" : "Favicon (R2 key)"} initialKey={theme.faviconMediaKey} />
						</div>
					</ActionForm>
				)}
			</section>

			<p className="text-caption text-muted-c">
				{bn ? "শেষ ক্যাশ পার্জ: " : "Last cache purge: "}
				{typeof raw["last_cache_purge_at"] === "string" ? raw["last_cache_purge_at"] : "—"}
			</p>

			{canManage && session.role === "owner" && (
				<section className="rounded-card border border-destructive/40 p-5">
					<h3 className="text-h4">{t("demoTitle")}</h3>
					<p className="mt-1 max-w-2xl text-body-sm text-muted-c">{t("demoBody")}</p>
					<DemoPurgeForm counts={t("demoCounts", { products: counts.products, images: counts.images, reviews: counts.reviews, sections: counts.sections })} />
				</section>
			)}
		</div>
	);
}
