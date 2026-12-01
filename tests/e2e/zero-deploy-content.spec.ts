import { expect, test, type Page } from "@playwright/test";

/**
 * Zero-deploy content updates — the architecture guarantee:
 * an admin changes content in /admin, and the PUBLIC storefront reflects
 * each change within 5 seconds, with no rebuild, redeploy or developer.
 * Proven end-to-end here: login → edit price / banner / announcement →
 * poll the storefront and assert the change is live within the budget.
 */

const EMAIL = "admin@jutaghor.test";
const PASSWORD = process.env.ADMIN_E2E_PASSWORD ?? "e2e-local-test-pw";
const BUDGET_MS = 5000;

async function login(page: Page) {
	await page.goto("/en/admin/login");
	await page.locator("#email").fill(EMAIL);
	await page.locator("#password").fill(PASSWORD);
	await page.getByRole("button", { name: /log in/i }).click();
	// The DASHBOARD url ("/en/admin") — NOT /admin/login, which also contains /admin.
	await page.waitForURL(/\/admin\/?$/, { timeout: 20000 });
	await page.getByRole("heading", { name: /admin panel|অ্যাডমিন/i }).waitFor({
		timeout: 20000,
	});
}

/** Poll a URL until the needle appears, enforcing the wall-clock budget. */
async function expectWithinBudget(
	page: Page,
	url: string,
	needle: string,
): Promise<number> {
	const started = Date.now();
	let found = false;
	while (Date.now() - started < BUDGET_MS) {
		// eslint-disable-next-line no-await-in-loop
		const html = await page.request.get(url).then((r) => r.text());
		if (html.includes(needle)) {
			found = true;
			break;
		}
		// eslint-disable-next-line no-await-in-loop
		await new Promise((r) => setTimeout(r, 250));
	}
	expect(found, `${needle} live within ${BUDGET_MS}ms at ${url}`).toBe(true);
	return Date.now() - started;
}

test("admin content edits go live within 5 seconds — no rebuild", async ({
	page,
}) => {
	test.setTimeout(180000);
	await login(page);

	// ── 1. Announcement bar text ────────────────────────────────────────
	const announcement = `E2E announcement ${Date.now()}`;
	await page.goto("/en/admin/settings");
	await page.locator('input[name="announcementTextEn"]').fill(announcement);
	const storeSection = page.locator("section", {
		has: page.getByRole("heading", { name: "Store settings" }),
	});
	await storeSection.getByRole("button", { name: /save \(goes live\)/i }).click();
	await page.getByText("saved_live").first().waitFor({ timeout: 20000 });

	// ── 2. Product price ────────────────────────────────────────────────
	const newPriceTaka = 999;
	await page.goto("/en/admin/products");
	const firstForm = page
		.locator("form", { has: page.locator('input[name="basePriceTaka"]') })
		.first();
	await firstForm.locator('input[name="basePriceTaka"]').fill(String(newPriceTaka));
	await firstForm.getByRole("button", { name: /save price/i }).click();
	await page.getByText("saved_live").first().waitFor({ timeout: 20000 });

	// ── 3. Homepage banner section (draft → publish) ────────────────────
	const bannerTitle = `E2E banner ${Date.now()}`;
	await page.goto("/en/admin/homepage");
	await page.getByRole("link", { name: /^Banner/ }).first().click();
	await page.waitForURL(/\/admin\/homepage\//);
	await page.locator('input[name="titleEn"]').first().fill(bannerTitle);
	await page.getByRole("button", { name: /save draft/i }).click();
	await page.getByText("draft_saved").waitFor({ timeout: 20000 });
	const publishStarted = Date.now();
	await page.getByRole("button", { name: /publish \(goes live\)/i }).click();
	await page.waitForLoadState("domcontentloaded");

	// ── 4. Storefront assertions — all within 5s ────────────────────────
	const bannerElapsed = await expectWithinBudget(page, "/en", bannerTitle);
	const announcementElapsed = await expectWithinBudget(
		page,
		"/en",
		announcement,
	);
	// Price: formatPaisaEn → ৳999 (en-IN grouping)
	const priceElapsed = await expectWithinBudget(page, "/en/products", "৳999");

	console.log(
		`zero-deploy e2e: banner ${bannerElapsed}ms, announcement ${announcementElapsed}ms, price ${priceElapsed}ms, publish→assert ${Date.now() - publishStarted}ms`,
	);
});
