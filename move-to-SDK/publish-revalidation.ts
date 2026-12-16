import type { createP1Handler } from "@pantheon-systems/p1-next-sdk/server";
import { revalidateP1Publish } from "./p1-tags";

type P1Handler = ReturnType<typeof createP1Handler>;
type RouteContext = { params: Promise<{ p1?: string[] }> };

/**
 * The SDK's API handler, plus the cache tags a publish affects. The SDK
 * revalidates the published route, but pages are cached by tag in `use cache`
 * functions (cached-published-page.tsx), which only revalidateTag clears.
 *
 * In the SDK this would be what createP1Handler's publish and revalidate do.
 */
export function withPublishRevalidation(handler: P1Handler) {
  async function POST(request: Request, context: RouteContext) {
    const body = request.clone();
    const response = await handler.POST(request, context);
    const { p1 = [] } = await context.params;
    if (response.ok && (p1.includes("publish") || p1.includes("revalidate"))) {
      const path = (await body.json().catch(() => null))?.path;
      if (typeof path === "string") revalidateP1Publish(path === "" || path.startsWith("/") ? path : `/${path}`);
    }
    return response;
  }
  return { GET: handler.GET, POST, DELETE: handler.DELETE };
}
