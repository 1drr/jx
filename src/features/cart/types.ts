/**
 * Cart line shape shared by the cart provider, drawer and quick-add sheet.
 * Client-preview persistence (localStorage) until the server cart milestone
 * moves lines into D1 (`carts`/`cart_items` via session cookie). Prices are
 * integer paisa — the DB money unit.
 */
export interface CartLine {
  variantId: string;
  productSlug: string;
  nameBn: string;
  nameEn: string;
  colorName: string;
  colorHex: string;
  size: string;
  /** Unit price in paisa (variant override or product base price). */
  unitPrice: number;
  imageKey: string | null;
  quantity: number;
}

export interface QuickAddTarget {
  slug: string;
  nameBn: string;
  nameEn: string;
  compareAtPrice: number | null;
}
