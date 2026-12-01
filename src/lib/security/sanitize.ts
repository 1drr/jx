/**
 * Minimal allowlist HTML sanitizer for admin-authored rich text (static
 * pages, rich-text homepage sections). Admin content is trusted-ish but
 * stored in D1 and rendered with dangerouslySetInnerHTML — this strips
 * everything that could execute or inject: scripts/styles/iframes/event
 * handlers/javascript: URLs. Keep the allowlist tight; blocks like <img>
 * intentionally excluded (images belong to section/page media keys).
 */

const ALLOWED_TAGS = new Set([
	"p", "br", "hr", "strong", "em", "b", "i", "u", "s",
	"h2", "h3", "h4", "ul", "ol", "li", "a", "blockquote", "span", "code", "pre",
]);

const VOID_TAGS = new Set(["br", "hr"]);

function safeHref(url: string): string | null {
	const t = url.trim().toLowerCase();
	if (t.startsWith("javascript:") || t.startsWith("data:") || t.startsWith("vbscript:")) {
		return null;
	}
	return url.trim();
}

/** Strip disallowed tags/attributes from an HTML fragment. */
export function sanitizeHtml(input: string): string {
	if (!input) return "";
	// Drop whole dangerous blocks including their content.
	let out = input
		.replace(/<script[\s\S]*?<\/script\s*>/gi, "")
		.replace(/<style[\s\S]*?<\/style\s*>/gi, "")
		.replace(/<iframe[\s\S]*?<\/iframe\s*>/gi, "")
		.replace(/<(script|style|iframe)[^>]*\/?>/gi, "")
		.replace(/<!--[\s\S]*?-->/g, "");

	// Tokenize tags; escape-drop disallowed ones, sanitize attributes.
	out = out.replace(/<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^<>]*?)?)\/?>/g, (match, rawTag: string, rawAttrs: string) => {
		const tag = rawTag.toLowerCase();
		if (!ALLOWED_TAGS.has(tag)) return ""; // drop tag, keep surrounding text
		if (match.startsWith("</")) return VOID_TAGS.has(tag) ? "" : `</${tag}>`;
		if (VOID_TAGS.has(tag)) return `<${tag}>`;
		// Attributes: only href (sanitized) on <a>, plus dir for bidi text.
		const attrs: string[] = [];
		if (tag === "a") {
			const href = /\shref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(rawAttrs);
			const value = href ? (href[2] ?? href[3] ?? href[4] ?? "") : "";
			const safe = safeHref(value);
			if (safe) {
				attrs.push(`href="${safe.replace(/"/g, "&quot;")}"`);
				// External links open safely; internal links stay in-app.
				if (/^https?:\/\//i.test(safe)) attrs.push('target="_blank" rel="noopener noreferrer"');
			}
		}
		const dir = /\sdir\s*=\s*("([^"]*)"|'([^']*)')/i.exec(rawAttrs);
		const dirValue = (dir?.[2] ?? dir?.[3] ?? "").toLowerCase();
		if (dirValue === "rtl" || dirValue === "ltr") attrs.push(`dir="${dirValue}"`);
		return `<${tag}${attrs.length > 0 ? ` ${attrs.join(" ")}` : ""}>`;
	});

	// Bare control characters / stray angle brackets that could confuse parsers.
	return out.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim();
}
