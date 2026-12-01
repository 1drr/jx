import { redirect } from "next/navigation";
import { defaultLocale } from "@/i18n/routing";

/** `/` → default Bangla storefront (`/bn` is prefixed only for `en`). */
export default function RootPage() {
  redirect(`/${defaultLocale}`);
}
