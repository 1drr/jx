import { getTranslations } from "next-intl/server";
import { Quote } from "lucide-react";
import { RatingStars } from "@/components/ui/rating-stars";

const REVIEWS = [
  { key: "a", rating: 5 },
  { key: "b", rating: 5 },
  { key: "c", rating: 4 },
] as const;

/** Customer reviews — i18n-managed testimonial cards with flat rating stars. */
export async function Testimonials() {
  const t = await getTranslations("home.testimonials");

  return (
    <section className="border-b bg-surface-muted" aria-labelledby="testimonials-title">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">
        <h2 id="testimonials-title" className="text-h3">
          {t("title")}
        </h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {REVIEWS.map(({ key, rating }) => (
            <li key={key} className="rounded-card border bg-surface-raised p-5">
              <Quote className="size-5 text-accent-500" aria-hidden="true" />
              <p className="mt-3 text-body-sm leading-relaxed">{t(`${key}.text`)}</p>
              <div className="mt-4 flex items-center justify-between gap-2 border-t pt-3">
                <RatingStars value={rating} label={t("ratingLabel", { rating })} size="sm" />
                <p className="text-caption font-medium">
                  {t(`${key}.author`)}
                  <span className="text-muted-c"> · {t(`${key}.city`)}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
