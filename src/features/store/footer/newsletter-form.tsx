"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Newsletter signup — validates and confirms inline. Subscriptions persist
 * with the checkout/accounts milestone (no subscriber table yet); today the
 * form validates honestly and stores nothing.
 */
export function NewsletterForm() {
  const t = useTranslations("footer.newsletter");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "error" | "done">("idle");

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setState("error");
      return;
    }
    setState("done");
  };

  if (state === "done") {
    return (
      <p
        role="status"
        className="flex items-center gap-2 rounded-md border border-success-500/40 bg-success-50 px-3 py-3 text-body-sm text-success-700"
      >
        <Check className="size-4 shrink-0" aria-hidden="true" />
        {t("subscribed")}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2" noValidate>
      <div className="flex gap-2">
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state === "error") setState("idle");
          }}
          placeholder={t("placeholder")}
          aria-label={t("label")}
          aria-invalid={state === "error" || undefined}
          className="h-11 w-full rounded-md border border-border bg-surface-raised px-3 text-body-sm text-text outline-offset-2 placeholder:text-muted-c focus:border-accent-600"
        />
        <Button type="submit" aria-label={t("cta")} className="shrink-0 px-4">
          <Send className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t("cta")}</span>
        </Button>
      </div>
      {state === "error" && (
        <p role="alert" className="text-caption text-destructive">
          {t("invalidEmail")}
        </p>
      )}
      <p className="text-caption text-muted-c">{t("hint")}</p>
    </form>
  );
}
