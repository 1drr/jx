"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Wishlist — localStorage-backed saved products with a lightweight
 * cross-component sync (custom event + storage event). Each entry carries
 * a display snapshot so the wishlist page renders without an API round
 * trip; prices can drift until the visitor opens the product again.
 */
export interface WishItem {
  slug: string;
  nameBn: string;
  nameEn: string;
  brandName: string | null;
  basePrice: number;
  compareAtPrice: number | null;
  imageKey: string | null;
  addedAt: number;
}

const KEY = "jg:wishlist:v1";
export const WISHLIST_EVENT = "jg:wishlist-changed";

function read(): WishItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as WishItem[]) : [];
  } catch {
    return [];
  }
}

function write(items: WishItem[]) {
  window.localStorage.setItem(KEY, JSON.stringify(items.slice(0, 100)));
  window.dispatchEvent(new Event(WISHLIST_EVENT));
}

export function useWishlist() {
  const [items, setItems] = useState<WishItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setItems(read());
    sync();
    setReady(true);
    window.addEventListener(WISHLIST_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WISHLIST_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const has = useCallback(
    (slug: string) => items.some((i) => i.slug === slug),
    [items],
  );

  const toggle = useCallback((item: Omit<WishItem, "addedAt">) => {
    const current = read();
    const exists = current.some((i) => i.slug === item.slug);
    write(
      exists
        ? current.filter((i) => i.slug !== item.slug)
        : [{ ...item, addedAt: Date.now() }, ...current],
    );
    return !exists;
  }, []);

  const remove = useCallback((slug: string) => {
    write(read().filter((i) => i.slug !== slug));
  }, []);

  return { items, ready, has, toggle, remove, count: items.length };
}
