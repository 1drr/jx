import { describe, expect, it } from "vitest";
import {
  formatPaisaBn,
  formatPaisaEn,
  generateOrderNumber,
  paisaToTaka,
  percentDiscountPaisa,
  takaToPaisa,
} from "@/lib/db/money";
import { buildFtsQuery } from "@/lib/db/repos/search";

describe("money (integer paisa)", () => {
  it("converts taka ↔ paisa without float drift", () => {
    expect(takaToPaisa(4200)).toBe(420000);
    expect(paisaToTaka(420000)).toBe(4200);
    expect(takaToPaisa(0.1 + 0.2)).toBe(30); // rounding, not float math
  });

  it("formats Bangla and Latin digit display", () => {
    expect(formatPaisaBn(420000)).toContain("৪,২০০");
    expect(formatPaisaBn(420000)).toMatch(/^৳/);
    expect(formatPaisaEn(420000)).toBe("৳4,200");
  });

  it("computes percent discounts with caps", () => {
    expect(percentDiscountPaisa(300000, 10)).toBe(30000);
    expect(percentDiscountPaisa(300000, 50, 50000)).toBe(50000); // capped
    expect(percentDiscountPaisa(1000, 10)).toBe(100);
  });

  it("generates unique, well-formed order numbers", () => {
    const a = generateOrderNumber();
    const b = generateOrderNumber();
    expect(a).toMatch(/^JG-\d{6}-[0-9A-Z]{4}$/);
    expect(a).not.toBe(b);
  });
});

describe("FTS query builder", () => {
  it("quotes tokens and ANDs them", () => {
    expect(buildFtsQuery("black sneaker")).toBe('"black" "sneaker"');
  });

  it("keeps Bangla letters and strips FTS operators", () => {
    expect(buildFtsQuery("ফরমাল জুতা")).toBe('"ফরমাল" "জুতা"');
    expect(buildFtsQuery('a OR b NOT "c" *')).toBe('"a" "b" "c"');
  });

  it("returns null for empty/operator-only input", () => {
    expect(buildFtsQuery("   ")).toBeNull();
    expect(buildFtsQuery("***")).toBeNull();
  });

  it("caps token count to bound query complexity", () => {
    const q = buildFtsQuery("a b c d e f g h i j k");
    expect((q?.match(/"/g) ?? []).length).toBe(16); // 8 tokens × 2 quotes
  });
});
