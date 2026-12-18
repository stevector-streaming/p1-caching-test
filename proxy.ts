import { createP1Middleware } from "@pantheon-systems/p1-next-sdk/server";
import { withMissingPage404 } from "./move-to-SDK/missing-page-404";
import { PATH_EXISTS_ROUTE } from "./move-to-SDK/path-exists-route";

const p1Middleware = createP1Middleware({
  cssBaseUrl: process.env.NEXT_PUBLIC_CSS_BASE_URL,
  apiToken: process.env.CSS_API_KEY ?? "",
  siteId: process.env.NEXT_PUBLIC_CSS_SITE_ID ?? "",
});

/**
 * Time spent in the P1 middleware (its P1 redirect lookup), per request.
 * withMissingPage404 hands the middleware the same Request it was given, so
 * the proxy below can read it back.
 */
const redirectMs = new WeakMap<Request, number>();

async function timedP1Middleware(request: Request) {
  const start = performance.now();
  try {
    return await p1Middleware(request);
  } finally {
    redirectMs.set(request, performance.now() - start);
  }
}

/** P1 dashboard redirects, then a real 404 for a path with no published page. */
const p1Proxy = withMissingPage404(timedP1Middleware);

const round = (ms: number) => Math.round(ms * 10) / 10;

/**
 * Times the proxy on every request that reaches the server: a Server-Timing
 * header for spot checks, and one JSON log line for aggregating real traffic.
 * `p1-redirect` matches main's. The page check (a self-request asking whether
 * a page exists) runs alongside it, so its own length is not visible here:
 * `p1-path-check-wait` is how long the proxy kept waiting on it after the
 * redirect lookup finished (about 0 when it was faster, or skipped).
 * Temporary, for measurement.
 */
export async function proxy(request: Request) {
  const start = performance.now();
  const response = await p1Proxy(request);
  const total = performance.now() - start;
  const redirect = redirectMs.get(request) ?? 0;
  const pathCheckWait = Math.max(0, total - redirect);

  response.headers.append(
    "Server-Timing",
    `p1-redirect;dur=${round(redirect)}, p1-path-check-wait;dur=${round(pathCheckWait)}, p1-proxy;dur=${round(total)}`,
  );

  const path = new URL(request.url).pathname;
  // The path check's own self-request passes through here too: not a visitor.
  if (path !== PATH_EXISTS_ROUTE) {
    console.log(
      JSON.stringify({
        evt: "p1_proxy",
        redirectMs: round(redirect),
        pathCheckWaitMs: round(pathCheckWait),
        totalMs: round(total),
        path,
        status: response.status,
        redirected: response.headers.has("location"),
      }),
    );
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
