# move-to-SDK

Code that is not specific to this site, kept apart until it can move into
`@pantheon-systems/p1-next-sdk`. Nothing here imports from the site; the site
imports from here, and hands in what is its own (see `cachePublishedPage`).

| File | What it would become in the SDK |
|---|---|
| `p1-tags.ts` | The cache tags for P1 content, and what a publish clears. |
| `cached-published-page.tsx` | `createPublishedPage`'s pipeline, cached with `use cache` and tagged per path. |
| `published-path-list.ts` | Part of `createPublishedPage`: every published path from one P1 call, cached, so a page check needs no P1 call per path. |
| `path-exists-route.ts` | An action of `createP1Handler`: whether P1 has a page at a path, from the cache. |
| `missing-page-404.ts` | An option of `createP1Middleware`: a real 404 status for a path with no published page. |
| `publish-revalidation.ts` | What `createP1Handler`'s publish and revalidate do: clear the cache tags. |

What stays in the site is only what Next.js needs to find in `app/` or a
proxy file (a route file, the proxy's `config.matcher`, which must be a literal)
and the one call that hands the site's own pipeline over (`cachePublishedPage`
in app/published-pages.tsx).
