import { getTranslations } from "next-intl/server";
import { ArrowLeftRight, Banknote, Truck } from "lucide-react";

/** Value props — compact flat icon row: COD, easy exchange, fast delivery. */
export async function ValueProps() {
  const t = await getTranslations("home.valueProps");

  const items = [
    { icon: Banknote, label: t("cod"), hint: t("codHint") },
    { icon: ArrowLeftRight, label: t("exchange"), hint: t("exchangeHint") },
    { icon: Truck, label: t("delivery"), hint: t("deliveryHint") },
  ];

  return (
    <section className="border-b" aria-label={t("label")}>
      <ul className="mx-auto grid w-full max-w-6xl grid-cols-1 divide-y px-4 py-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:py-6">
        {items.map(({ icon: Icon, label, hint }) => (
          <li
            key={label}
            className="flex items-center gap-3 py-3 sm:flex-col sm:items-start sm:py-0 sm:px-6 sm:first:pl-0 sm:last:pr-0"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface-raised text-accent-700">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="sm:mt-2">
              <span className="block text-body-sm font-semibold">{label}</span>
              <span className="block text-caption text-muted-c">{hint}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
