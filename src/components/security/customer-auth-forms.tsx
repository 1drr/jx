"use client";

import { useActionState } from "react";
import {
  loginCustomerAction,
  registerCustomerAction,
  type CustomerAuthState,
} from "@/lib/auth/customer-actions";
import { TurnstileWidget } from "@/components/security/turnstile-widget";

function message(state: CustomerAuthState, locale: string): string | null {
  const bn = locale === "bn";
  switch (state.error) {
    case "invalid":
      return bn ? "তথ্য ভুল বা অসম্পূর্ণ।" : "Invalid or missing details.";
    case "exists":
      return bn ? "এই ইমেইলে অ্যাকাউন্ট আছে — লগ ইন করুন।" : "An account with this email exists — log in.";
    case "phone_exists":
      return bn ? "এই ফোন নম্বরে অ্যাকাউন্ট আছে।" : "An account with this phone exists.";
    case "locked": {
      const min = Math.ceil((state.retryAfterSec ?? 900) / 60);
      return bn ? `${min} মিনিট লক করা হয়েছে।` : `Locked for ${min} minute(s).`;
    }
    case "rate_limited":
      return bn ? "অনেকবার চেষ্টা — কিছুক্ষণ পরে চেষ্টা করুন।" : "Too many attempts — retry shortly.";
    case "turnstile":
      return bn ? "বট যাচাই ব্যর্থ।" : "Bot verification failed.";
    case "server":
      return bn ? "সার্ভার সমস্যা।" : "Server error.";
    default:
      return null;
  }
}

const inputClass =
  "min-h-11 w-full rounded-tile border bg-background px-3 text-body focus-visible:focus-flat";

export function CustomerLoginForm({
  locale,
  siteKey,
}: {
  locale: string;
  siteKey?: string;
}) {
  const [state, formAction, pending] = useActionState(loginCustomerAction, {});
  const bn = locale === "bn";
  const error = message(state, locale);
  return (
    <form action={formAction} className="mt-8 space-y-4">
      <input
        name="email"
        type="email"
        autoComplete="email"
        required
        placeholder={bn ? "ইমেইল" : "Email"}
        className={inputClass}
      />
      <input
        name="password"
        type="password"
        autoComplete="current-password"
        required
        placeholder={bn ? "পাসওয়ার্ড" : "Password"}
        className={inputClass}
      />
      <TurnstileWidget siteKey={siteKey} />
      {error && (
        <p role="alert" className="rounded-tile border border-danger-600/40 bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="focus-visible:focus-flat min-h-11 w-full rounded-pill border bg-text px-6 font-medium text-background hover:bg-muted disabled:opacity-60"
      >
        {bn ? "লগ ইন" : "Log in"}
      </button>
    </form>
  );
}

export function CustomerRegisterForm({
  locale,
  siteKey,
}: {
  locale: string;
  siteKey?: string;
}) {
  const [state, formAction, pending] = useActionState(registerCustomerAction, {});
  const bn = locale === "bn";
  const error = message(state, locale);
  return (
    <form action={formAction} className="mt-8 space-y-4">
      <input
        name="name"
        required
        minLength={2}
        maxLength={120}
        placeholder={bn ? "নাম" : "Full name"}
        className={inputClass}
      />
      <input
        name="phone"
        required
        inputMode="numeric"
        pattern="01[3-9][0-9]{8}"
        placeholder={bn ? "ফোন (01XXXXXXXXX)" : "Phone (01XXXXXXXXX)"}
        className={inputClass}
      />
      <input
        name="email"
        type="email"
        autoComplete="email"
        required
        placeholder={bn ? "ইমেইল" : "Email"}
        className={inputClass}
      />
      <input
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        placeholder={bn ? "পাসওয়ার্ড (৮+ অক্ষর)" : "Password (8+ characters)"}
        className={inputClass}
      />
      <TurnstileWidget siteKey={siteKey} />
      {error && (
        <p role="alert" className="rounded-tile border border-danger-600/40 bg-danger-50 px-3 py-2 text-sm text-danger-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="focus-visible:focus-flat min-h-11 w-full rounded-pill border bg-text px-6 font-medium text-background hover:bg-muted disabled:opacity-60"
      >
        {bn ? "অ্যাকাউন্ট খুলুন" : "Create account"}
      </button>
    </form>
  );
}
