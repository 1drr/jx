import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getDb } from "@/lib/db";
import {
	getSection,
	listSectionVersions,
} from "@/lib/db/repos/content";
import { SECTION_DEFS, type SectionFieldDef, type SectionType } from "@/features/home/sections/registry-types";
import {
	discardHomepageSectionDraftAction,
	publishHomepageSectionAction,
	restoreHomepageSectionVersionAction,
} from "@/lib/auth/content-actions";
import { ActionForm, PreviewLinkButton } from "@/components/admin/action-form";
import { ImageField } from "@/components/admin/image-field";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { saveHomepageSectionAction } from "@/lib/auth/content-actions";
import { Link, type Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

const inputClass =
	"min-h-11 w-full rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600";

function toLocalInput(value: Date | null): string {
	if (!value) return "";
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

function Field({ field, values, bn }: { field: SectionFieldDef; values: Record<string, unknown>; bn: boolean }) {
	if (field.single) {
		const value = values[field.name];
		if (field.type === "image") {
			return (
				<ImageField
					name={field.name}
					label={bn ? field.labelBn : field.labelEn}
					initialKey={typeof value === "string" ? value : null}
				/>
			);
		}
		if (field.type === "select") {
			return (
				<div className="grid gap-1">
					<label htmlFor={`f-${field.name}`} className="text-caption font-semibold text-muted-c">
						{bn ? field.labelBn : field.labelEn}
					</label>
					<select id={`f-${field.name}`} name={field.name} defaultValue={String(value ?? "")} className={inputClass}>
						{(field.options ?? []).map((o) => (
							<option key={o.value} value={o.value}>
								{bn ? o.labelBn : o.labelEn}
							</option>
						))}
					</select>
				</div>
			);
		}
		if (field.type === "json") {
			return (
				<div className="grid gap-1">
					<label htmlFor={`f-${field.name}`} className="text-caption font-semibold text-muted-c">
						{bn ? field.labelBn : field.labelEn}
					</label>
					<textarea
						id={`f-${field.name}`}
						name={field.name}
						rows={6}
						defaultValue={value === undefined ? "" : JSON.stringify(value, null, 2)}
						className={`${inputClass} font-mono`}
					/>
				</div>
			);
		}
		return (
			<div className="grid gap-1">
				<label htmlFor={`f-${field.name}`} className="text-caption font-semibold text-muted-c">
					{bn ? field.labelBn : field.labelEn}
				</label>
				<input
					id={`f-${field.name}`}
					name={field.name}
					type={field.type === "number" ? "number" : "text"}
					defaultValue={value === undefined || value === null ? "" : String(value)}
					className={inputClass}
				/>
			</div>
		);
	}
	// bn/en pair
	return (
		<div className="grid gap-3 sm:grid-cols-2">
			{(["Bn", "En"] as const).map((suffix) => {
				const name = `${field.name}${suffix}`;
				const value = values[name];
				const isLong = field.type === "textarea";
				return (
					<div key={suffix} className="grid gap-1">
						<label htmlFor={`f-${name}`} className="text-caption font-semibold text-muted-c">
							{(bn ? field.labelBn : field.labelEn) + (suffix === "Bn" ? " (বাংলা)" : " (EN)")}
						</label>
						{isLong ? (
							<textarea id={`f-${name}`} name={name} rows={3} defaultValue={typeof value === "string" ? value : ""} className={inputClass} />
						) : (
							<input id={`f-${name}`} name={name} type="text" defaultValue={typeof value === "string" ? value : ""} className={inputClass} />
						)}
					</div>
				);
			})}
		</div>
	);
}

/**
 * Section editor — config fields generated from the registry definition,
 * draft → publish workflow, schedule window, versions with one-click
 * rollback, and the signed "preview as customer" link.
 */
export default async function HomepageSectionEditor({
	params,
}: {
	params: Promise<{ locale: Locale; id: string }>;
}) {
	const { locale, id } = await params;
	const bn = locale === "bn";
	setRequestLocale(locale);

	const session = await getAdminSession();
	if (!session || !can(session, "content:read")) {
		return <p className="text-body text-destructive">{bn ? "অনুমতি নেই।" : "Forbidden."}</p>;
	}
	const canManage = can(session, "content:manage");
	const db = await getDb();
	const section = await getSection(db, id);
	if (!section) notFound();
	const type = section.type as SectionType;
	const def = SECTION_DEFS[type];
	if (!def) notFound();

	const publishedConfig = JSON.parse(section.configJson) as Record<string, unknown>;
	const draftConfig = section.draftConfigJson
		? (JSON.parse(section.draftConfigJson) as Record<string, unknown>)
		: null;
	const values = { ...def.defaults, ...publishedConfig, ...(draftConfig ?? {}) };
	const versions = await listSectionVersions(db, id);

	return (
		<div className="grid gap-6">
			<header className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h2 className="text-xl font-bold tracking-tight">
						{bn ? def.labelBn : def.labelEn}
					</h2>
					<p className="mt-1 text-body-sm text-muted-c">
						{bn ? def.descriptionBn : def.descriptionEn}
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Link
						href="/admin/homepage"
						className="focus-visible:focus-flat rounded-pill border px-4 py-2 text-sm font-medium outline-offset-2 hover:bg-muted"
					>
						← {bn ? "বিল্ডার" : "Builder"}
					</Link>
					<PreviewLinkButton locale={locale} />
				</div>
			</header>

			{section.status !== "published" && (
				<p className="rounded-card border border-accent-600/40 bg-accent-100 px-4 py-2.5 text-caption font-medium text-accent-800">
					{bn ? "এই সেকশন এখনো প্রকাশিত হয়নি — সম্পাদনা শেষে «প্রকাশ» চাপুন।" : "Not published yet — press Publish when done."}
				</p>
			)}
			{draftConfig && (
				<p className="rounded-card border px-4 py-2.5 text-caption text-muted-c">
					{bn
						? "নিচের ফর্মে অপ্রকাশিত খসড়া দেখানো হচ্ছে। প্রকাশ না করা পর্যন্ত স্টোরফ্রন্টে আগের ভার্সনই থাকবে।"
						: "Editing the unpublished draft below. The storefront keeps the published version until you press Publish."}
				</p>
			)}

			{canManage && (
				<section className="rounded-card border bg-surface-raised p-5">
					<ActionForm action={saveHomepageSectionAction} submitLabel={bn ? "খসড়া সংরক্ষণ" : "Save draft"}>
						<input type="hidden" name="id" value={section.id} />
						<input type="hidden" name="type" value={section.type} />
						<div className="grid gap-4">
							{def.fields.map((field) => (
								<Field key={field.name} field={field} values={values} bn={bn} />
							))}
							<div className="grid gap-3 sm:grid-cols-2">
								<div className="grid gap-1">
									<label htmlFor="scheduleStart" className="text-caption font-semibold text-muted-c">
										{bn ? "শিডিউল শুরু (ঐচ্ছিক)" : "Schedule start (optional)"}
									</label>
									<input
										id="scheduleStart"
										name="scheduleStart"
										type="datetime-local"
										defaultValue={toLocalInput(section.scheduleStart)}
										className={inputClass}
									/>
								</div>
								<div className="grid gap-1">
									<label htmlFor="scheduleEnd" className="text-caption font-semibold text-muted-c">
										{bn ? "শিডিউল শেষ (ঐচ্ছিক)" : "Schedule end (optional)"}
									</label>
									<input
										id="scheduleEnd"
										name="scheduleEnd"
										type="datetime-local"
										defaultValue={toLocalInput(section.scheduleEnd)}
										className={inputClass}
									/>
								</div>
							</div>
						</div>
					</ActionForm>
				</section>
			)}

			<section className="flex flex-wrap gap-2">
				<form action={publishHomepageSectionAction}>
					<input type="hidden" name="id" value={section.id} />
					<button
						type="submit"
						disabled={!canManage}
						className="focus-visible:focus-flat min-h-11 rounded-pill border border-transparent bg-primary px-5 text-sm font-medium text-primary-foreground outline-offset-2 hover:bg-accent-700 disabled:opacity-50"
					>
						{bn ? "প্রকাশ করুন (লাইভ)" : "Publish (goes live)"}
					</button>
				</form>
				{draftConfig && (
					<form action={discardHomepageSectionDraftAction}>
						<input type="hidden" name="id" value={section.id} />
						<button
							type="submit"
							disabled={!canManage}
							className="focus-visible:focus-flat min-h-11 rounded-pill border px-4 text-sm font-medium outline-offset-2 hover:bg-muted disabled:opacity-50"
						>
							{bn ? "খসড়া বাতিল" : "Discard draft"}
						</button>
					</form>
				)}
			</section>

			<section className="rounded-card border p-5">
				<h3 className="text-h4">{bn ? "ভার্সন হিস্ট্রি" : "Version history"}</h3>
				<p className="mt-1 text-caption text-muted-c">
					{bn ? "প্রতিটি প্রকাশের আগের স্ন্যাপশট — এক ক্লিকে রোলব্যাক।" : "Snapshot taken before each publish — one-click rollback."}
				</p>
				{versions.length === 0 ? (
					<p className="mt-3 text-body-sm text-muted-c">{bn ? "এখনো কোনো স্ন্যাপশট নেই।" : "No snapshots yet."}</p>
				) : (
					<ul className="mt-4 grid gap-2">
						{versions.map((v) => (
							<li key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2">
								<span className="text-body-sm">
									{new Date(v.createdAt).toLocaleString(bn ? "bn-BD" : "en-GB")}
								</span>
								<details className="text-caption text-muted-c">
									<summary className="cursor-pointer">{bn ? "স্ন্যাপশট দেখুন" : "view"}</summary>
									<pre className="mt-2 max-w-xl overflow-auto rounded-md border bg-surface-inset p-2 font-mono text-[0.7rem]">
										{v.snapshotJson}
									</pre>
								</details>
								<form action={restoreHomepageSectionVersionAction}>
									<input type="hidden" name="id" value={section.id} />
									<input type="hidden" name="versionId" value={v.id} />
									<button
										type="submit"
										disabled={!canManage}
										className="focus-visible:focus-flat rounded-pill border px-3 py-1.5 text-caption font-medium outline-offset-2 hover:bg-muted disabled:opacity-50"
									>
										{bn ? "এই ভার্সনে ফিরুন" : "Restore"}
									</button>
								</form>
							</li>
						))}
					</ul>
				)}
			</section>
		</div>
	);
}
