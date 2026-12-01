import { desc, eq } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { getCloudflareContext } from "@/lib/env";
import { getDb } from "@/lib/db";
import { auditLogs, settings } from "@/lib/db/schema";
import { purgeAllCachesAction } from "@/lib/auth/content-actions";
import { ActionForm } from "@/components/admin/action-form";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import type { Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

type Check = { label: string; ok: boolean; detail?: string };

/**
 * Admin health page — deployed app version, D1/R2/KV connectivity, last
 * cache purge time, and the owner-only "Purge all caches" button.
 */
export default async function AdminHealthPage({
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

	const checks: Check[] = [];
	let version = "unknown";
	let lastPurge: string | null = null;

	// D1
	try {
		const db = await getDb();
		const row = await db.select({ key: settings.key }).from(settings).limit(1).all();
		checks.push({ label: "D1 (DB)", ok: row.length >= 0, detail: "SELECT ✓" });
		const kvSettings = await db.select().from(settings).all();
		version = kvSettings.find((s) => s.key === "app_version")?.value ?? "dev";
		const purge = kvSettings.find((s) => s.key === "last_cache_purge_at")?.value ?? null;
		lastPurge = purge;
	} catch (error) {
		checks.push({ label: "D1 (DB)", ok: false, detail: String(error).slice(0, 120) });
	}

	// Bindings: MEDIA (R2), NEXT_INC_CACHE_R2_BUCKET (R2), SESSIONS (KV)
	try {
		const { env } = await getCloudflareContext();
		const mediaList = await env.MEDIA.list({ limit: 1 });
		checks.push({ label: "R2 (MEDIA)", ok: true, detail: `${mediaList.objects.length >= 0 ? "list ✓" : ""}` });
		try {
			const inc = (env as unknown as Record<string, R2Bucket | undefined>).NEXT_INC_CACHE_R2_BUCKET;
			if (inc) {
				await inc.list({ limit: 1 });
				checks.push({ label: "R2 (NEXT_INC_CACHE_R2_BUCKET)", ok: true, detail: "list ✓" });
			} else {
				checks.push({ label: "R2 (NEXT_INC_CACHE_R2_BUCKET)", ok: false, detail: "binding missing (deploy open-next.config.ts stack)" });
			}
		} catch (error) {
			checks.push({ label: "R2 (NEXT_INC_CACHE_R2_BUCKET)", ok: false, detail: String(error).slice(0, 120) });
		}
		try {
			const hit = await env.SESSIONS.get("__health_probe");
			checks.push({ label: "KV (SESSIONS)", ok: true, detail: hit === null ? "get ✓ (empty)" : "get ✓" });
		} catch (error) {
			checks.push({ label: "KV (SESSIONS)", ok: false, detail: String(error).slice(0, 120) });
		}
	} catch (error) {
		checks.push({ label: "Bindings", ok: false, detail: String(error).slice(0, 120) });
	}

	// Recent purge audit entries
	let lastPurgeAudit: string | null = null;
	try {
		const db = await getDb();
		const rows = await db
			.select({ createdAt: auditLogs.createdAt, action: auditLogs.action })
			.from(auditLogs)
			.where(eq(auditLogs.action, "cache.purged_all"))
			.orderBy(desc(auditLogs.createdAt))
			.limit(1)
			.all();
		if (rows[0]) {
			lastPurgeAudit = `${new Date(rows[0].createdAt).toISOString()} (${rows[0].action})`;
		}
	} catch {
		/* non-fatal */
	}

	return (
		<div className="grid gap-6">
			<header>
				<h2 className="text-xl font-bold tracking-tight">{bn ? "সিস্টেম হেলথ" : "System health"}</h2>
				<p className="mt-1 max-w-2xl text-body-sm text-muted-c">
					{bn
						? "ডিপ্লয় ভার্সন, ডেটাবেজ/স্টোরেজ/ক্যাশ কানেক্টিভিটি এবং শেষ ক্যাশ পার্জের সময়।"
						: "Deployed version, database/storage/cache connectivity and the last cache purge."}
				</p>
			</header>

			<section className="grid gap-3 sm:grid-cols-2">
				<div className="rounded-card border bg-surface-raised p-4">
					<p className="text-caption font-semibold uppercase text-muted-c">
						{bn ? "ডিপ্লয় ভার্সন" : "Deployed app version"}
					</p>
					<p className="mt-1 font-mono text-body">{version}</p>
				</div>
				<div className="rounded-card border bg-surface-raised p-4">
					<p className="text-caption font-semibold uppercase text-muted-c">
						{bn ? "শেষ ক্যাশ পার্জ" : "Last cache purge"}
					</p>
					<p className="mt-1 text-body-sm">
						{lastPurge ?? lastPurgeAudit ?? (bn ? "কখনো হয়নি" : "never")}
					</p>
				</div>
			</section>

			<section className="rounded-card border p-5">
				<h3 className="text-h4">{bn ? "কানেক্টিভিটি" : "Connectivity"}</h3>
				<ul className="mt-3 grid gap-2">
					{checks.map((check) => (
						<li key={check.label} className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
							<span className="text-body-sm font-medium">{check.label}</span>
							<span className={`text-caption font-semibold ${check.ok ? "text-accent-700" : "text-destructive"}`}>
								{check.ok ? "✓ OK" : "✕ FAIL"}
								{check.detail && <span className="ml-2 font-normal text-muted-c">{check.detail}</span>}
							</span>
						</li>
					))}
				</ul>
			</section>

			{canManage && (
				<section className="rounded-card border p-5">
					<h3 className="text-h4">{bn ? "ক্যাশ ম্যানেজমেন্ট" : "Cache management"}</h3>
					<p className="mt-1 text-caption text-muted-c">
						{bn
							? "সব KV মেমো কী মুছে সব ক্যাশ ট্যাগ রিভ্যালিডেট করে — সাধারণত দরকার হয় না (প্রতিটি সেভ স্বয়ংক্রিয়ভাবে পার্জ করে)।"
							: "Purges every KV memo key and revalidates all cache tags. Normally unnecessary — every save purges automatically."}
					</p>
					<div className="mt-4">
						<ActionForm action={purgeAllCachesAction} submitLabel={bn ? "সব ক্যাশ পার্জ করুন" : "Purge all caches"}>
							<span />
						</ActionForm>
					</div>
				</section>
			)}
		</div>
	);
}
