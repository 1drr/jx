"use client";

import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

/**
 * Storefront error boundary — catches async section failures (e.g. D1
 * hiccups) without taking the whole shell down.
 */
export default function StoreError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("storeError");

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-16">
      <EmptyState
        icon={AlertTriangle}
        title={t("title")}
        description={t("body")}
        action={
          <Button variant="outline" onClick={reset}>
            {t("retry")}
          </Button>
        }
        className="border-solid"
      />
      {error.digest && (
        <p className="mt-4 text-center text-caption text-muted-c">
          {t("digest")}: {error.digest}
        </p>
      )}
    </div>
  );
}
