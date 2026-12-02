import { expect, test, type Page } from "@playwright/test";

/**
 * Default theme = LIGHT, everywhere (storefront + /admin):
 *  - the OS dark preference is IGNORED (no prefers-color-scheme in CSS,
 *    no enableSystem): a fresh visitor on a dark-mode OS sees light;
 *  - the server resolves the theme (cookie → owner default) and renders
 *    the class/data-theme on <html>, so there is no flash of wrong theme;
 *  - the visitor's explicit toggle choice persists in a cookie across
 *    reloads and beats the owner default.
 * Run with colorScheme:"dark" to emulate the incognito-with-dark-OS check.
 */

const EMAIL = "admin@jutaghor.test";
const PASSWORD = process.env.ADMIN_E2E_PASSWORD ?? "e2e-local-test-pw";

/**
 * Perceptual lightness (CIE L*, ~0–100) of the body background, parsed
 * from whatever color format the browser serializes computed styles into
 * (Chrome has used rgb(), oklch() and lab() across versions). Light
 * tokens land in the 90s, dark tokens below 30.
 */
async function bodyLightness(page: Page): Promise<number> {
	const bg = await page.evaluate(
		() => getComputedStyle(document.body).backgroundColor,
	);
	const lab = bg.match(/lab\(([\d.]+)/);
	if (lab) return Number(lab[1]);
	const rgb = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
	if (rgb) {
		return (
			(0.2126 * Number(rgb[1]) +
				0.7152 * Number(rgb[2]) +
				0.0722 * Number(rgb[3])) /
			2.55
		);
	}
	return -1;
}

const expectLight = (l: number) => expect(l, "light background").toBeGreaterThan(90);
const expectDark = (l: number) => expect(l, "dark background").toBeLessThan(30);

async function login(page: Page) {
	await page.goto("/en/admin/login");
	await page.locator("#email").fill(EMAIL);
	await page.locator("#password").fill(PASSWORD);
	await page.getByRole("button", { name: /log in/i }).click();
	await page.waitForURL(/\/admin\/?$/, { timeout: 20000 });
	await page.getByRole("heading", { name: /admin panel|অ্যাডমিন/i }).waitFor({
		timeout: 20000,
	});
}

/**
 * Click the storefront theme toggle. On mobile (<sm) the header icon is
 * hidden and the toggle lives inside the category drawer — open it first.
 */
async function clickStorefrontToggle(page: Page, target: "dark" | "light") {
	const name =
		target === "dark" ? /dark mode|ডার্ক মোড/i : /light mode|লাইট মোড/i;
	let toggle = page.getByRole("button", { name }).first();
	if (!(await toggle.isVisible().catch(() => false))) {
		await page.getByRole("button", { name: /open menu|মেনু খুলুন/i }).click();
		toggle = page.getByRole("button", { name }).first();
	}
	await toggle.click();
}

test.describe("default theme light (dark-OS incognito)", () => {
	test.use({ colorScheme: "dark" });

	test("storefront first paint is light with no theme cookie", async ({ page }) => {
		await page.goto("/");
		await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
		await expect(page.locator("html")).not.toHaveClass(/dark/);
		expectLight(await bodyLightness(page));
		const themeCookie = (await page.context().cookies()).find(
			(c) => c.name === "theme",
		);
		expect(themeCookie, "no explicit choice yet").toBeUndefined();
	});

	test("/admin/login first paint is light", async ({ page }) => {
		await page.goto("/en/admin/login");
		await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
		expectLight(await bodyLightness(page));
	});

	test("header toggle → dark persists across reload via cookie", async ({
		page,
	}) => {
		await page.goto("/en");
		// Light → toggle offers "Dark mode" (icon on ≥sm, drawer row on mobile).
		await clickStorefrontToggle(page, "dark");
		await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
		expectDark(await bodyLightness(page));
		const themeCookie = (await page.context().cookies()).find(
			(c) => c.name === "theme",
		);
		expect(themeCookie?.value).toBe("dark");

		// Reload: the SERVER renders dark — no flash of light.
		await page.reload();
		await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
		await expect(page.locator("html")).toHaveClass(/dark/);
		expectDark(await bodyLightness(page));

		// Toggle back → light persists too.
		await clickStorefrontToggle(page, "light");
		await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
		await page.reload();
		await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
		expectLight(await bodyLightness(page));
	});

	test("admin panel: light first paint, toggle persists, cookie overrides default", async ({
		page,
	}) => {
		await login(page);
		await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
		expectLight(await bodyLightness(page));

		await page
			.getByRole("button", { name: /dark mode|ডার্ক মোড/i })
			.first()
			.click();
		await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
		await page.reload();
		await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
		expectDark(await bodyLightness(page));
	});
});
