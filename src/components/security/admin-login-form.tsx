"use client";

import { useActionState } from "react";
import { loginAdminAction, type AdminLoginState } from "@/lib/auth/admin-actions";
import { TurnstileWidget } from "@/components/security/turnstile-widget";

function errorMessage(
  state: AdminLoginState,
  locale: string,
): string | null {
  const bn = locale === "bn";
  switch (state.error) {
    case "invalid":
      return bn ? "ইমেইল বা পাসওয়ার্ড ভুল।" : "Invalid email or password.";
    case "locked": {
      const min = Math.ceil((state.retryAfterSec ?? 900) / 60);
      return bn
        ? `অনেকবার ভুল হয়েছে — ${min} মিনিট লক করা হয়েছে।`
        : `Too many failed attempts — locked for ${min} minute(s).`;
    }
    case "rate_limited": {
      const sec = state.retryAfterSec ?? 300;
      return bn
        ? `খুব দ্রুত চেষ্টা হচ্ছে — ${sec} সেকেন্ড পরে চেষ্টা করুন।`
        : `Too many attempts — retry in ${sec} second(s).`;
    }
    case "turnstile":
      return bn
        ? "বট যাচাই ব্যর্থ হয়েছে। আবার চেষ্টা করুন।"
        : "Bot verification failed. Please try again.";
    case "server":
      return bn ? "সার্ভার সমস্যা। পরে চেষ্টা করুন।" : "Server error. Try again later.";
    default:
      return null;
  }
}

export function AdminLoginForm({
  locale,
  siteKey,
}: {
  locale: string;
  siteKey?: string;
}) {
  const [state, formAction, pending] = useActionState(loginAdminAction, {});
  const bn = locale === "bn";
  const error = errorMessage(state, locale);

  return (
    <form action={formAction} className="mt-8 space-y-4">
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium">
          {bn ? "ইমেইল" : "Email"}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="min-h-11 w-full rounded-tile border bg-background px-3 text-body focus-visible:focus-flat"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium">
          {bn ? "পাসওয়ার্ড" : "Password"}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="min-h-11 w-full rounded-tile border bg-background px-3 text-body focus-visible:focus-flat"
        />
      </div>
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
        {pending ? (bn ? "যাচাই হচ্ছে…" : "Verifying…") : bn ? "লগ ইন" : "Log in"}
      </button>
    </form>
  );
}
