import { SearchX } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";

/** Branded 404 — flat, helpful, no dead end. */
export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <main className="container-x flex min-h-[60dvh] flex-col items-center justify-center py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-full border border-border bg-surface-muted">
        <SearchX className="size-7 text-muted-c" aria-hidden="true" />
      </span>
      <p className="mt-5 text-overline uppercase text-accent-700">404</p>
      <h1 className="mt-1 text-h2 font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-2 max-w-md text-body text-muted-c">{t("body")}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="focus-visible:focus-flat inline-flex min-h-11 items-center rounded-pill bg-accent-600 px-6 font-medium text-primary-foreground outline-offset-2 transition-colors hover:bg-accent-700"
        >
          {t("backHome")}
        </Link>
        <Link
          href="/products"
          className="focus-visible:focus-flat inline-flex min-h-11 items-center rounded-pill border border-border-strong bg-surface-raised px-6 font-medium text-text outline-offset-2 transition-colors hover:border-accent-600 hover:text-accent-700"
        >
          {t("shopAll")}
        </Link>
      </div>
    </main>
  );
}
