import { cacheLife, cacheTag } from "next/cache";
import { p1Client } from "./p1-client";
import { P1_REDIRECTS_TAG, p1PathTag } from "./p1-tags";

export type P1Redirect = { destination: string; statusCode: number };

/**
 * A minute, not the five a page keeps: before this, a redirect edited in P1
 * applied on the next request. A publish clears every redirect at once
 * (P1_REDIRECTS_TAG); this bounds how long an edit that sends none waits.
 */
const REDIRECT_LIFE = { stale: 60, revalidate: 60, expire: 3600 };
const FAILURE_LIFE = { stale: 5, revalidate: 10, expire: 60 };

/**
 * P1's redirect for a request path, or null: the lookup the SDK's middleware
 * makes on every request, cached per path. P1 matches the path, including a
 * redirect that covers everything beneath its own path (`parenting`), so the
 * answer is cached for the exact path asked about.
 *
 * A failed lookup is null, as the middleware treats it: the request goes on.
 *
 * In the SDK this would be createP1Middleware's lookup, moved behind the cache.
 */
export async function cachedRedirect(pathname: string): Promise<P1Redirect | null> {
  "use cache";
  cacheTag(P1_REDIRECTS_TAG, p1PathTag(pathname));
  try {
    const redirect = await p1Client({ workstream: false }).getRedirect(pathname);
    cacheLife(REDIRECT_LIFE);
    return redirect && { destination: redirect.destination, statusCode: redirect.statusCode };
  } catch (error) {
    console.warn("[p1] redirect lookup skipped:", error instanceof Error ? error.message : error);
    cacheLife(FAILURE_LIFE);
    return null;
  }
}
