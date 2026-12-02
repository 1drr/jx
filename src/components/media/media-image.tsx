"use client";

import { useEffect, useRef, useState } from "react";
import { Footprints } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Storefront image with a flat placeholder fallback. Sources are either
 * local public/ assets ("/hero/…") or R2 keys ("/api/media/<key>").
 * If the object is missing (empty R2 for a fresh install) or fails to load,
 * a tonal flat tile with a shoe glyph renders instead — the layout never
 * breaks and nothing shifts (fixed aspect box). Images fade in softly
 * (150–250ms rhythm) once decoded; cached images resolve instantly via
 * the complete-check so nothing flashes.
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
  fit = "cover",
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
  /** cover for scenes/photos, contain for product cut-outs. */
  fit?: "cover" | "contain";
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const ok = src != null && !failed;

  useEffect(() => {
    // One-frame defer: setState directly inside an effect body cascades
    // renders (react-hooks/set-state-in-effect); the visual result is the
    // same because the first paint shows the placeholder either way.
    const raf = requestAnimationFrame(() => {
      setFailed(false);
      setLoaded(false);
      // Cached images can finish before React attaches onLoad.
      if (imgRef.current?.complete) setLoaded(true);
    });
    return () => cancelAnimationFrame(raf);
  }, [src]);

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {ok ? (
        /* eslint-disable-next-line @next/next/no-img-element -- plain <img>:
           Next's optimizer needs the /_next/image pipeline which is disabled
           on the Workers runtime; responsive delivery is via srcSet/sizes. */
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          srcSet={srcSet}
          sizes={sizes}
          width={width}
          height={height}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn(
            "h-full w-full transition-opacity duration-300",
            fit === "contain" ? "object-contain" : "object-cover",
            loaded ? "opacity-100" : "opacity-0",
            imgClassName,
          )}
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
