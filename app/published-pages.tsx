/**
 * The app's published-page route, built once and shared by the route and its
 * layout.
 *
 * One instance on purpose: the factory memoizes per-request work (the CCR query
 * fetchers), and the route and its layout should share that rather than each
 * building their own.
 */

import { createPublishedPage } from "@pantheon-systems/p1-next-sdk/server";
import { cachePublishedPage } from "../move-to-SDK/cached-published-page";
import { REMOTE_DATASOURCE_FETCHERS } from "../lib/remote-datasource-fetchers";
import { ContentUnavailable } from "../components/content-unavailable";
import { Client } from "./[[...puckPath]]/client";
import { WelcomeBlock } from "./welcome-block";

export const published = createPublishedPage({
  Client,
  Unavailable: ContentUnavailable,
  Fallback: WelcomeBlock,
  fetchers: REMOTE_DATASOURCE_FETCHERS,
  titles: { home: "P1 Starter Kit" },
});

/** The same pipeline, cached and tagged per path: what the routes render. */
export const cached = cachePublishedPage(published);
