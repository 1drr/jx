"use client";

import { useRef, useState } from "react";

/**
 * R2 media-key field: type/paste a key or upload a file (POST
 * /api/admin/upload → { ok, key }). The key is what gets stored in D1;
 * the storefront serves it through /api/media/<key>.
 */
export function ImageField({
	name,
	label,
	initialKey,
}: {
	name: string;
	label: string;
	initialKey?: string | null;
}) {
	const [key, setKey] = useState(initialKey ?? "");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const fileRef = useRef<HTMLInputElement>(null);

	async function upload(file: File) {
		setBusy(true);
		setError(null);
		try {
			const body = new FormData();
			body.set("file", file);
			const res = await fetch("/api/admin/upload", { method: "POST", body });
			const data = (await res.json()) as { ok?: boolean; key?: string; error?: string };
			if (data.ok && data.key) setKey(data.key);
			else setError(data.error ?? "upload_failed");
		} catch {
			setError("upload_failed");
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="grid gap-2">
			<label className="text-caption font-semibold text-muted-c" htmlFor={`${name}-key`}>
				{label}
			</label>
			<div className="flex flex-wrap items-center gap-2">
				<input
					id={`${name}-key`}
					name={name}
					value={key}
					onChange={(e) => setKey(e.target.value)}
					placeholder="content/hero-1200.webp"
					className="min-h-11 flex-1 rounded-md border bg-surface-raised px-3 text-body-sm outline-offset-2 focus:outline-2 focus:outline-accent-600"
				/>
				<input
					ref={fileRef}
					type="file"
					accept="image/webp,image/png,image/jpeg,image/svg+xml"
					className="sr-only"
					aria-label={`${label} — file`}
					onChange={(e) => {
						const file = e.target.files?.[0];
						if (file) void upload(file);
					}}
				/>
				<button
					type="button"
					onClick={() => fileRef.current?.click()}
					disabled={busy}
					className="focus-visible:focus-flat min-h-11 rounded-pill border px-4 text-sm font-medium outline-offset-2 hover:bg-muted disabled:opacity-60"
				>
					{busy ? "…" : "Upload"}
				</button>
			</div>
			{key && (
				<p className="text-caption text-muted-c">
					{key} ·{" "}
					<a href={`/api/media/${key}`} target="_blank" rel="noopener noreferrer" className="underline">
						view ↗
					</a>
				</p>
			)}
			{error && <p className="text-caption text-destructive">{error}</p>}
		</div>
	);
}
