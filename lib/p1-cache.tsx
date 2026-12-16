import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { loadPublishedPage } from "@pantheon-systems/p1-next-sdk/server";
import { pagePathFromCatchAllSegments } from "@pantheon-systems/puck-css/server";
import { published } from "../app/published-pages";
import { P1_PAGES_TAG, p1PathTag } from "./p1-tags";

/**
 * The published-page pipeline (app/published-pages.tsx), cached with
 * `use cache` and tagged per path, so a publish clears exactly what it changed
 * (see lib/p1-tags.ts).
 *
 * The SDK's createPublishedPage reads P1 with plain fetches. Each call here
 * runs one of its functions inside a cache scope, with the params rebuilt from
 * the path segments, so the whole read and render is what gets cached.
 */

const REVALIDATE_SECONDS = 300;

/** A hit lives the full window; a miss or outage only seconds. */
function lifeFor(ok: boolean) {
  cacheLife(
    ok
      ? { stale: REVALIDATE_SECONDS, revalidate: REVALIDATE_SECONDS, expire: 86400 }
      : { stale: 5, revalidate: 10, expire: 60 },
  );
}

const paramsFor = (puckPath: string[]) => ({ params: Promise.resolve({ puckPath }) });

/** "/" for the home page, as the SDK names paths. */
export function pathFor(puckPath: string[]): string {
  return puckPath.length === 0 ? "/" : pagePathFromCatchAllSegments(puckPath);
}

/**
 * What P1 has at a path: "ok", "missing" or "unavailable". The home page is
 * never missing (the site shows a fallback when nothing is published at "/").
 */
export async function publishedStatus(path: string) {
  "use cache";
  cacheTag(P1_PAGES_TAG, p1PathTag(path));
  const { status } = await loadPublishedPage(path);
  lifeFor(status === "ok");
  return status;
}

/** The rendered page. Call only for a path that is not missing. */
export async function CachedPage({ puckPath }: { puckPath: string[] }) {
  "use cache";
  const path = pathFor(puckPath);
  cacheTag(P1_PAGES_TAG, p1PathTag(path));
  lifeFor((await publishedStatus(path)) === "ok");
  return published.Page(paramsFor(puckPath));
}

export async function cachedMetadata(puckPath: string[]): Promise<Metadata> {
  "use cache";
  const path = pathFor(puckPath);
  cacheTag(P1_PAGES_TAG, p1PathTag(path));
  lifeFor((await publishedStatus(path)) === "ok");
  return published.generateMetadata(paramsFor(puckPath));
}

export async function cachedLanguage(puckPath: string[]): Promise<string | null> {
  "use cache";
  const path = pathFor(puckPath);
  cacheTag(P1_PAGES_TAG, p1PathTag(path));
  lifeFor((await publishedStatus(path)) === "ok");
  return published.getDocumentLanguage(paramsFor(puckPath));
}
