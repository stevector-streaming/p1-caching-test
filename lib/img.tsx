"use client";

import { useState, type ImgHTMLAttributes } from "react";
import { P1_FALLBACKS } from "./assets";
import { resolveImage, type MediaFieldValue } from "./media";

/** An <img> that swaps to `fallback` (an inline data URI) when `src` fails to load,
 *  including when the failure happened before React hydrated. `src` is a plain URL
 *  or a P1 Media value; `transform` sizes a library image to the box it fills. */
export function FallbackImg({
  src: value,
  transform,
  fallback = P1_FALLBACKS.LANDSCAPE,
  onError: callerOnError,
  alt,
  ...rest
}: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src?: MediaFieldValue | null;
  transform?: { width: number; height: number };
  fallback?: string;
}) {
  const resolved = resolveImage(value, transform);
  const src = resolved.src;
  const [failedSrc, setFailedSrc] = useState<string>();
  const failed = !src || failedSrc === src;
  const noSize = rest.width === undefined && rest.height === undefined;
  return (
    <img
      loading="lazy"
      decoding="async"
      {...(noSize ? { width: resolved.width, height: resolved.height } : null)}
      {...rest}
      // The caller's alt wins, an empty one included (a decorative image stays silent).
      // The library alt is used only when the caller passes none.
      alt={alt ?? (resolved.alt || undefined)}
      src={failed ? fallback : src}
      onError={(e) => { setFailedSrc(src); callerOnError?.(e); }}
      ref={(el) => {
        if (el && src && el.complete && el.naturalWidth === 0) setFailedSrc(src);
      }}
    />
  );
}
