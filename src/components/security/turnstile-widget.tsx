"use client";

/**
 * Cloudflare Turnstile widget. The site key is passed from a server
 * component (no NEXT_PUBLIC_ build var needed). When no site key is
 * configured (local dev) the widget renders nothing and login proceeds
 * without a token — the server still enforces fail-closed in production.
 */
import { useEffect, useRef, useState } from "react";

interface TurnstileApi {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      theme?: "auto" | "light" | "dark";
    },
  ) => string;
  remove: (id: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export function TurnstileWidget({
  siteKey,
  name = "turnstileToken",
}: {
  siteKey?: string;
  name?: string;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [token, setToken] = useState("");

  useEffect(() => {
    if (!siteKey) return;
    let widgetId: string | undefined;

    const tryRender = (): boolean => {
      if (!window.turnstile || !holder.current) return false;
      widgetId = window.turnstile.render(holder.current, {
        sitekey: siteKey,
        callback: setToken,
        "expired-callback": () => setToken(""),
        theme: "auto",
      });
      return true;
    };

    if (!tryRender()) {
      const existing = document.querySelector<HTMLScriptElement>("script[data-turnstile]");
      if (existing) {
        existing.addEventListener("load", tryRender, { once: true });
      } else {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.dataset.turnstile = "1";
        script.addEventListener("load", tryRender, { once: true });
        document.head.appendChild(script);
      }
    }

    return () => {
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [siteKey]);

  if (!siteKey) return null;
  return (
    <>
      <input type="hidden" name={name} value={token} />
      <div ref={holder} className="mt-2" />
    </>
  );
}
