import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn(), revalidateTag: vi.fn() }));

import { normalizePath, pathStatusFromList, type PathList } from "../move-to-SDK/published-path-list";

const list = (pages: string[], localized = false): PathList => {
  const normalized = pages.map(normalizePath);
  return { pages: normalized, templates: normalized.filter((p) => p.includes(":")), localized };
};

describe("normalizePath", () => {
  it("adds the leading slash P1's list leaves off and drops trailing ones", () => {
    expect(normalizePath("blog/blog-1")).toBe("/blog/blog-1");
    expect(normalizePath("/blog/")).toBe("/blog");
    expect(normalizePath("/")).toBe("/");
    expect(normalizePath("")).toBe("/");
  });
});

describe("pathStatusFromList", () => {
  const site = list(["/", "another-page", "blog", "blog/blog-1"]);

  it("finds a listed page, with or without a trailing slash", () => {
    expect(pathStatusFromList(site, "/blog/blog-1")).toBe("ok");
    expect(pathStatusFromList(site, "/blog/")).toBe("ok");
  });

  it("calls an unlisted path missing", () => {
    expect(pathStatusFromList(site, "/asdf")).toBe("missing");
    expect(pathStatusFromList(site, "/blog/blog-3")).toBe("missing");
  });

  it("never calls the home page missing", () => {
    expect(pathStatusFromList(list([]), "/")).toBe("ok");
  });

  it("calls P1's internal paths missing, as the per-path read does", () => {
    expect(pathStatusFromList(list(["_registry"]), "/_registry")).toBe("missing");
    expect(pathStatusFromList(list(["_redirects/x"]), "/_redirects/x")).toBe("missing");
  });

  it("leaves a path a collection template could serve to the per-path read", () => {
    const withTemplate = list(["blog", "blog/:slug"]);
    expect(pathStatusFromList(withTemplate, "/blog/anything")).toBe("unknown");
    expect(pathStatusFromList(withTemplate, "/blog/a/b")).toBe("missing");
    expect(pathStatusFromList(withTemplate, "/other")).toBe("missing");
  });

  it("leaves every miss on a localized site to the per-path read", () => {
    const localized = list(["about"], true);
    expect(pathStatusFromList(localized, "/about")).toBe("ok");
    expect(pathStatusFromList(localized, "/fr/about")).toBe("unknown");
  });
});
