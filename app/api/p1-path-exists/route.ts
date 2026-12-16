import { publishedStatus } from "../../../lib/p1-cache";

/**
 * Whether P1 has a page at a path, for proxy.ts. The proxy cannot read Next's
 * cache itself, so it asks here: the answer comes from the same tagged `use
 * cache` read the page uses, so a publish that clears one clears the other.
 * 404 only for "missing"; an outage is not a 404.
 */
export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!path.startsWith("/")) return new Response(null, { status: 400 });
  return new Response(null, { status: (await publishedStatus(path)) === "missing" ? 404 : 200 });
}
