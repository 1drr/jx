import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Formats taka amounts with Bangla digits: ৳১,২৩৪ */
export function formatTakaBn(amount: number): string {
  return `৳${amount.toLocaleString("bn-BD")}`;
}

/** Formats taka amounts with Latin digits: ৳1,234 */
export function formatTakaEn(amount: number): string {
  return `৳${amount.toLocaleString("en-IN")}`;
}

/** Percent off, rounded to integer: 17 → "−17%" */
export function formatDiscountPct(original: number, sale: number): number {
  if (original <= 0 || sale >= original) return 0;
  return Math.round(((original - sale) / original) * 100);
}
