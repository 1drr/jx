"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { MediaImage } from "@/components/media/media-image";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export interface HeroSlide {
  eyebrowBn?: string;
  eyebrowEn?: string;
  titleBn?: string;
  titleEn?: string;
  subtitleBn?: string;
  subtitleEn?: string;
  ctaLabelBn?: string;
  ctaLabelEn?: string;
  href?: string;
  imageKey?: string | null;
  /** Optional taller/looser crop for phones. */
  mobileImageKey?: string | null;
}

const AUTOPLAY_MS = 6000;

/**
 * Hero slider — full-width snap track (native swipe on touch), autoplay
 * with pause on hover/focus/toggle, dots and desktop arrows. Honors
 * prefers-reduced-motion by disabling autoplay entirely.
 */
export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const t = useTranslations("home.slider");
  const locale = useLocale();
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [pausedByHover, setPausedByHover] = useState(false);
  const reducedMotion = useRef(false);

  useEffect(() => {
    reducedMotion.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
  }, []);

  const goTo = useCallback((index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const clamped = ((index % slides.length) + slides.length) % slides.length;
    track.scrollTo({ left: clamped * track.clientWidth, behavior: "smooth" });
    setActive(clamped);
  }, [slides.length]);

  // Autoplay — skipped entirely for reduced motion.
  useEffect(() => {
    if (!playing || pausedByHover || reducedMotion.current || slides.length < 2) {
      return;
    }
    const id = window.setInterval(() => goTo(active + 1), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [active, playing, pausedByHover, goTo, slides.length]);

  // Sync dots while the user swipes.
  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    if (index !== active) setActive(index);
  };

  return (
    <div
      className="relative"
      onMouseEnter={() => setPausedByHover(true)}
      onMouseLeave={() => setPausedByHover(false)}
      onFocus={() => setPausedByHover(true)}
      onBlur={() => setPausedByHover(false)}
    >
      {/* Track — one slide per viewport */}
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-roledescription="carousel"
        aria-label={t("label")}
      >
        {slides.map((slide, i) => {
          const eyebrow = locale === "bn" ? slide.eyebrowBn : slide.eyebrowEn;
          const title = (locale === "bn" ? slide.titleBn : slide.titleEn) ?? "";
          const subtitle = locale === "bn" ? slide.subtitleBn : slide.subtitleEn;
          const cta = locale === "bn" ? slide.ctaLabelBn : slide.ctaLabelEn;
          const href = slide.href && slide.href.startsWith("/") ? slide.href : "/products";
          const desktopSrc = slide.imageKey ? `/api/media/${slide.imageKey}` : "/hero/hero-1200.webp";
          const mobileSrc = slide.mobileImageKey
            ? `/api/media/${slide.mobileImageKey}`
            : desktopSrc;
          return (
            <div
              key={i}
              className="w-full shrink-0 snap-start"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${slides.length}`}
            >
              <div className="grid items-center gap-6 md:grid-cols-2 md:gap-10">
                <div className="order-2 md:order-1">
                  {eyebrow && (
                    <p className="text-overline uppercase text-accent-700">{eyebrow}</p>
                  )}
                  {/* One document h1 (the first slide); later slides are h2
                      so the page keeps a single top-level heading. */}
                  {i === 0 ? (
                    <h1 className="mt-3 text-display text-balance">
                      <span lang={locale === "bn" ? "bn" : undefined}>{title}</span>
                    </h1>
                  ) : (
                    <h2 className="mt-3 text-display text-balance">
                      <span lang={locale === "bn" ? "bn" : undefined}>{title}</span>
                    </h2>
                  )}
                  {subtitle && (
                    <p className="mt-4 max-w-lg text-body-lg text-muted-c">
                      <span lang={locale === "bn" ? "bn" : undefined}>{subtitle}</span>
                    </p>
                  )}
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href={href}
                      className="focus-visible:focus-flat inline-flex h-12 items-center gap-2 rounded-md border border-transparent bg-primary px-6 text-body font-medium text-primary-foreground outline-offset-2 transition-colors duration-150 hover:bg-accent-700"
                    >
                      {cta ?? t("shopNow")}
                    </Link>
                  </div>
                </div>
                <div className="order-1 md:order-2">
                  <MediaImage
                    src={mobileSrc}
                    alt={title}
                    priority={i === 0}
                    sizes="100vw"
                    width={1200}
                    height={900}
                    className="aspect-[4/3] w-full rounded-card border md:hidden"
                  />
                  <MediaImage
                    src={desktopSrc}
                    alt={title}
                    priority={i === 0}
                    sizes="50vw"
                    width={1200}
                    height={800}
                    className="hidden aspect-[3/2] w-full rounded-card border md:block"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop arrows */}
      {slides.length > 1 && (
        <div className="pointer-events-none absolute inset-y-0 left-0 right-0 hidden items-center justify-between px-2 md:flex">
          <button
            type="button"
            onClick={() => goTo(active - 1)}
            aria-label={t("prev")}
            className="pointer-events-auto inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-surface-raised text-text outline-offset-2 transition-colors hover:border-accent-600 hover:text-accent-700"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => goTo(active + 1)}
            aria-label={t("next")}
            className="pointer-events-auto inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-surface-raised text-text outline-offset-2 transition-colors hover:border-accent-600 hover:text-accent-700"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Dots + pause */}
      {slides.length > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2 md:mt-5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={t("goTo", { index: i + 1 })}
              aria-current={i === active}
              className={cn(
                "h-2 cursor-pointer rounded-full outline-offset-2 transition-all duration-200",
                i === active
                  ? "w-6 bg-accent-600"
                  : "w-2 bg-neutral-300 hover:bg-neutral-400",
              )}
            />
          ))}
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? t("pause") : t("play")}
            aria-pressed={!playing}
            className="ml-2 inline-flex size-7 cursor-pointer items-center justify-center rounded-full border border-border text-muted-c outline-offset-2 transition-colors hover:border-border-strong hover:text-text"
          >
            {playing ? (
              <Pause className="size-3.5" aria-hidden="true" />
            ) : (
              <Play className="size-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
