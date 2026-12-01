/**
 * Preview mode banner — rendered above the storefront when a valid
 * "preview as customer" token is in the URL. Not a cookie: the draft view
 * exists only while the signed 30-minute token is in the address bar, so
 * it can never leak into a customer's session.
 */
export function PreviewBanner() {
	return (
		<div
			role="status"
			className="border-b border-accent-600/40 bg-accent-100 px-4 py-2 text-center text-caption font-medium text-accent-800"
		>
			<span lang="bn">প্রিভিউ মোড — খসড়া কনটেন্ট দেখাচ্ছে (লিংক ৩০ মিনিটের জন্য বৈধ)</span>
			<span className="sr-only">
				Preview mode — showing draft content (link valid for 30 minutes)
			</span>
		</div>
	);
}
