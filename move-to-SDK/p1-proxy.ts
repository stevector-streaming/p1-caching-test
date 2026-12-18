import { NextResponse } from "next/server";
import { RESOLVE_ROUTE, type Resolution } from "./resolve-route";
import type { P1Redirect } from "./cached-redirect";

type Proxy = (request: Request) => Promise<Response>;

/** Where this container listens, for the one request it makes to itself. */
const SELF = `http://127.0.0.1:${process.env.PORT ?? 3000}`;

/** What the SDK's middleware never looks up: the editor, its API, and Next. */
const EDITOR_ROUTE = "/p1";
const SKIP_PREFIXES = [`${EDITOR_ROUTE}/`, "/_next/", "/api/"];
const REDIRECT_STATUSES = [301, 302, 303, 307, 308];

/**
 * Where to send a request P1 redirects, as the SDK's middleware builds it: a
 * relative destination resolves against the request's origin, the request's
 * query parameters carry over unless the destination sets them, and a status
 * P1 should not send becomes 301. Null when the destination is not a URL.
 */
export function redirectTarget(requestUrl: URL, redirect: P1Redirect): { url: string; status: number } | null {
  try {
    const isAbsolute = /^(https?:)?\/\//.test(redirect.destination);
    const destination = new URL(isAbsolute ? redirect.destination : new URL(redirect.destination, requestUrl.origin));
    requestUrl.searchParams.forEach((value, key) => {
      if (!destination.searchParams.has(key)) destination.searchParams.set(key, value);
    });
    const status = REDIRECT_STATUSES.includes(redirect.statusCode) ? redirect.statusCode : 301;
    return { url: destination.toString(), status };
  } catch (error) {
    console.warn("[p1] redirect skipped:", error instanceof Error ? error.message : error);
    return null;
  }
}

async function resolve(pathname: string): Promise<{ resolution: Resolution; timing: string | null } | null> {
  try {
    const res = await fetch(`${SELF}${RESOLVE_ROUTE}?path=${encodeURIComponent(pathname)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { resolution: (await res.json()) as Resolution, timing: res.headers.get("server-timing") };
  } catch (error) {
    // An outage is not a 404 and not a redirect: the request goes on.
    console.warn("[p1] path resolve skipped:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** A redirect wins; a missing page is a 404; anything else goes on. */
function respond(url: URL, resolution: Resolution | null): NextResponse {
  if (!resolution) return NextResponse.next();
  if ("redirect" in resolution) {
    const target = redirectTarget(url, resolution.redirect);
    return target ? NextResponse.redirect(target.url, target.status) : NextResponse.next();
  }
  if (resolution.page === "missing") return NextResponse.rewrite(url, { status: 404 });
  return NextResponse.next();
}

/**
 * The proxy for a P1 site, in place of the SDK's createP1Middleware: P1's
 * redirects, then a real 404 for a path with no published page, both answered
 * by one request to RESOLVE_ROUTE, which reads them from Next's cache. The
 * middleware asked P1 for redirects on every request; this asks P1 only when
 * the cache has no answer.
 *
 * With Cache Components the catch-all starts its response before it can call
 * notFound(), so the 404 page it renders would go out as a 200. The status is
 * set here instead; the request is rewritten to itself, so the page still
 * renders at the address the visitor asked for.
 *
 * The resolve route's Server-Timing is passed on, for measuring.
 *
 * In the SDK this would be what createP1Middleware does.
 */
export function createP1Proxy({ siteId }: { siteId: string }): Proxy {
  return async function proxy(request) {
    const url = new URL(request.url);
    const { pathname } = url;
    if (!siteId.trim() || pathname === EDITOR_ROUTE || SKIP_PREFIXES.some((p) => pathname.startsWith(p))) {
      return NextResponse.next();
    }

    const resolved = await resolve(pathname);
    const response = respond(url, resolved?.resolution ?? null);
    if (resolved?.timing) response.headers.append("Server-Timing", resolved.timing);
    return response;
  };
}
