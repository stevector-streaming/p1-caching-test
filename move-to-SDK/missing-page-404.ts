import { NextResponse } from "next/server";
import { PATH_EXISTS_ROUTE } from "./path-exists-route";

type Proxy = (request: Request) => Promise<Response>;

/**
 * Paths the catch-all never serves: the home page (never missing; it has a
 * fallback), routes of their own, and files.
 */
const NOT_A_PAGE = /^\/($|api\/|_next\/|p1(\/|$))|\.[a-z0-9]+$/i;

/** Where this container listens, for the one request it makes to itself. */
const SELF = `http://127.0.0.1:${process.env.PORT ?? 3000}`;

async function isMissing(pathname: string): Promise<boolean> {
  try {
    const res = await fetch(`${SELF}${PATH_EXISTS_ROUTE}?path=${encodeURIComponent(pathname)}`);
    return res.status === 404;
  } catch (error) {
    // An outage is not a 404: it would deindex a page over a blip.
    console.warn("[proxy] path check skipped:", error instanceof Error ? error.message : error);
    return false;
  }
}

/**
 * Wraps the P1 middleware: its redirects first, then a real 404 for a path
 * with no published page.
 *
 * The redirect lookup and the page check each go to P1, so they run at the
 * same time: the proxy waits for the slower one, not both in turn. A redirect
 * still wins; the page check it makes unneeded is left to finish unread.
 *
 * With Cache Components the catch-all starts its response before it can call
 * notFound(), so the 404 page it renders would go out as a 200. The status is
 * set here instead; the request is rewritten to itself, so the page still
 * renders the catch-all's not-found.tsx at the address the visitor asked for.
 *
 * In the SDK this would be an option of createP1Middleware.
 */
export function withMissingPage404(middleware: Proxy): Proxy {
  return async function proxy(request) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    // Started before the middleware runs; isMissing never rejects.
    const missing = NOT_A_PAGE.test(pathname) ? Promise.resolve(false) : isMissing(pathname);

    const response = await middleware(request);
    if (response.headers.has("location")) return response;

    if (await missing) return NextResponse.rewrite(url, { status: 404 });
    return response;
  };
}
