"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { removeDemoDataAction } from "@/lib/auth/demo-actions";
import type { ActionState } from "@/lib/auth/content-actions";

const EMPTY: ActionState = {};

/**
 * Owner-only demo purge: typed confirmation (DELETE) + a native confirm()
 * dialog before the server action runs. Not a reusable ActionForm because
 * the confirmation gate must block the submit itself.
 */
export function DemoPurgeForm({ counts }: { counts: string }) {
	const t = useTranslations("admin");
	const [state, action, pending] = useActionState(removeDemoDataAction, EMPTY);

	return (
		<form action={action} className="mt-4 grid gap-3">
			<p className="text-body-sm text-muted-c">{counts}</p>
			<div className="grid gap-1">
				<label htmlFor="demo-confirm" className="text-caption font-semibold text-muted-c">
					{t("demoPurgeConfirm")}
				</label>
				<input
					id="demo-confirm"
					name="confirm"
					autoComplete="off"
					className="min-h-11 w-full rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-destructive"
				/>
			</div>
			{state.error && (
				<p className="text-body-sm text-destructive">{state.error === "confirm_required" ? t("demoConfirmRequired") : state.error}</p>
			)}
			{state.ok && <p className="text-body-sm text-success-700">{t("demoPurged")}</p>}
			<button
				type="submit"
				disabled={pending}
				onClick={(e) => {
					if (!window.confirm(t("demoPurgeConfirm"))) e.preventDefault();
				}}
				className="focus-visible:focus-flat inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-destructive bg-destructive px-5 text-body-sm font-semibold text-white outline-offset-2 transition-colors duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
			>
				{pending ? "…" : t("demoPurge")}
			</button>
		</form>
	);
}
