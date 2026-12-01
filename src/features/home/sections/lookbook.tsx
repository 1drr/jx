import { getTranslations } from "next-intl/server";
import { Camera } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { getStoreSettings } from "@/features/store/data";

const LOOKS = [
  { src: "/lookbook/look1.webp", alt: "Street style look" },
  { src: "/lookbook/look2.webp", alt: "Walking in white sneakers" },
  { src: "/lookbook/look3.webp", alt: "Leather craftsmanship close-up" },
  { src: "/lookbook/look4.webp", alt: "Shoe collection flat lay" },
] as const;

/**
 * Lookbook — Instagram-style flat image tiles linking to the shop's social
 * gallery (URL admin-editable via settings). Pure static imagery; no async
 * data fetch beyond settings, no skeleton needed.
 */
export async function Lookbook() {
  const t = await getTranslations("home.lookbook");
  const settings = await getStoreSettings();

  return (
    <section aria-labelledby="lookbook-title">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">
        <div className="flex items-center justify-between gap-4">
          <h2 id="lookbook-title" className="text-h3">
            {t("title")}
          </h2>
          <a
            href={settings.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="focus-flat inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-raised px-3 py-1.5 text-body-sm font-medium outline-offset-2 hover:border-accent-600 hover:text-accent-700"
          >
            <Camera className="size-4" aria-hidden="true" />
            @jutaghor
          </a>
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {LOOKS.map(({ src, alt }) => (
            <li key={src} className="group overflow-hidden rounded-card border">
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="focus-flat-inset block outline-offset-2"
                aria-label={alt}
              >
                <MediaImage
                  src={src}
                  alt={alt}
                  className="aspect-square w-full bg-surface-muted"
                  imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-center text-caption text-muted-c">{t("followUs")}</p>
      </div>
    </section>
  );
}
