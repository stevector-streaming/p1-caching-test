import { loadPagefind, type Pagefind } from "@/lib/pagefind";
import { safeUrl } from "@/lib/safe-url";

export const DEFAULT_SEARCH_BASE_URL = "https://pantheon-files.com";

export type SearchStatus = {
  enabled: boolean;
  indexedAt: string | null;
  searchable: boolean;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const trimSlash = (url: string) => url.replace(/\/+$/, "");

export function editorSiteId(): string {
  return process.env.NEXT_PUBLIC_CSS_SITE_ID || "";
}

/** Origin that search is served from while editing. */
export function editorSearchBaseUrl(): string {
  return trimSlash(process.env.NEXT_PUBLIC_SEARCH_BASE_URL || DEFAULT_SEARCH_BASE_URL);
}

/**
 * The origin a published page loads search from. The env override wins. Otherwise a stored value is used only
 * when its origin is the default search origin over https, because this URL becomes a script source; anything
 * else falls back to the default.
 */
export function renderSearchBaseUrl(stored: unknown): string {
  const override = process.env.NEXT_PUBLIC_SEARCH_BASE_URL;
  if (override) return trimSlash(override);
  if (typeof stored !== "string") return DEFAULT_SEARCH_BASE_URL;
  let url: URL;
  try {
    url = new URL(stored);
  } catch {
    return DEFAULT_SEARCH_BASE_URL;
  }
  const isDefault = url.protocol === "https:" && url.origin === new URL(DEFAULT_SEARCH_BASE_URL).origin;
  return isDefault ? trimSlash(url.origin) : DEFAULT_SEARCH_BASE_URL;
}

export function renderSiteId(stored: unknown): string {
  return typeof stored === "string" && UUID.test(stored) ? stored : "";
}

/**
 * The Results page as a form action: a path on this site, or "" when the value is not one.
 * A query string is refused too, since a GET form replaces the action's query with its fields; a fragment is kept.
 */
export function resultsPageHref(value: unknown): string {
  const path = typeof value === "string" ? value.trim() : "";
  if (/\s/.test(path) || [...path].some((char) => char <= "\u001f" || char === "\u007f")) return "";
  return /^\/(?![/\\])[^?]*$/.test(path) ? safeUrl(path) : "";
}

export const statusUrl = (base: string, siteId: string) => `${trimSlash(base)}/search/sites/${siteId}/status`;

export const pagefindUrl = (base: string, siteId: string) => `${trimSlash(base)}/search/sites/${siteId}/pagefind/`;

export const entryUrl = (base: string, siteId: string) => `${pagefindUrl(base, siteId)}pagefind-entry.json`;

const statuses = new Map<string, Promise<SearchStatus | null>>();
const indexes = new Map<string, Promise<Pagefind>>();

export function resetSearchStatusCache(): void {
  statuses.clear();
  indexes.clear();
}

/** The Site's search index, loaded and initialised. One load per URL; a failure is not kept. */
export function openPagefind(url: string): Promise<Pagefind> {
  let pending = indexes.get(url);
  if (!pending) {
    const load: Promise<Pagefind> = (async () => {
      const pagefind = await loadPagefind(url);
      await pagefind.options({ baseUrl: "/" });
      await pagefind.init();
      return pagefind;
    })();
    pending = load;
    indexes.set(url, pending);
    load.catch(() => {
      if (indexes.get(url) === load) indexes.delete(url);
    });
  }
  return pending;
}

/** The Site's search status, or null when it cannot be read. One request per URL; a failure is not kept. */
export function fetchSearchStatus(base: string, siteId: string): Promise<SearchStatus | null> {
  const url = statusUrl(base, siteId);
  let pending = statuses.get(url);
  if (!pending) {
    const request: Promise<SearchStatus | null> = fetch(url)
      .then((res) => (res.ok ? (res.json() as Promise<SearchStatus>) : null))
      .catch(() => null)
      .then((status) => {
        if (status === null && statuses.get(url) === request) statuses.delete(url);
        return status;
      });
    pending = request;
    statuses.set(url, pending);
  }
  return pending;
}

type SearchProps = { siteId?: string; searchBaseUrl?: string };

/** `resolveData` for search blocks: keeps the stored Site id and base URL current. */
export function resolveSearchData(
  data: { props: SearchProps },
  _params: { trigger?: string } | undefined,
): { props: SearchProps } {
  const props: SearchProps = {};
  const siteId = renderSiteId(editorSiteId().trim().toLowerCase());
  const searchBaseUrl = editorSearchBaseUrl();
  if (siteId && data.props.siteId !== siteId) props.siteId = siteId;
  if (searchBaseUrl && data.props.searchBaseUrl !== searchBaseUrl) props.searchBaseUrl = searchBaseUrl;
  return { props };
}
