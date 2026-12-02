"use client";

import { useActionState } from "react";
import type { ReactNode } from "react";
import {
	createPreviewLinkAction,
	type ActionState,
} from "@/lib/auth/content-actions";

const EMPTY: ActionState = {};

/**
 * Shared admin form wrapper: useActionState feedback (error / success) +
 * pending state on the submit button. Server actions come from
 * src/lib/auth/content-actions.ts ("use server" module — safe to reference
 * from a client component).
 */
export function ActionForm({
	action,
	children,
	submitLabel,
	className,
	resetOnSuccess,
}: {
	action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
	children: ReactNode;
	submitLabel: string;
	className?: string;
	resetOnSuccess?: boolean;
}) {
	const [state, formAction, pending] = useActionState(action, EMPTY);
	return (
		<form action={formAction} className={className} key={resetOnSuccess && state.ok ? "ok" : "form"}>
			{children}
			<div className="mt-4 flex items-center gap-3">
				<button
					type="submit"
					disabled={pending}
					className="focus-visible:focus-flat min-h-11 rounded-pill border border-transparent bg-primary px-5 text-sm font-medium text-primary-foreground outline-offset-2 transition-colors hover:bg-accent-700 disabled:opacity-60"
				>
					{pending ? "…" : submitLabel}
				</button>
				{state.error && (
					<p className="text-caption font-medium text-destructive" role="alert">
						{state.error}
					</p>
				)}
				{state.ok && !state.error && (
					<p className="text-caption font-medium text-accent-700" role="status">
						{state.message ?? "✓"}
					</p>
				)}
			</div>
		</form>
	);
}

/**
 * "Preview as customer" — mints a 30-min signed link and renders it. The
 * message doubles as the URL (server action returns `/{locale}?preview=…`).
 */
export function PreviewLinkButton({
	locale,
	path,
}: {
	locale: string;
	/** Storefront path for the preview target, e.g. "p/about" (optional). */
	path?: string;
}) {
	const [state, formAction, pending] = useActionState(
		createPreviewLinkAction,
		EMPTY,
	);
	return (
		<form action={formAction} className="inline-flex items-center gap-3">
			<input type="hidden" name="locale" value={locale} />
			<input type="hidden" name="path" value={path ? `/${path}` : ""} />
			<button
				type="submit"
				disabled={pending}
				className="focus-visible:focus-flat min-h-11 rounded-pill border px-4 text-sm font-medium outline-offset-2 hover:bg-muted disabled:opacity-60"
			>
				{pending ? "…" : "Preview as customer"}
			</button>
			{state.ok && state.message && (
				<a
					href={state.message}
					target="_blank"
					rel="noopener noreferrer"
					className="focus-visible:focus-flat rounded-pill border px-3 py-2 text-caption font-medium text-accent-700 outline-offset-2 underline"
				>
					Open preview ↗
				</a>
			)}
			{state.error && <p className="text-caption text-destructive">{state.error}</p>}
		</form>
	);
}
