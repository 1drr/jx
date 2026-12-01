"use client";

import { useState } from "react";
import { Footprints } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Storefront image with a flat placeholder fallback. Sources are either
 * local public/ assets ("/hero/…") or R2 keys ("/api/media/<key>").
 * If the object is missing (empty R2 for a fresh install) or fails to load,
 * a tonal flat tile with a shoe glyph renders instead — the layout never
 * breaks and nothing shifts (fixed aspect box).
 */
export function MediaImage({
  src,
  alt,
  className,
  imgClassName,
  srcSet,
  sizes,
  width,
  height,
  priority,
  placeholderGlyph = true,
}: {
  src: string | null | undefined;
  alt: string;
  /** Wrapper classes — controls sizing/aspect; img fills it. */
  className?: string;
  imgClassName?: string;
  srcSet?: string;
  sizes?: string;
  width?: number;
  height?: number;
  priority?: boolean;
  placeholderGlyph?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const ok = src != null && !failed;

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {ok ? (
        /* eslint-disable-next-line @next/next/no-img-element -- plain <img>:
           Next's optimizer needs the /_next/image pipeline which is disabled
           on the Workers runtime; responsive delivery is via srcSet/sizes. */
        <img
          src={src}
          alt={alt}
          srcSet={srcSet}
          sizes={sizes}
          width={width}
          height={height}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          className={cn("h-full w-full object-cover", imgClassName)}
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="flex h-full w-full items-center justify-center bg-surface-inset"
        >
          {placeholderGlyph && (
            <Footprints className="size-8 text-neutral-300" aria-hidden="true" />
          )}
        </div>
      )}
    </div>
  );
}
