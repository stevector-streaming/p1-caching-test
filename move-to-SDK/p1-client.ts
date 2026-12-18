import { P1ContentClient } from "@pantheon-systems/css-client/content";

/**
 * A P1 content client for the site's public reads, from the same environment
 * the SDK reads.
 *
 * `workstream`: send the Workstream (NEXT_PUBLIC_CSS_BRANCH_ID, else main), as
 * the SDK's page reads do. Its redirect lookup sends none, so leave it off there
 * to read redirects the same way.
 */
export function p1Client({ workstream }: { workstream: boolean }): P1ContentClient {
  return new P1ContentClient({
    baseUrl: process.env.NEXT_PUBLIC_CSS_BASE_URL,
    apiToken: process.env.CSS_API_KEY ?? "",
    siteId: process.env.NEXT_PUBLIC_CSS_SITE_ID ?? "",
    branchId: workstream ? (process.env.NEXT_PUBLIC_CSS_BRANCH_ID ?? "main") : undefined,
    clientId: "p1-public-read",
  });
}
