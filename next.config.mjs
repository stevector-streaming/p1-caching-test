import { createRequire } from "module";
const require = createRequire(import.meta.url);

export default {
  reactStrictMode: true,
  // No cacheHandler: on Pantheon the Next.js adapter injects the shared cache
  // handlers at build time, and setting one here makes it leave them out.
  // Cache Components: P1 reads are tagged `use cache` functions (lib/p1-cache.ts)
  // that a publish clears by tag. A response that has started streaming cannot
  // become a 404, so proxy.ts answers missing pages with a 404 itself.
  cacheComponents: true,
  partialPrefetching: false,
  experimental: {
    staleTimes: {
      dynamic: 0,
    },
  },
  transpilePackages: [
    "@pantheon-systems/css-client",
    "@pantheon-systems/puck-css",
    "@pantheon-systems/p1-next-sdk",
  ],
  turbopack: {},
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      yjs: require.resolve("yjs"),
    };
    return config;
  },
};
