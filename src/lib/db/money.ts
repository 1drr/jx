/**
 * Money is stored as integer PAISA everywhere (1 taka = 100 paisa).
 * These are the ONLY sanctioned conversion/display helpers — never floats
 * in the DB, never arithmetic on display strings.
 */

/** 420000 → "৳৪,২০০" (Bangla digits, no decimals — prices are whole taka). */
export function formatPaisaBn(paisa: number): string {
  return `৳${Math.round(paisa / 100).toLocaleString("bn-BD")}`;
}

/** 420000 → "৳4,200" (Latin digits). */
export function formatPaisaEn(paisa: number): string {
  return `৳${Math.round(paisa / 100).toLocaleString("en-IN")}`;
}

/** Integer taka → paisa. Use for input forms. */
export function takaToPaisa(taka: number): number {
  return Math.round(taka * 100);
}

/** Paisa → integer taka (prices are whole taka; rounds half up). */
export function paisaToTaka(paisa: number): number {
  return Math.round(paisa / 100);
}

/**
 * Percent-off coupon discount in paisa, capped by maxDiscount.
 * Applied to the order subtotal. Returns an integer paisa amount.
 */
export function percentDiscountPaisa(
  subtotalPaisa: number,
  percent: number,
  maxDiscountPaisa?: number | null,
): number {
  const raw = Math.floor((subtotalPaisa * percent) / 100);
  if (maxDiscountPaisa != null) return Math.min(raw, maxDiscountPaisa);
  return raw;
}

/**
 * Human-friendly, unique order number: JG-<YYMMDD>-<base36(4 chars)>.
 * Uniqueness is enforced by orders_number_unique; the caller retries.
 */
export function generateOrderNumber(date = new Date()): string {
  const y = String(date.getUTCFullYear()).slice(2);
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const rand = Math.floor(Math.random() * 36 ** 4)
    .toString(36)
    .toUpperCase()
    .padStart(4, "0");
  return `JG-${y}${m}${d}-${rand}`;
}
