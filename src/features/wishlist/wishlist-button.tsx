"use client";

import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWishlist, type WishItem } from "./use-wishlist";

/**
 * Wishlist heart — flat outline when unsaved, filled accent when saved.
 * The toggle is optimistic; the lib fires the sync event for the header.
 */
export function WishlistButton({
  item,
  variant = "card",
  className,
}: {
  item: Omit<WishItem, "addedAt">;
  /** card = absolute overlay on the image, row = inline text button. */
  variant?: "card" | "row";
  className?: string;
}) {
  const { has, toggle } = useWishlist();
  const saved = has(item.slug);

  const label = saved ? "Remove from wishlist" : "Save to wishlist";

  if (variant === "row") {
    return (
      <button
        type="button"
        onClick={() => toggle(item)}
        aria-pressed={saved}
        aria-label={label}
        className={cn(
          "focus-visible:focus-flat-inset inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-body-sm font-medium outline-offset-2 transition-colors hover:bg-secondary",
          saved ? "text-accent-700" : "text-text",
          className,
        )}
      >
        <Heart className="size-4" aria-hidden="true" />
        {saved ? "Saved" : "Save"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(item);
      }}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      className={cn(
        "absolute right-2.5 top-2.5 z-10 inline-flex size-9 cursor-pointer items-center justify-center rounded-full border bg-surface-raised outline-offset-2 transition-colors duration-150",
        saved
          ? "border-accent-600/50 text-accent-700"
          : "border-border text-text hover:border-border-strong",
        className,
      )}
    >
      <Heart
        className={cn("size-4", saved && "fill-accent-600 text-accent-700")}
        aria-hidden="true"
      />
    </button>
  );
}
