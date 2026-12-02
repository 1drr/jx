"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Link, useRouter } from "@/i18n/routing";

/**
 * Search UI: on mobile a button opens a full-screen search sheet
 * (autofocus input + popular searches); on desktop the input sits inline
 * in the header. Both submit to /search?q=….
 */
export function SearchBox() {
  const t = useTranslations("search");
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      // Radix portals mount async — focus after the sheet renders.
      const id = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get("q");
    const query = typeof q === "string" ? q.trim() : "";
    setOpen(false);
    router.push(
      query ? `/search?q=${encodeURIComponent(query)}` : "/search",
      { locale },
    );
  };

  const popular = ["স্নিকার্স", "formal", "sandals", "ক্যাজুয়াল", "running"];

  return (
    <>
      {/* Desktop inline form — wide and prominent in the header */}
      <form
        action="/search"
        role="search"
        onSubmit={submit}
        className="hidden w-full items-center gap-2 rounded-pill border border-border bg-surface-raised px-4 focus-within:border-accent-600 md:flex lg:max-w-lg"
      >
        <Search className="size-4 shrink-0 text-muted-c" aria-hidden="true" />
        <input
          type="search"
          name="q"
          placeholder={t("placeholder")}
          aria-label={t("placeholder")}
          className="h-10 w-full bg-transparent text-body-sm text-text outline-none placeholder:text-muted-c"
        />
      </form>

      {/* Mobile trigger */}
      <IconButton
        icon={Search}
        label={t("open")}
        className="md:hidden"
        onClick={() => setOpen(true)}
      />

      {/* Full-screen mobile search sheet */}
      <Sheet open={open} onOpenChange={(o) => (o ? null : setOpen(false))}>
        <SheetContent
          side="bottom"
          aria-describedby={undefined}
          className="inset-y-0 h-dvh max-h-none gap-0 rounded-none pb-[env(safe-area-inset-bottom)]"
        >
          <SheetHeader className="border-b px-4 pb-3 pt-4">
            <SheetTitle className="sr-only">{t("open")}</SheetTitle>
          </SheetHeader>
          <form
            action="/search"
            role="search"
            onSubmit={submit}
            className="flex items-center gap-2 border-b px-4 py-3"
          >
            <div className="flex w-full items-center gap-2 rounded-pill border border-border bg-surface-raised px-3 focus-within:border-accent-600">
              <Search className="size-4 shrink-0 text-muted-c" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                name="q"
                enterKeyHint="search"
                placeholder={t("placeholder")}
                aria-label={t("placeholder")}
                className="h-11 w-full bg-transparent text-body text-text outline-none placeholder:text-muted-c"
              />
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-h-11 cursor-pointer rounded-pill px-3 text-body-sm font-medium text-muted-c outline-offset-2 hover:text-text"
            >
              {t("cancel")}
            </button>
          </form>
          <div className="px-4 py-4">
            <p className="text-overline uppercase text-muted-c">{t("popular")}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {popular.map((term) => (
                <li key={term}>
                  <Link
                    href={`/search?q=${encodeURIComponent(term)}`}
                    onClick={() => setOpen(false)}
                    className="focus-visible:focus-flat inline-flex h-8 items-center rounded-pill border border-border bg-surface-raised px-3 text-body-sm text-text outline-offset-2 transition-colors hover:border-border-strong hover:bg-secondary"
                  >
                    {term}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
