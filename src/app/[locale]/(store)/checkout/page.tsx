import { getTranslations } from "next-intl/server";
import { getDb } from "@/lib/db";
import { dbListActiveShippingZones } from "@/features/store/data";
import { CheckoutForm } from "@/features/checkout/checkout-form";

/**
 * Checkout — server shell loads the ACTIVE shipping zones (district list,
 * fees, free-shipping thresholds) so the form can show an honest fee
 * estimate and validate the district before anything reaches the server;
 * the final fee and totals are recomputed in placeOrder.
 */
export default async function CheckoutPage() {
  const t = await getTranslations("checkout");
  const db = await getDb();
  const zones = await dbListActiveShippingZones(db);

  return (
    <main className="container-x py-6 pb-32 md:py-10 lg:pb-10">
      <h1 className="text-h2 font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-1 text-body-sm text-muted-c">{t("subtitle")}</p>
      <CheckoutForm
        zones={zones.map((z) => ({
          name: z.name,
          districts: z.districts,
          fee: z.fee,
          freeShippingThreshold: z.freeShippingThreshold,
          estimatedDays: z.estimatedDays,
        }))}
      />
    </main>
  );
}
