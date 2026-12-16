import { createP1Middleware } from "@pantheon-systems/p1-next-sdk/server";
import { withMissingPage404 } from "./move-to-SDK/missing-page-404";

const p1Middleware = createP1Middleware({
  cssBaseUrl: process.env.NEXT_PUBLIC_CSS_BASE_URL,
  apiToken: process.env.CSS_API_KEY ?? "",
  siteId: process.env.NEXT_PUBLIC_CSS_SITE_ID ?? "",
});

/** P1 dashboard redirects, then a real 404 for a path with no published page. */
export const proxy = withMissingPage404(p1Middleware);

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
