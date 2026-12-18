import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn(), revalidateTag: vi.fn() }));

import { createP1Proxy, redirectTarget } from "../move-to-SDK/p1-proxy";

const from = (url: string) => new URL(url);

describe("redirectTarget (as the SDK's middleware builds a redirect)", () => {
  it("resolves a relative destination against the request's origin", () => {
    expect(redirectTarget(from("https://site.test/old"), { destination: "/new", statusCode: 308 })).toEqual({
      url: "https://site.test/new",
      status: 308,
    });
  });

  it("keeps an absolute destination", () => {
    expect(redirectTarget(from("https://site.test/old"), { destination: "https://elsewhere.test/x", statusCode: 302 }))
      .toEqual({ url: "https://elsewhere.test/x", status: 302 });
  });

  it("carries the request's query over, unless the destination sets the same key", () => {
    const target = redirectTarget(from("https://site.test/old?a=1&b=2"), { destination: "/new?b=9", statusCode: 301 });
    const url = new URL(target!.url);
    expect(url.searchParams.get("a")).toBe("1");
    expect(url.searchParams.get("b")).toBe("9");
  });

  it("sends a status P1 should not send as 301", () => {
    expect(redirectTarget(from("https://site.test/old"), { destination: "/new", statusCode: 200 })?.status).toBe(301);
  });

  it("skips a protocol-relative destination, which the middleware could not parse either", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(redirectTarget(from("https://site.test/old"), { destination: "//elsewhere.test/x", statusCode: 301 })).toBeNull();
  });
});

describe("createP1Proxy", () => {
  afterEach(() => vi.unstubAllGlobals());

  const proxyAnswering = (resolution: unknown, ok = true) => {
    const fetch = vi.fn(async () => (ok ? Response.json(resolution) : new Response(null, { status: 500 })));
    vi.stubGlobal("fetch", fetch);
    return { proxy: createP1Proxy({ siteId: "site" }), fetch };
  };

  it("redirects where the resolve route says P1 has a redirect", async () => {
    const { proxy } = proxyAnswering({ redirect: { destination: "/new", statusCode: 307 } });
    const res = await proxy(new Request("https://site.test/old"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://site.test/new");
  });

  it("answers a missing page with a 404 rewrite to itself", async () => {
    const { proxy } = proxyAnswering({ page: "missing" });
    const res = await proxy(new Request("https://site.test/nope"));
    expect(res.status).toBe(404);
    expect(res.headers.get("x-middleware-rewrite")).toBe("https://site.test/nope");
  });

  it("lets a page that exists, or that P1 could not answer for, through", async () => {
    for (const page of ["ok", "unavailable"]) {
      const { proxy } = proxyAnswering({ page });
      const res = await proxy(new Request("https://site.test/about"));
      expect(res.headers.get("x-middleware-next")).toBe("1");
    }
  });

  it("lets the request through when the resolve route fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { proxy } = proxyAnswering(null, false);
    const res = await proxy(new Request("https://site.test/about"));
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("never looks up the editor, its API or Next's own paths", async () => {
    const { proxy, fetch } = proxyAnswering({ page: "missing" });
    for (const path of ["/p1", "/p1/edit", "/api/p1-resolve", "/_next/data/x"]) {
      await proxy(new Request(`https://site.test${path}`));
    }
    expect(fetch).not.toHaveBeenCalled();
  });
});
