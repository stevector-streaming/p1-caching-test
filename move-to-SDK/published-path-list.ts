import { cacheLife, cacheTag } from "next/cache";
import { P1ContentClient } from "@pantheon-systems/css-client/content";
import { isRouteTemplatePath, matchConcretePathToTemplateParams } from "@pantheon-systems/puck-css/server";
import { P1_PAGES_TAG, P1_PATH_LIST_TAG } from "./p1-tags";

/**
 * Every path P1 publishes for the site, from one P1 call, cached and cleared
 * on every publish (P1_PATH_LIST_TAG). Answers "is there a page here?" for any
 * path without a P1 call per path, which matters most for the paths that do not
 * exist: crawlers and scanners ask for a new one each time.
 *
 * Only a miss the list cannot be sure of goes to the per-path read
 * (publishedStatus): a path a collection template could serve, since its
 * instances are not listed, and any miss on a localized site, whose fallback
 * rules this does not reproduce. A list that cannot be read is null, and every
 * path then goes to the per-path read too.
 *
 * In the SDK this would sit beside createPublishedPage's per-path read.
 */

export type PathList = {
  /** Published paths, each with a leading slash and no trailing one. */
  pages: string[];
  /** The collection templates among them (`/blog/:slug`). */
  templates: string[];
  /** Whether the site has locales, whose fallbacks can serve unlisted paths. */
  localized: boolean;
};

/** What the per-path read answers "missing" for (loadPublishedPage). */
const INTERNAL_PATHS = ["/_registry", "/_redirects"];

/** "/about" for "about", "/about/" or "/about". */
export function normalizePath(path: string): string {
  const trimmed = path.trim().replace(/\/+$/, "");
  if (trimmed === "") return "/";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function isInternal(path: string): boolean {
  const lower = path.toLowerCase();
  return INTERNAL_PATHS.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`));
}

/**
 * What the list says about a path: "ok", "missing", or "unknown" when only the
 * per-path read can tell. The home page is never missing (it has a fallback).
 */
export function pathStatusFromList(list: PathList, path: string): "ok" | "missing" | "unknown" {
  const normalized = normalizePath(path);
  if (normalized === "/") return "ok";
  if (isInternal(normalized)) return "missing";
  if (list.pages.includes(normalized)) return "ok";
  if (list.localized) return "unknown";
  if (list.templates.some((template) => matchConcretePathToTemplateParams(normalized, template))) {
    return "unknown";
  }
  return "missing";
}

/**
 * A short life on purpose: a publish clears the list at once, but if its
 * webhook never arrives, a new page would be missing from the list (and so a
 * 404) for this long. A minute matches how long a per-path miss is kept.
 */
const LIST_LIFE = { stale: 60, revalidate: 60, expire: 3600 };
const FAILURE_LIFE = { stale: 5, revalidate: 10, expire: 60 };

export async function publishedPathList(): Promise<PathList | null> {
  "use cache";
  cacheTag(P1_PAGES_TAG, P1_PATH_LIST_TAG);
  try {
    const client = new P1ContentClient({
      baseUrl: process.env.NEXT_PUBLIC_CSS_BASE_URL,
      apiToken: process.env.CSS_API_KEY ?? "",
      siteId: process.env.NEXT_PUBLIC_CSS_SITE_ID ?? "",
      branchId: process.env.NEXT_PUBLIC_CSS_BRANCH_ID ?? "main",
      clientId: "p1-public-read",
    });
    // includeInherited: on a Workstream other than main, the per-path read
    // also serves the pages it inherits from main.
    const { pages, siteLocales } = await client.getPagePaths({ includeInherited: true });
    const paths = pages.map((page) => normalizePath(page.path));
    cacheLife(LIST_LIFE);
    return {
      pages: paths,
      templates: paths.filter(isRouteTemplatePath),
      localized: (siteLocales?.markets?.length ?? 0) > 0,
    };
  } catch (error) {
    console.warn("[p1] page list unavailable, checking paths one by one:", error instanceof Error ? error.message : error);
    cacheLife(FAILURE_LIFE);
    return null;
  }
}
