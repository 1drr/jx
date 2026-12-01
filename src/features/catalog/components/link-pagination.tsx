"use client";

import { useRouter } from "next/navigation";
import { Pagination } from "@/components/ui/pagination";

/** Callback-free pagination for server pages: navigates via buildHref. */
export function LinkPagination({
  page,
  pageCount,
  buildHref,
  label,
}: {
  page: number;
  pageCount: number;
  buildHref: (page: number) => string;
  label?: string;
}) {
  const router = useRouter();
  return (
    <Pagination
      page={page}
      pageCount={pageCount}
      label={label}
      onPageChange={(p) => router.push(buildHref(p))}
    />
  );
}
