import { createP1Middleware } from "@pantheon-systems/p1-next-sdk/server";

const p1Middleware = createP1Middleware({
  cssBaseUrl: process.env.NEXT_PUBLIC_CSS_BASE_URL,
  apiToken: process.env.CSS_API_KEY ?? "",
  siteId: process.env.NEXT_PUBLIC_CSS_SITE_ID ?? "",
});

/**
 * Times the P1 middleware (its P1 redirect lookup) on every request that
 * reaches the server: a Server-Timing header for spot checks, and one JSON log
 * line for aggregating real traffic. Temporary, for measurement.
 */
export async function proxy(request: Request) {
  const start = performance.now();
  const response = await p1Middleware(request);
  const ms = Math.round((performance.now() - start) * 10) / 10;

  response.headers.append("Server-Timing", `p1-redirect;dur=${ms}`);
  console.log(
    JSON.stringify({
      evt: "p1_redirect",
      ms,
      path: new URL(request.url).pathname,
      redirected: response.headers.has("location"),
    }),
  );
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
