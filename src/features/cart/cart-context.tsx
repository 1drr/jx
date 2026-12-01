"use client";

/**
 * Cart context — client preview of the shopping cart.
 *
 * Lines persist in localStorage ("jg.cart.v1") so the shell has a working
 * cart with live count + drawer today; the cart milestone moves persistence
 * to D1 carts/cart_items keyed by session cookie (or signed-in customer id)
 * via server actions. Add/remove/qty logic and the drawer UX stay identical.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartLine, QuickAddTarget } from "./types";

const STORAGE_KEY = "jg.cart.v1";
const MAX_QTY_PER_LINE = 10;

interface CartContextValue {
  lines: CartLine[];
  /** Total item count (sum of quantities). */
  count: number;
  subtotalPaisa: number;
  drawerOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addLine: (line: Omit<CartLine, "quantity">, quantity?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  removeLine: (variantId: string) => void;
  clearCart: () => void;
  /** Product awaiting a size pick in the quick-add sheet (null = closed). */
  quickAdd: QuickAddTarget | null;
  openQuickAdd: (target: QuickAddTarget) => void;
  closeQuickAdd: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readStored(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (l): l is CartLine =>
        typeof l === "object" &&
        l !== null &&
        typeof (l as CartLine).variantId === "string" &&
        typeof (l as CartLine).unitPrice === "number",
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quickAdd, setQuickAdd] = useState<QuickAddTarget | null>(null);

  useEffect(() => {
    // SSR-safe hydration: server renders an empty cart; the persisted lines
    // are read once on mount (can't run during SSR — window undefined).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLines(readStored());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* private mode / quota — cart stays in memory */
    }
  }, [lines, hydrated]);

  const addLine = useCallback(
    (line: Omit<CartLine, "quantity">, quantity = 1) => {
      setLines((prev) => {
        const existing = prev.find((l) => l.variantId === line.variantId);
        if (existing) {
          return prev.map((l) =>
            l.variantId === line.variantId
              ? { ...l, quantity: Math.min(MAX_QTY_PER_LINE, l.quantity + quantity) }
              : l,
          );
        }
        return [...prev, { ...line, quantity: Math.min(MAX_QTY_PER_LINE, quantity) }];
      });
      setQuickAdd(null);
      setDrawerOpen(true);
    },
    [],
  );

  const setQuantity = useCallback((variantId: string, quantity: number) => {
    setLines((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.variantId !== variantId)
        : prev.map((l) =>
            l.variantId === variantId
              ? { ...l, quantity: Math.min(MAX_QTY_PER_LINE, quantity) }
              : l,
          ),
    );
  }, []);

  const removeLine = useCallback((variantId: string) => {
    setLines((prev) => prev.filter((l) => l.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => setLines([]), []);

  const value = useMemo<CartContextValue>(() => {
    const count = lines.reduce((sum, l) => sum + l.quantity, 0);
    const subtotalPaisa = lines.reduce(
      (sum, l) => sum + l.unitPrice * l.quantity,
      0,
    );
    return {
      lines,
      count: hydrated ? count : 0,
      subtotalPaisa: hydrated ? subtotalPaisa : 0,
      drawerOpen,
      openCart: () => setDrawerOpen(true),
      closeCart: () => setDrawerOpen(false),
      addLine,
      setQuantity,
      removeLine,
      clearCart,
      quickAdd,
      openQuickAdd: (target) => setQuickAdd(target),
      closeQuickAdd: () => setQuickAdd(null),
    };
  }, [lines, hydrated, drawerOpen, addLine, setQuantity, removeLine, clearCart, quickAdd]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
