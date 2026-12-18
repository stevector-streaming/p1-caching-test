import { createP1Proxy } from "./move-to-SDK/p1-proxy";
import { RESOLVE_ROUTE } from "./move-to-SDK/resolve-route";

/** P1 dashboard redirects, then a real 404 for a path with no published page. */
const p1Proxy = createP1Proxy({ siteId: process.env.NEXT_PUBLIC_CSS_SITE_ID ?? "" });

const round = (ms: number) => Math.round(ms * 10) / 10;

/**
 * Times the proxy on every request that reaches the server: a Server-Timing
 * header for spot checks, and one JSON log line for aggregating real traffic.
 * `p1-proxy` is the whole proxy; `p1-redirect` and `p1-page` come from the
 * resolve route and time its two cached reads (`p1-page`'s desc says whether
 * the path list or the per-path read answered). Temporary, for measurement.
 */
export async function proxy(request: Request) {
  const path = new URL(request.url).pathname;
  // The proxy's own request to the resolve route passes through here too. Left
  // alone: a Server-Timing set here would replace the route's own.
  if (path === RESOLVE_ROUTE) return p1Proxy(request);

  const start = performance.now();
  const response = await p1Proxy(request);
  const total = round(performance.now() - start);

  response.headers.append("Server-Timing", `p1-proxy;dur=${total}`);
  console.log(
    JSON.stringify({
      evt: "p1_proxy",
      totalMs: total,
      path,
      status: response.status,
      redirected: response.headers.has("location"),
    }),
  );
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
