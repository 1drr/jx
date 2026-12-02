"use client";

import { useState } from "react";
import {
	deleteHomepageSectionAction,
	publishHomepageSectionAction,
	reorderHomepageSectionsAction,
	toggleHomepageSectionAction,
} from "@/lib/auth/content-actions";
import { PreviewLinkButton } from "./action-form";

export interface BoardSection {
	id: string;
	type: string;
	labelBn: string;
	labelEn: string;
	sort: number;
	isVisible: boolean;
	status: "draft" | "published";
	hasDraft: boolean;
	scheduled: boolean;
}

/**
 * Homepage Builder board — drag-and-drop (HTML5) reorder with ▲▼ fallback,
 * per-row publish / hide / delete, and the shared preview link. Order is
 * submitted as a JSON id list to reorderHomepageSectionsAction.
 */
export function SectionBoard({
	sections,
	locale,
	canManage,
}: {
	sections: BoardSection[];
	locale: string;
	canManage: boolean;
}) {
	const [order, setOrder] = useState<string[]>(sections.map((s) => s.id));
	const [dragId, setDragId] = useState<string | null>(null);
	const byId = new Map(sections.map((s) => [s.id, s]));
	const ordered = order.map((id) => byId.get(id)).filter((s) => s !== undefined);
	const dirty =
		order.length === sections.length &&
		order.some((id, i) => sections[i]?.id !== id);

	function move(id: string, dir: -1 | 1) {
		setOrder((prev) => {
			const next = [...prev];
			const i = next.indexOf(id);
			const target = i + dir;
			if (i === -1 || target < 0 || target >= next.length) return prev;
			next.splice(i, 1);
			next.splice(target, 0, id);
			return next;
		});
	}

	return (
		<div className="grid gap-4">
			<PreviewLinkButton locale={locale} />
			<form action={reorderHomepageSectionsAction} className="grid gap-3">
				<input type="hidden" name="order" value={JSON.stringify(order)} />
				<ul className="grid gap-2">
					{ordered.map((s, i) => (
						<li
							key={s.id}
							draggable={canManage}
							onDragStart={() => setDragId(s.id)}
							onDragOver={(e) => e.preventDefault()}
							onDrop={(e) => {
								e.preventDefault();
								if (!dragId || dragId === s.id) return;
								setOrder((prev) => {
									const next = prev.filter((id) => id !== dragId);
									const target = next.indexOf(s.id);
									next.splice(target, 0, dragId);
									return next;
								});
								setDragId(null);
							}}
							className="flex flex-wrap items-center gap-2 rounded-card border bg-surface-raised px-3 py-2.5"
						>
							<span className="cursor-grab select-none text-muted-c" aria-hidden="true">
								⠿
							</span>
							<span className="text-caption tabular-nums text-muted-c">{i + 1}</span>
							<a
								href={`/admin/homepage/${s.id}`}
								className="focus-visible:focus-flat rounded-sm font-semibold text-text outline-offset-2 hover:text-accent-700"
							>
								{locale === "bn" ? s.labelBn : s.labelEn}
							</a>
							<span className="rounded-pill border px-2 py-0.5 text-caption">
								{s.status === "published" ? "প্রকাশিত" : "খসড়া"}
							</span>
							{s.hasDraft && (
								<span className="rounded-pill border border-accent-600/50 bg-accent-100 px-2 py-0.5 text-caption font-medium text-accent-800">
									অপ্রকাশিত পরিবর্তন
								</span>
							)}
							{s.scheduled && (
								<span className="rounded-pill border px-2 py-0.5 text-caption text-muted-c">
									⏰
								</span>
							)}
							{!s.isVisible && (
								<span className="rounded-pill border px-2 py-0.5 text-caption text-muted-c">
									লুকানো
								</span>
							)}
							<span className="flex-1" />
							{canManage && (
								<>
									<button
										type="button"
										onClick={() => move(s.id, -1)}
										aria-label="উপরে"
										className="focus-visible:focus-flat rounded-sm px-2 text-muted-c outline-offset-2 hover:text-text"
									>
										▲
									</button>
									<button
										type="button"
										onClick={() => move(s.id, 1)}
										aria-label="নিচে"
										className="focus-visible:focus-flat rounded-sm px-2 text-muted-c outline-offset-2 hover:text-text"
									>
										▼
									</button>
									<form action={toggleHomepageSectionAction}>
										<input type="hidden" name="id" value={s.id} />
										<input type="hidden" name="visible" value={s.isVisible ? "0" : "1"} />
										<button
											type="submit"
											className="focus-visible:focus-flat rounded-pill border px-3 py-1.5 text-caption font-medium outline-offset-2 hover:bg-muted"
										>
											{s.isVisible ? "লুকাও" : "দেখাও"}
										</button>
									</form>
									<form action={publishHomepageSectionAction}>
										<input type="hidden" name="id" value={s.id} />
										<button
											type="submit"
											className="focus-visible:focus-flat rounded-pill border border-transparent bg-primary px-3 py-1.5 text-caption font-medium text-primary-foreground outline-offset-2 hover:bg-accent-700"
										>
											প্রকাশ
										</button>
									</form>
									<form
										action={deleteHomepageSectionAction}
										onSubmit={(e) => {
											if (!confirm("এই সেকশন মুছবেন?")) e.preventDefault();
										}}
									>
										<input type="hidden" name="id" value={s.id} />
										<button
											type="submit"
											className="focus-visible:focus-flat rounded-pill border border-danger-600/40 px-3 py-1.5 text-caption font-medium text-danger-700 outline-offset-2 hover:bg-danger-50"
										>
											মুছুন
										</button>
									</form>
								</>
							)}
						</li>
					))}
				</ul>
				{canManage && dirty && (
					<div className="flex items-center gap-3">
						<button
							type="submit"
							className="focus-visible:focus-flat min-h-11 rounded-pill border border-transparent bg-primary px-5 text-sm font-medium text-primary-foreground outline-offset-2 hover:bg-accent-700"
						>
							ক্রম সংরক্ষণ
						</button>
						<span className="text-caption text-muted-c">
							ড্র্যাগ করে বা ▲▼ দিয়ে ক্রম বদলান, তারপর সংরক্ষণ করুন — সাথে সাথে লাইভ হবে।
						</span>
					</div>
				)}
			</form>
		</div>
	);
}
