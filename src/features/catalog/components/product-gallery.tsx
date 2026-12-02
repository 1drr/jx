"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { MediaImage } from "@/components/media/media-image";
import { cn } from "@/lib/utils";

export interface GalleryImage {
  src: string;
  alt: string;
}

/**
 * PDP gallery — desktop: large image + thumbnail rail (active thumb
 * outlined with the accent); mobile: full-width snap-swipe strip with
 * position dots. Images fade in; the layout never shifts (fixed ratios).
 */
export function ProductGallery({ images }: { images: GalleryImage[] }) {
  const t = useTranslations("pdp");
  const [active, setActive] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const list = images.length > 0 ? images : [];

  const select = (index: number) => {
    setActive(index);
    const track = trackRef.current;
    if (track) track.scrollTo({ left: index * track.clientWidth, behavior: "smooth" });
  };

  if (list.length === 0) {
    return <div className="aspect-square w-full rounded-card border bg-surface-muted" aria-hidden="true" />;
  }

  return (
    <div className="flex flex-col gap-3 md:flex-row-reverse md:gap-4">
      {/* Main image (desktop) / swipe track (mobile) */}
      <div
        ref={trackRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          const index = Math.round(el.scrollLeft / el.clientWidth);
          if (index !== active) setActive(index);
        }}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:overflow-hidden [&::-webkit-scrollbar]:hidden"
      >
        {list.map((img, i) => (
          <div key={`${img.src}-${i}`} className="w-full shrink-0 snap-start">
            <MediaImage
              src={img.src}
              alt={img.alt}
              priority={i === 0}
              fit="contain"
              width={1200}
              height={1200}
              sizes="(max-width: 768px) 100vw, 40vw"
              className={cn(
                "aspect-square w-full rounded-card border bg-surface-muted p-6",
                i !== active && "md:hidden",
              )}
            />
          </div>
        ))}
      </div>

      {/* Thumbnail rail (desktop) */}
      <div className="hidden shrink-0 flex-col gap-2 md:flex">
        {list.map((img, i) => (
          <button
            key={`thumb-${img.src}-${i}`}
            type="button"
            onClick={() => select(i)}
            aria-label={t("goToImage", { index: i + 1 })}
            aria-current={i === active}
            className={cn(
              "focus-visible:focus-flat-inset size-16 cursor-pointer overflow-hidden rounded-md border outline-offset-2 transition-colors",
              i === active ? "border-accent-600" : "border-border hover:border-border-strong",
            )}
          >
            <MediaImage
              src={img.src}
              alt=""
              fit="contain"
              className="h-full w-full bg-surface-muted p-1"
            />
          </button>
        ))}
      </div>

      {/* Mobile dots */}
      {list.length > 1 && (
        <div className="flex justify-center gap-1.5 md:hidden" aria-hidden="true">
          {list.map((_, i) => (
            <span
              key={i}
              className={cn(
                "size-1.5 rounded-full transition-colors",
                i === active ? "bg-accent-600" : "bg-neutral-300",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
