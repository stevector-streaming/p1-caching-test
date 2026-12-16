import { NextResponse } from "next/server";
import { createP1Middleware } from "@pantheon-systems/p1-next-sdk/server";

const p1Middleware = createP1Middleware({
  cssBaseUrl: process.env.NEXT_PUBLIC_CSS_BASE_URL,
  apiToken: process.env.CSS_API_KEY ?? "",
  siteId: process.env.NEXT_PUBLIC_CSS_SITE_ID ?? "",
});

/**
 * Paths the catch-all never serves: the home page (never missing; it has a
 * fallback), routes of their own, and files.
 */
const NOT_A_PAGE = /^\/($|api\/|_next\/|p1(\/|$))|\.[a-z0-9]+$/i;

/** Where this container listens, for the one request it makes to itself. */
const SELF = `http://127.0.0.1:${process.env.PORT ?? 3000}`;

async function isMissing(pathname: string): Promise<boolean> {
  try {
    const res = await fetch(`${SELF}/api/p1-path-exists?path=${encodeURIComponent(pathname)}`);
    return res.status === 404;
  } catch (error) {
    // An outage is not a 404: it would deindex a page over a blip.
    console.warn("[proxy] path check skipped:", error instanceof Error ? error.message : error);
    return false;
  }
}

/**
 * P1 dashboard redirects, then a real 404 for a path with no published page.
 *
 * With Cache Components the catch-all starts its response before it can call
 * notFound(), so the 404 page it renders would go out as a 200. The status is
 * set here instead; the request is rewritten to itself, so the page still
 * renders app/[[...puckPath]]/not-found.tsx at the address the visitor asked for.
 */
export async function proxy(request: Request) {
  const response = await p1Middleware(request);
  if (response.headers.has("location")) return response;

  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  if (!NOT_A_PAGE.test(pathname) && (await isMissing(pathname))) {
    return NextResponse.rewrite(url, { status: 404 });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
