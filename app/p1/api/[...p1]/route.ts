import { createP1Handler } from "@pantheon-systems/p1-next-sdk/server";
import { revalidateP1Publish } from "../../../../lib/p1-tags";
import config from "../../../../puck.config";
import { REMOTE_DATASOURCE_FETCHERS } from "../../../../lib/remote-datasource-fetchers";
import { REMOTE_DATASOURCE_REGISTRY } from "../../../../lib/remote-datasources";

const handler = createP1Handler({
  config,
  p1BaseUrl: process.env.NEXT_PUBLIC_CSS_BASE_URL,
  p1ApiKey: process.env.CSS_API_KEY,
  p1SiteId: process.env.NEXT_PUBLIC_CSS_SITE_ID,
  p1BranchId: process.env.NEXT_PUBLIC_CSS_BRANCH_ID,
  builtinFetchers: REMOTE_DATASOURCE_FETCHERS,
  builtinDatasourceRegistry: REMOTE_DATASOURCE_REGISTRY,
});

type RouteContext = { params: Promise<{ p1?: string[] }> };

export const { GET, DELETE } = handler;

/**
 * The SDK's handler, then the cache tags a publish affects. The SDK
 * revalidates the published route, but the pages are cached by tag in `use
 * cache` functions (lib/p1-cache.tsx), which only revalidateTag clears.
 */
export async function POST(request: Request, context: RouteContext) {
  const body = request.clone();
  const response = await handler.POST(request, context);
  const { p1 = [] } = await context.params;
  if (response.ok && (p1.includes("publish") || p1.includes("revalidate"))) {
    const path = (await body.json().catch(() => null))?.path;
    if (typeof path === "string") revalidateP1Publish(path === "" || path.startsWith("/") ? path : `/${path}`);
  }
  return response;
}
