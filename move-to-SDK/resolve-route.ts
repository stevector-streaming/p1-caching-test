import { resolvePathStatus } from "./cached-published-page";
import { cachedRedirect, type P1Redirect } from "./cached-redirect";

/** Where the site mounts resolveRoute; p1-proxy.ts asks here. */
export const RESOLVE_ROUTE = "/api/p1-resolve";

/**
 * What P1 has at a request path, for the proxy: a redirect, else whether a page
 * is there. "unavailable" when P1 could not say; the proxy lets those through,
 * since an outage is not a 404.
 */
export type Resolution = { redirect: P1Redirect } | { page: "ok" | "missing" | "unavailable" };

/**
 * Paths the catch-all never serves, so whether a page is there is not asked:
 * the home page (never missing; it has a fallback), routes of their own, and
 * files. Their redirects still are.
 */
const NOT_A_PAGE = /^\/($|api\/|_next\/|p1(\/|$))|\.[a-z0-9]+$/i;

async function timed<T>(read: () => Promise<T>): Promise<{ value: T; ms: number }> {
  const start = performance.now();
  const value = await read();
  return { value, ms: Math.round((performance.now() - start) * 10) / 10 };
}

/**
 * Resolves a path for the proxy, which cannot read Next's cache itself (`use
 * cache` has no effect there), so it asks here. Both answers come from cached
 * reads: the redirect lookup per path (cached-redirect.ts), and the page check
 * from the list of every published path, else the per-path read the page uses
 * (cached-published-page.tsx). They run at the same time; a redirect wins.
 *
 * Server-Timing gives each read's time, and which one answered the page check.
 *
 * In the SDK this would be one more action of createP1Handler, under /p1/api.
 */
export async function resolveRoute(request: Request): Promise<Response> {
  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!path.startsWith("/")) return new Response(null, { status: 400 });

  const pagePath = path.replace(/\/+$/, "") || "/";
  const [redirect, page] = await Promise.all([
    timed(() => cachedRedirect(path)),
    NOT_A_PAGE.test(pagePath)
      ? null
      : timed(() =>
          resolvePathStatus(pagePath).catch(() => ({ status: "unavailable" as const, from: "page" as const })),
        ),
  ]);

  const resolution: Resolution = redirect.value
    ? { redirect: redirect.value }
    : { page: page?.value.status ?? "ok" };

  const timing = [`p1-redirect;dur=${redirect.ms}`];
  if (page) timing.push(`p1-page;dur=${page.ms};desc="${page.value.from}"`);
  return Response.json(resolution, { headers: { "Server-Timing": timing.join(", ") } });
}
