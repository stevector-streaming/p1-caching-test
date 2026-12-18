import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { loadPublishedPage, type createPublishedPage } from "@pantheon-systems/p1-next-sdk/server";
import { pagePathFromCatchAllSegments } from "@pantheon-systems/puck-css/server";
import { P1_PAGES_TAG, P1_PATH_LIST_TAG, p1PathTag } from "./p1-tags";
import { pathStatusFromList, publishedPathList } from "./published-path-list";

/**
 * A site's published-page pipeline (createPublishedPage), cached with
 * `use cache` and tagged per path, so a publish clears exactly what it changed
 * (see p1-tags.ts).
 *
 * The SDK's createPublishedPage reads P1 with plain fetches. Each call here
 * runs one of its functions inside a cache scope, with the params rebuilt from
 * the path segments, so the whole read and render is what gets cached.
 *
 * In the SDK this would be createPublishedPage's own behavior.
 */

type PublishedPage = ReturnType<typeof createPublishedPage>;

/**
 * The site's pipeline, set once by cachePublishedPage. A module variable, not a
 * closure: a `use cache` function's captured variables become part of its
 * cache key, and this object (all functions) cannot be one.
 */
let pipeline: PublishedPage | null = null;

function published(): PublishedPage {
  if (!pipeline) throw new Error("cachePublishedPage(published) has not been called.");
  return pipeline;
}

/** Cache the site's createPublishedPage pipeline. Call once, where it is created. */
export function cachePublishedPage(page: PublishedPage) {
  pipeline = page;
  return { CachedPage, cachedMetadata, cachedLanguage };
}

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

/**
 * Whether P1 has a page at a path, and what answered: the list of every
 * published path when it can tell (no P1 call per path), else the per-path
 * read. "ok", "missing" or "unavailable", like publishedStatus.
 */
export async function resolvePathStatus(path: string) {
  const list = await publishedPathList();
  const fromList = list ? pathStatusFromList(list, path) : "unknown";
  if (fromList !== "unknown") return { status: fromList, from: "list" as const };
  return { status: await publishedStatus(path), from: "page" as const };
}

export async function pathStatus(path: string) {
  return (await resolvePathStatus(path)).status;
}

/** SDK's default title for a missing page (createPublishedPage's metadataFor). */
const NOT_FOUND_TITLE = "Not Found";

/** The rendered page. Call only for a path that is not missing. */
export async function CachedPage({ puckPath }: { puckPath: string[] }) {
  "use cache";
  const path = pathFor(puckPath);
  cacheTag(P1_PAGES_TAG, p1PathTag(path));
  lifeFor((await publishedStatus(path)) === "ok");
  return published().Page(paramsFor(puckPath));
}

export async function cachedMetadata(puckPath: string[]): Promise<Metadata> {
  "use cache";
  const path = pathFor(puckPath);
  cacheTag(P1_PAGES_TAG, P1_PATH_LIST_TAG, p1PathTag(path));
  const status = await pathStatus(path);
  lifeFor(status === "ok");
  // Answered from the list: no per-path read for a path that is not there.
  if (status === "missing") return { title: NOT_FOUND_TITLE };
  return published().generateMetadata(paramsFor(puckPath));
}

export async function cachedLanguage(puckPath: string[]): Promise<string | null> {
  "use cache";
  const path = pathFor(puckPath);
  cacheTag(P1_PAGES_TAG, P1_PATH_LIST_TAG, p1PathTag(path));
  const status = await pathStatus(path);
  lifeFor(status === "ok");
  if (status === "missing") return null;
  return published().getDocumentLanguage(paramsFor(puckPath));
}
