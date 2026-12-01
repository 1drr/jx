import { Link } from "@/i18n/routing";

/** Storefront shell: brand, language switch, flat 1px-bordered chrome. */
export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-tile focus:border focus:bg-background focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
          <Link
            href="/"
            className="rounded-pill focus-flat px-2 py-2 text-lg font-semibold tracking-tight"
          >
            <span lang="bn">জুতা ঘর</span>
            <span className="sr-only">Juta Ghor</span>
          </Link>
          <nav aria-label="Store" className="flex items-center gap-1">
            <Link
              href="/"
              className="focus-flat rounded-pill px-4 py-3 text-sm font-medium hover:bg-muted"
            >
              <span lang="bn">শপ</span>
            </Link>
          </nav>
        </div>
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground">
          <p>
            <span lang="bn">ক্যাশ অন ডেলিভারি ও বিকাশ/নগদ পেমেন্ট সমর্থিত</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
