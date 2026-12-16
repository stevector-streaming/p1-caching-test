import { revalidateTag } from "next/cache";

/**
 * The cache tags for P1 content, and what a publish clears.
 *
 * - P1_PAGES_TAG: every P1 read. Cleared when a route template publishes,
 *   since one template backs many URLs.
 * - p1PathTag(path): one path's page, metadata, language and existence check.
 */
export const P1_PAGES_TAG = "p1:pages";

export function p1PathTag(path: string): string {
  return `p1:path:${path}`;
}

/**
 * Clear what a publish of `path` could have changed. `{ expire: 0 }` rather than
 * "max": a webhook is the one caller that needs the next request to see the new
 * content, not a stale copy served while it refreshes behind it.
 */
export function revalidateP1Publish(path: string): void {
  const expireNow = { expire: 0 };
  revalidateTag(p1PathTag(path), expireNow);
  if (path.includes(":")) revalidateTag(P1_PAGES_TAG, expireNow);
}
