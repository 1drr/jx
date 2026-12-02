"use client";

import { useCallback, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { THEME_COOKIE, THEME_COOKIE_MAX_AGE, type ThemePref } from "@/lib/theme/theme";

export interface ThemeToggleLabels {
  /** Shown when the theme is currently LIGHT (button switches TO dark). */
  toDark: string;
  /** Shown when the theme is currently DARK (button switches TO light). */
  toLight: string;
}

/**
 * Light/dark toggle shared by the storefront header, the admin header and
 * the design-system page.
 *
 * The SERVER already rendered the correct theme on <html> (root layout,
 * from the cookie / owner default) — this component only flips it and
 * persists the explicit choice in a COOKIE (not localStorage) so every
 * later request is server-rendered in the chosen theme: no flash, works
 * across browsers/incognito profiles. The OS preference is never consulted.
 */
export function ThemeToggle({
  initial,
  labels,
  variant = "icon",
  className,
}: {
  /** Theme resolved server-side for THIS request (keeps SSR/DOM in sync). */
  initial: ThemePref;
  labels: ThemeToggleLabels;
  variant?: "icon" | "row";
  className?: string;
}) {
  const [theme, setTheme] = useState<ThemePref>(initial);

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next: ThemePref = current === "dark" ? "light" : "dark";
      const root = document.documentElement;
      root.classList.toggle("dark", next === "dark");
      root.dataset.theme = next;
      root.style.colorScheme = next;
      // Cookie (not localStorage) — the root layout reads it on the server.
      const secure = typeof location !== "undefined" && location.protocol === "https:" ? ";secure" : "";
      document.cookie = `${THEME_COOKIE}=${next};path=/;max-age=${THEME_COOKIE_MAX_AGE};samesite=lax${secure}`;
      return next;
    });
  }, []);

  const label = theme === "dark" ? labels.toLight : labels.toDark;

  if (variant === "row") {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        className={cn(
          "focus-visible:focus-flat-inset flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-3 text-body font-medium text-text outline-offset-2 transition-colors hover:bg-secondary",
          className,
        )}
      >
        {theme === "dark" ? (
          <Sun className="size-5 text-accent-700 dark:text-accent-300" aria-hidden="true" />
        ) : (
          <Moon className="size-5 text-accent-700 dark:text-accent-300" aria-hidden="true" />
        )}
        {label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-10 cursor-pointer items-center justify-center rounded-md text-text outline-offset-2 transition-colors hover:bg-secondary",
        className,
      )}
    >
      {theme === "dark" ? (
        <Sun className="size-5" aria-hidden="true" />
      ) : (
        <Moon className="size-5" aria-hidden="true" />
      )}
    </button>
  );
}
