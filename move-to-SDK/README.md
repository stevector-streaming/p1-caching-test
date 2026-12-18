# move-to-SDK

Code that is not specific to this site, kept apart until it can move into
`@pantheon-systems/p1-next-sdk`. Nothing here imports from the site; the site
imports from here, and hands in what is its own (see `cachePublishedPage`).

| File | What it would become in the SDK |
|---|---|
| `p1-tags.ts` | The cache tags for P1 content, and what a publish clears. |
| `cached-published-page.tsx` | `createPublishedPage`'s pipeline, cached with `use cache` and tagged per path. |
| `published-path-list.ts` | Part of `createPublishedPage`: every published path from one P1 call, cached, so a page check needs no P1 call per path. |
| `cached-redirect.ts` | `createP1Middleware`'s redirect lookup, cached per path. |
| `resolve-route.ts` | An action of `createP1Handler`: a path's redirect, else whether P1 has a page there, from the cache. |
| `p1-proxy.ts` | What `createP1Middleware` does: P1's redirects and a real 404 for a path with no published page, from one cached lookup instead of a P1 call per request. |
| `p1-client.ts` | The P1 content client those reads share. |
| `html-shell.tsx`, `html-shell.css` | The document every P1 site layout and the editor render through, with its body reset kept out of Puck's canvas iframe. |
| `publish-revalidation.ts` | What `createP1Handler`'s publish and revalidate do: clear the cache tags. |

What stays in the site is only what Next.js needs to find in `app/` or a
proxy file (a route file, the proxy's `config.matcher`, which must be a literal)
and the one call that hands the site's own pipeline over (`cachePublishedPage`
in app/published-pages.tsx).
