import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { Chip } from "@/components/ui/chip";

const SIZES = ["3", "4", "5", "6", "7", "8", "9", "10", "11"] as const;

/** Shop-by-size quick filters — chips deep-linking to the size-filtered PLP. */
export async function ShopBySize() {
  const t = await getTranslations("home.shopBySize");

  return (
    <section className="border-b" aria-labelledby="shop-by-size-title">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-10">
        <h2 id="shop-by-size-title" className="text-h4">
          {t("title")}
        </h2>
        <p className="mt-1 text-body-sm text-muted-c">{t("subtitle")}</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {SIZES.map((size) => (
            <li key={size}>
              <Link
                href={`/products?size=${size}`}
                className="focus-flat rounded-pill outline-offset-2"
              >
                <Chip className="h-10 px-5">{t("sizeLabel", { size })}</Chip>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
