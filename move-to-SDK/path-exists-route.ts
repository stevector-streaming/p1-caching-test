import { publishedStatus } from "./cached-published-page";

/** Where the site mounts pathExistsRoute; missing-page-404.ts asks here. */
export const PATH_EXISTS_ROUTE = "/api/p1-path-exists";

/**
 * Whether P1 has a page at a path, for the proxy. The proxy cannot read Next's
 * cache itself (`use cache` has no effect there), so it asks here: the answer
 * comes from the same tagged `use cache` read the page uses, so a publish that
 * clears one clears the other. 404 only for "missing"; an outage is not a 404.
 *
 * In the SDK this would be one more action of createP1Handler, under /p1/api.
 */
export async function pathExistsRoute(request: Request): Promise<Response> {
  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!path.startsWith("/")) return new Response(null, { status: 400 });
  return new Response(null, { status: (await publishedStatus(path)) === "missing" ? 404 : 200 });
}
