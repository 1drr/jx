"use client";

import { useLocale, useTranslations } from "next-intl";
import { Languages } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePathname, useRouter } from "@/i18n/routing";
import type { Locale } from "@/i18n/routing";

const OPTIONS: { value: Locale; label: string; native: string }[] = [
  { value: "bn", label: "Bangla", native: "বাংলা" },
  { value: "en", label: "English", native: "English" },
];

/** Language switcher — keeps the current path, swaps the locale prefix. */
export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("languageSwitch")}
        title={t("languageSwitchLabel")}
        className="inline-flex size-10 cursor-pointer items-center justify-center rounded-md text-text transition-colors duration-150 outline-offset-2 hover:bg-secondary"
      >
        <Languages className="size-5" aria-hidden="true" />
        <span className="sr-only">{t("languageSwitchLabel")}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="px-2 py-1.5 text-caption text-muted-c">
          {t("languageSwitch")}
        </DropdownMenuLabel>
        {OPTIONS.map((opt) => (
          <DropdownMenuItem
            key={opt.value}
            disabled={opt.value === locale}
            onSelect={() => {
              router.replace(pathname, { locale: opt.value });
            }}
          >
            <span lang={opt.value === "bn" ? "bn" : undefined}>{opt.native}</span>
            <span className="ml-auto text-caption text-muted-c">
              {opt.value === locale ? "✓" : opt.label}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
