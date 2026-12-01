import { useTranslations } from "next-intl";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { Link } from "@/i18n/routing";
import type { StoreSettings } from "../data";
import { NewsletterForm } from "./newsletter-form";
import { PaymentIcons } from "./payment-icons";

/** Brand glyphs (lucide dropped brand icons) — flat single-path marks. */
function FacebookGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 21v-7h2.4l.4-2.9h-2.8V9.3c0-.8.3-1.4 1.5-1.4h1.4V5.3c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5v2.4H8.6V14H11v7h2.5Z" />
    </svg>
  );
}

function InstagramGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * Storefront footer: contact, social, policy links, payment badges and
 * newsletter — all contact/social content is admin-editable via settings.
 */
export function StoreFooter({ settings }: { settings: StoreSettings }) {
  const t = useTranslations("footer");
  const year = new Date().getFullYear();

  const policies = [
    { href: "/policies/shipping", label: t("policy.shipping") },
    { href: "/policies/returns", label: t("policy.returns") },
    { href: "/policies/privacy", label: t("policy.privacy") },
    { href: "/policies/terms", label: t("policy.terms") },
  ];

  return (
    <footer className="border-t bg-surface-muted pb-[calc(env(safe-area-inset-bottom)+4.5rem)] lg:pb-0">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-10 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.4fr]">
        <section aria-label={t("about")}>
          <p className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-md border border-border bg-surface-inset text-sm font-bold text-accent-700">
              জু
            </span>
            <span lang="bn">জুতা ঘর</span>
            <span className="sr-only">Juta Ghor</span>
          </p>
          <p className="mt-3 max-w-xs text-body-sm text-muted-c">{t("aboutBody")}</p>
        </section>

        <nav aria-label={t("policies")}>
          <p className="text-overline uppercase text-muted-c">{t("policies")}</p>
          <ul className="mt-3 space-y-2">
            {policies.map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className="focus-flat-inset rounded-sm text-body-sm text-text outline-offset-2 hover:text-accent-700"
                >
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section aria-label={t("contact")}>
          <p className="text-overline uppercase text-muted-c">{t("contact")}</p>
          <ul className="mt-3 space-y-2 text-body-sm">
            <li>
              <a
                href={`tel:${settings.contactPhone.replace(/[\s-]/g, "")}`}
                className="focus-flat-inset flex items-center gap-2 rounded-sm text-text outline-offset-2 hover:text-accent-700"
              >
                <Phone className="size-4 text-muted-c" aria-hidden="true" />
                <span dir="ltr">{settings.contactPhone}</span>
              </a>
            </li>
            <li>
              <a
                href={`mailto:${settings.contactEmail}`}
                className="focus-flat-inset flex items-center gap-2 rounded-sm text-text outline-offset-2 hover:text-accent-700"
              >
                <Mail className="size-4 text-muted-c" aria-hidden="true" />
                {settings.contactEmail}
              </a>
            </li>
            <li>
              <a
                href={`https://wa.me/${settings.whatsappNumber.replace(/[^\d]/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="focus-flat-inset flex items-center gap-2 rounded-sm text-text outline-offset-2 hover:text-accent-700"
              >
                <MessageCircle className="size-4 text-muted-c" aria-hidden="true" />
                WhatsApp
              </a>
            </li>
            <li className="flex items-center gap-2 pt-2">
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="flex size-9 items-center justify-center rounded-md border border-border bg-surface-raised text-text outline-offset-2 transition-colors hover:border-accent-600 hover:text-accent-700"
              >
                <FacebookGlyph className="size-4" />
              </a>
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex size-9 items-center justify-center rounded-md border border-border bg-surface-raised text-text outline-offset-2 transition-colors hover:border-accent-600 hover:text-accent-700"
              >
                <InstagramGlyph className="size-4" />
              </a>
            </li>
          </ul>
        </section>

        <section aria-label={t("newsletter.label")}>
          <p className="text-overline uppercase text-muted-c">{t("newsletter.label")}</p>
          <p className="mt-3 text-body-sm text-muted-c">{t("newsletter.body")}</p>
          <div className="mt-4">
            <NewsletterForm />
          </div>
          <div className="mt-6">
            <p className="text-overline uppercase text-muted-c">{t("payments")}</p>
            <PaymentIcons className="mt-3" />
          </div>
        </section>
      </div>

      <div className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-caption text-muted-c sm:flex-row">
          <p>
            © {year} <span lang="bn">জুতা ঘর</span> · {t("rights")}
          </p>
          <p>{t("madeIn")}</p>
        </div>
      </div>
    </footer>
  );
}
