"use client";

import { useEffect, useRef, useState } from "react";
import { Section } from "@/lib/section";
import { safeUrl } from "@/lib/safe-url";
import { renderSearchBaseUrl, renderSiteId } from "@/lib/search";
import { Excerpt, useSearchGate } from "@/lib/search-client";
import type { PagefindResult } from "@/lib/pagefind";
import "./search-results.css";

export interface SearchResultsProps {
  siteId: string;
  searchBaseUrl?: string;
  loadMoreLabel: string;
  unavailableText: string;
  emptyHeading: string;
  emptyBody: string;
  puck?: { isEditing?: boolean };
}

type Row = { url: string; title: string; excerpt: string };
type Found = { query: string; all: PagefindResult[]; rows: Row[]; failed?: boolean; moreFailed?: boolean };

const PAGE = 5;

const loadRows = (results: PagefindResult[]): Promise<Row[]> =>
  Promise.all(
    results.map(async (result) => {
      const data = await result.data();
      return { url: data.url, title: data.meta.title || data.url, excerpt: data.excerpt };
    }),
  );

const countLine = (total: number, query: string) => `${total} ${total === 1 ? "result" : "results"} for "${query}"`;

const PREVIEW_EXCERPT = "A sample excerpt with a <mark>highlighted</mark> word.";

function ResultRow({ row }: { row: Row }) {
  const href = safeUrl(row.url);
  return (
    <li className="p1-search-results__item">
      {href ? (
        <a className="p1-search-results__title" href={href}>{row.title}</a>
      ) : (
        <span className="p1-search-results__title">{row.title}</span>
      )}
      <p className="p1-search-results__excerpt"><Excerpt excerpt={row.excerpt} /></p>
      <p className="p1-search-results__path">{row.url}</p>
    </li>
  );
}

export function SearchResultsRender({
  siteId,
  searchBaseUrl,
  loadMoreLabel,
  unavailableText,
  emptyHeading,
  emptyBody,
  puck,
}: SearchResultsProps) {
  const editing = Boolean(puck?.isEditing);
  const [query, setQuery] = useState("");
  const gate = useSearchGate({
    siteId: renderSiteId(siteId),
    searchBaseUrl: renderSearchBaseUrl(searchBaseUrl),
    editing: editing || !query,
  });
  const [found, setFound] = useState<Found | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const moreFailedRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const read = () => setQuery((new URLSearchParams(window.location.search).get("q") ?? "").trim());
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  useEffect(() => {
    setFound(null);
    if (gate.state !== "ready" || !query) return;
    let cancelled = false;
    (async () => {
      const search = await gate.pagefind.search(query);
      const rows = await loadRows(search.results.slice(0, PAGE));
      if (!cancelled) setFound({ query, all: search.results, rows });
    })().catch(() => {
      if (!cancelled) setFound({ query, all: [], rows: [], failed: true });
    });
    return () => {
      cancelled = true;
    };
  }, [gate, query]);

  const moreFailed = Boolean(found?.moreFailed);
  useEffect(() => {
    if (!moreFailed) return;
    const active = document.activeElement;
    if (!active || active === document.body) moreFailedRef.current?.focus();
  }, [moreFailed]);

  const loadMore = async () => {
    if (!found || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await loadRows(found.all.slice(found.rows.length, found.rows.length + PAGE));
      setFound((current) => (current === found ? { ...found, rows: [...found.rows, ...next] } : current));
    } catch {
      setFound((current) => (current === found ? { ...found, moreFailed: true } : current));
    } finally {
      setLoadingMore(false);
    }
  };

  let content = null;
  if (editing) {
    content = (
      <>
        <p className="p1-search-results__count">{countLine(3, "example")}</p>
        <ul className="p1-search-results__list">
          {[0, 1, 2].map((i) => (
            <ResultRow key={i} row={{ url: "/path", title: "Page title", excerpt: PREVIEW_EXCERPT }} />
          ))}
        </ul>
      </>
    );
  } else if (query && (gate.state === "unavailable" || found?.failed)) {
    content = (
      <p className="p1-search-results__unavailable" role="status">
        {unavailableText}
      </p>
    );
  } else if (found && found.all.length === 0) {
    content = (
      <div className="p1-search-results__empty">
        <h2 className="p1-search-results__empty-heading">{emptyHeading}</h2>
        <p className="p1-search-results__empty-body">{emptyBody}</p>
      </div>
    );
  } else if (found) {
    content = (
      <>
        <p className="p1-search-results__count">{countLine(found.all.length, found.query)}</p>
        <ul className="p1-search-results__list">
          {found.rows.map((row, i) => (
            <ResultRow key={`${row.url}-${i}`} row={row} />
          ))}
        </ul>
        {found.moreFailed ? (
          <p ref={moreFailedRef} className="p1-search-results__unavailable" role="status" tabIndex={-1}>
            {unavailableText}
          </p>
        ) : (
          found.rows.length < found.all.length && (
            <button type="button" className="p1-search-results__more" disabled={loadingMore} onClick={loadMore}>
              {loadMoreLabel}
            </button>
          )
        )}
      </>
    );
  }

  const busy = !editing && Boolean(query) && (gate.state === "pending" || (gate.state === "ready" && !found));
  return (
    <div className="p1-search-results p1-block" aria-busy={busy}>
      {content && <Section>{content}</Section>}
    </div>
  );
}
