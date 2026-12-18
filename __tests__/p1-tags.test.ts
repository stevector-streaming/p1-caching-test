import { beforeEach, describe, expect, it, vi } from "vitest";

const { revalidateTag } = vi.hoisted(() => ({ revalidateTag: vi.fn() }));
vi.mock("next/cache", () => ({ revalidateTag }));

import { P1_PAGES_TAG, P1_PATH_LIST_TAG, P1_REDIRECTS_TAG, p1PathTag, revalidateP1Publish } from "../move-to-SDK/p1-tags";

const cleared = () => revalidateTag.mock.calls.map(([tag]) => tag);

describe("revalidateP1Publish", () => {
  beforeEach(() => revalidateTag.mockClear());

  it("clears the page's own tag, the path list and the redirects, expiring them at once", () => {
    revalidateP1Publish("/about");
    expect(cleared()).toEqual([p1PathTag("/about"), P1_PATH_LIST_TAG, P1_REDIRECTS_TAG]);
    for (const [, profile] of revalidateTag.mock.calls) expect(profile).toEqual({ expire: 0 });
  });

  it("clears every page when a route template publishes", () => {
    revalidateP1Publish("/blog/:slug");
    expect(cleared()).toContain(P1_PAGES_TAG);
  });
});
