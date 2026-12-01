"use client";

import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Class-based theme toggle for the design-system page. Adds/removes `.dark`
 * on <html> (tokens swap in globals.css). Initial value is read lazily from
 * the system preference; afterwards the user choice wins.
 */
export function ThemeToggle({ className }: { className?: string }) {
  // Lazy initializer = no setState-in-effect on mount.
  const [dark, setDark] = useState<boolean>(() =>
    typeof window === "undefined"
      ? false
      : window.matchMedia("(prefers-color-scheme: dark)").matches,
  );

  const apply = useCallback((next: boolean) => {
    document.documentElement.classList.toggle("dark", next);
    document.documentElement.style.colorScheme = next ? "dark" : "light";
  }, []);

  // Sync DOM with state on every change (external system update).
  useEffect(() => {
    apply(dark);
  }, [dark, apply]);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Toggle dark mode"
      onClick={() => setDark((d) => !d)}
      className={cn(
        "inline-flex h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-surface-raised px-4 text-body-sm font-medium text-text transition-colors duration-150 outline-offset-2 hover:border-border-strong",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-2.5 rounded-full border",
          dark
            ? "border-transparent bg-accent-300"
            : "border-border-strong bg-transparent",
        )}
      />
      {dark ? "Dark" : "Light"}
    </button>
  );
}
