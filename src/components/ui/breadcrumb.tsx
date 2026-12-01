import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Fragment } from "react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

/** Flat breadcrumb: 1px separated chevrons, current page non-link. */
export function Breadcrumb({
  items,
  className,
  separatorLabel = "Separator",
}: {
  items: BreadcrumbItem[];
  className?: string;
  separatorLabel?: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1 text-body-sm">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <Fragment key={`${item.label}-${i}`}>
              <li className="flex items-center">
                {item.href && !last ? (
                  <Link
                    href={item.href}
                    className="rounded-sm text-muted-c transition-colors duration-150 hover:text-text hover:underline outline-offset-2"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-current={last ? "page" : undefined}
                    className={cn(last ? "font-medium text-text" : "text-muted-c")}
                  >
                    {item.label}
                  </span>
                )}
              </li>
              {!last && (
                <li aria-hidden="true" className="flex items-center">
                  <ChevronRight className="size-4 text-border-strong" />
                  <span className="sr-only">{separatorLabel}</span>
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
