import {
  DEFAULT_MEDIA_BASE_URL,
  getMediaProps,
  seedOnInsert,
} from '@pantheon-systems/p1-media/server';

export type { MediaFieldValue } from '@pantheon-systems/p1-media/server';

export const CATALOG_ORIGIN = 'https://components.p1.pantheon.io';
export const PLACEHOLDER_PREFIX = `${CATALOG_ORIGIN}/p1_placeholders/`;

/** Origin that site media is served from. Set it outside production. */
export const MEDIA_BASE = process.env.NEXT_PUBLIC_MEDIA_BASE_URL || DEFAULT_MEDIA_BASE_URL;

/** The trimmed URL of an image value (a string or an object with `url`), or "". */
export function imageUrl(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (value && typeof value === 'object') {
    const url = (value as { url?: unknown }).url;
    if (typeof url === 'string') return url.trim();
  }
  return '';
}

/**
 * Turns an image value into `<img>` props. A library image (it has an asset
 * and version id) must sit on the media origin or it gives no src. Any other
 * value renders its URL as it always did.
 */
export function resolveImage(
  value: unknown,
  transform?: { width: number; height: number },
): { src: string; alt: string; width?: number; height?: number } {
  const v = value as { assetId?: unknown; versionId?: unknown } | null;
  if (v && typeof v === 'object' && v.assetId && v.versionId) {
    return getMediaProps(value as Parameters<typeof getMediaProps>[0], {
      mediaBaseUrl: MEDIA_BASE,
      transform,
    });
  }
  return { src: imageUrl(value), alt: '' };
}

/** `resolveData` for blocks: swaps catalog photos for the site's own copies on drop. */
export function onInsert<T extends { props: Record<string, unknown> }>(
  data: T,
  params: { trigger?: string } | undefined,
): T | Promise<T> {
  return seedOnInsert(data, params, { mediaBaseUrl: MEDIA_BASE });
}
