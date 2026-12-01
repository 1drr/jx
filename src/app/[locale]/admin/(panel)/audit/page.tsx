import { desc, eq } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { getDb } from "@/lib/db";
import { adminUsers, auditLogs } from "@/lib/db/schema";
import { getAdminSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import type { Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

/** Audit log viewer — one entry per content change, newest 100. */
export default async function AdminAuditPage({
	params,
}: {
	params: Promise<{ locale: Locale }>;
}) {
	const { locale } = await params;
	const bn = locale === "bn";
	setRequestLocale(locale);

	const session = await getAdminSession();
	if (!session || !can(session, "audit:read")) {
		return <p className="text-body text-destructive">{bn ? "অনুমতি নেই।" : "Forbidden."}</p>;
	}
	const db = await getDb();
	const rows = await db
		.select({
			id: auditLogs.id,
			action: auditLogs.action,
			entity: auditLogs.entity,
			entityId: auditLogs.entityId,
			diffJson: auditLogs.diffJson,
			createdAt: auditLogs.createdAt,
			actor: adminUsers.email,
		})
		.from(auditLogs)
		.leftJoin(adminUsers, eq(adminUsers.id, auditLogs.actorId))
		.orderBy(desc(auditLogs.createdAt))
		.limit(100)
		.all();

	return (
		<div className="grid gap-6">
			<header>
				<h2 className="text-xl font-bold tracking-tight">{bn ? "অডিট লগ" : "Audit log"}</h2>
				<p className="mt-1 max-w-2xl text-body-sm text-muted-c">
					{bn ? "প্রতিটি কনটেন্ট পরিবর্তনের এন্ট্রি — কে, কখন, কী বদলেছে।" : "One entry per change — who, when, what."}
				</p>
			</header>
			<ul className="grid gap-2">
				{rows.map((row) => (
					<li key={row.id} className="rounded-card border bg-surface-raised px-3 py-2.5">
						<div className="flex flex-wrap items-center gap-2 text-body-sm">
							<code className="rounded-sm bg-surface-inset px-1.5 py-0.5 text-caption">{row.action}</code>
							<span className="text-muted-c">
								{row.entity}
								{row.entityId ? ` · ${row.entityId.slice(0, 12)}…` : ""}
							</span>
							<span className="text-caption text-muted-c">{row.actor ?? "—"}</span>
							<span className="flex-1" />
							<time className="text-caption text-muted-c">
								{new Date(row.createdAt).toLocaleString(bn ? "bn-BD" : "en-GB")}
							</time>
						</div>
						{row.diffJson && (
							<pre className="mt-2 max-w-full overflow-auto rounded-md border bg-surface-inset p-2 font-mono text-[0.7rem] text-muted-c">
								{row.diffJson}
							</pre>
						)}
					</li>
				))}
			</ul>
		</div>
	);
}
