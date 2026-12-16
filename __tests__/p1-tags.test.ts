import { beforeEach, describe, expect, it, vi } from "vitest";

const { revalidateTag } = vi.hoisted(() => ({ revalidateTag: vi.fn() }));
vi.mock("next/cache", () => ({ revalidateTag }));

import { P1_PAGES_TAG, p1PathTag, revalidateP1Publish } from "../move-to-SDK/p1-tags";

const cleared = () => revalidateTag.mock.calls.map(([tag]) => tag);

describe("revalidateP1Publish", () => {
  beforeEach(() => revalidateTag.mockClear());

  it("clears the page's own tag, expiring it at once", () => {
    revalidateP1Publish("/about");
    expect(cleared()).toEqual([p1PathTag("/about")]);
    expect(revalidateTag.mock.calls[0][1]).toEqual({ expire: 0 });
  });

  it("clears every page when a route template publishes", () => {
    revalidateP1Publish("/blog/:slug");
    expect(cleared()).toContain(P1_PAGES_TAG);
  });
});
