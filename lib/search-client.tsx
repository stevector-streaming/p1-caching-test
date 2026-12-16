"use client";

import { Fragment, useEffect, useState, type ReactElement, type ReactNode } from "react";
import type { Pagefind } from "@/lib/pagefind";
import {
  editorSearchBaseUrl,
  entryUrl,
  fetchSearchStatus,
  openPagefind,
  pagefindUrl,
  renderSiteId,
  resultsPageHref,
  type SearchStatus,
} from "@/lib/search";

export type SearchGate = { state: "pending" } | { state: "ready"; pagefind: Pagefind } | { state: "unavailable" };

const PENDING: SearchGate = { state: "pending" };
const UNAVAILABLE: SearchGate = { state: "unavailable" };

async function openIndex(base: string, siteId: string): Promise<SearchGate> {
  const status = await fetchSearchStatus(base, siteId);
  if (status?.searchable !== true) return UNAVAILABLE;
  const pagefind = await openPagefind(`${pagefindUrl(base, siteId)}pagefind.js`);
  return { state: "ready", pagefind };
}

/** Checks that the Site's search index can be used and loads it. Does nothing while editing. */
export function useSearchGate({
  siteId,
  searchBaseUrl,
  editing,
}: {
  siteId: string;
  searchBaseUrl: string;
  editing: boolean;
}): SearchGate {
  const [opened, setOpened] = useState<{ siteId: string; searchBaseUrl: string; gate: SearchGate } | null>(null);
  const valid = renderSiteId(siteId) !== "";

  useEffect(() => {
    if (editing) {
      setOpened(null);
      return;
    }
    if (!valid) return;
    let cancelled = false;
    openIndex(searchBaseUrl, siteId)
      .catch(() => UNAVAILABLE)
      .then((gate) => {
        if (!cancelled) setOpened({ siteId, searchBaseUrl, gate });
      });
    return () => {
      cancelled = true;
    };
  }, [editing, valid, siteId, searchBaseUrl]);

  if (editing) return PENDING;
  if (!valid) return UNAVAILABLE;
  return opened && opened.siteId === siteId && opened.searchBaseUrl === searchBaseUrl ? opened.gate : PENDING;
}

export type CustomFieldProps = {
  value: string | undefined;
  onChange: (value: string) => void;
  readOnly?: boolean;
  id?: string;
  name?: string;
  field?: { label?: string };
};

type Entry = { languages?: Record<string, { page_count?: number }> };

function useIndexInfo(siteId: string, base: string) {
  const [info, setInfo] = useState<{ status: SearchStatus | null; pages: string } | null>(null);
  const valid = renderSiteId(siteId) !== "";

  useEffect(() => {
    if (!valid) return;
    let cancelled = false;
    const readEntry = (): Promise<Entry | null> =>
      fetch(entryUrl(base, siteId))
        .then((res) => (res.ok ? (res.json() as Promise<Entry>) : null))
        .catch(() => null);
    Promise.all([fetchSearchStatus(base, siteId), readEntry()]).then(([status, entry]) => {
      if (cancelled) return;
      const languages = Object.entries(entry?.languages ?? {});
      const [only] = languages;
      const pages =
        languages.length === 1 && only
          ? `${only[1].page_count ?? 0} pages`
          : languages.map(([lang, { page_count }]) => `${lang} ${page_count ?? 0}`).join(" · ");
      setInfo({ status, pages });
    });
    return () => {
      cancelled = true;
    };
  }, [valid, siteId, base]);

  return valid ? info : null;
}

const dateOf = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" });
};

type Tone = "success" | "warning" | "neutral";

// Colours come from the PDS tokens the editor already loads; the literals only matter outside it.
const TONES: Record<Tone, { dot: string; fg: string; bg: string }> = {
  success: {
    dot: "var(--pds-color-status-success-fill, #4f8a10)",
    fg: "var(--pds-color-status-success-foreground, #2f5d0a)",
    bg: "var(--pds-color-status-success-background, #eef6e4)",
  },
  warning: {
    dot: "var(--pds-color-status-warning-fill, #d9822b)",
    fg: "var(--pds-color-status-warning-foreground, #9a4f0b)",
    bg: "var(--pds-color-status-warning-background, #fdf2e4)",
  },
  neutral: {
    dot: "var(--pds-color-status-neutral-indicator, #6b6e73)",
    fg: "var(--pds-color-foreground-default-secondary, #6b6e73)",
    bg: "var(--pds-color-surface-default-secondary, #f4f4f4)",
  },
};

function indexState(status: SearchStatus | null): { tone: Tone; label: string } {
  if (!status) return { tone: "neutral", label: "Status unavailable" };
  if (status.searchable) return { tone: "success", label: "Searchable" };
  if (status.enabled) return { tone: "warning", label: "Not indexed yet" };
  return { tone: "neutral", label: "Search is off" };
}

/** Sidebar panel for the Site id field: whether this Site's search can be used, at a glance. */
export function SearchIndexField({ value, field }: CustomFieldProps): ReactElement {
  const base = editorSearchBaseUrl();
  const siteId = renderSiteId(value);
  const info = useIndexInfo(siteId, base);
  const state = info ? indexState(info.status) : null;
  const tone = state ? TONES[state.tone] : null;
  const details = info?.status
    ? [info.status.indexedAt ? `Indexed ${dateOf(info.status.indexedAt)}` : null, info.pages || null].filter(Boolean)
    : [];
  return (
    <div
      title="Search covers live pages only. Changes on a Workstream appear after they go live."
      style={{
        alignItems: "center",
        background: "var(--pds-color-surface-default-secondary, #f4f4f4)",
        border: "1px solid var(--pds-color-border-default-secondary, #e0e0e0)",
        borderRadius: "var(--pds-border-radius-m, 8px)",
        display: "flex",
        flexWrap: "wrap",
        gap: "4px 12px",
        justifyContent: "space-between",
        padding: "8px 12px",
      }}
    >
      <span style={{ fontWeight: 600 }}>{field?.label ?? "Search index"}</span>
      {state && tone ? (
        <span
          role="status"
          style={{
            alignItems: "center",
            background: tone.bg,
            borderRadius: 999,
            color: tone.fg,
            display: "inline-flex",
            fontSize: "0.8125rem",
            fontWeight: 600,
            gap: 6,
            padding: "2px 10px",
          }}
        >
          <span aria-hidden style={{ background: tone.dot, borderRadius: "50%", display: "inline-block", height: 8, width: 8 }} />
          {state.label}
        </span>
      ) : (
        <span style={{ color: TONES.neutral.fg, fontSize: "0.8125rem" }}>{siteId ? "Checking…" : "No site set"}</span>
      )}
      {details.length > 0 && (
        <span style={{ color: TONES.neutral.fg, fontSize: "0.8125rem", inlineSize: "100%" }}>{details.join(" · ")}</span>
      )}
    </div>
  );
}

/** Sidebar field for the page that shows search results. */
export function ResultsPageField({ value, onChange, readOnly, id, name, field }: CustomFieldProps): ReactElement {
  const inputId = id ?? "results-page";
  const warningId = `${inputId}-warning`;
  const warning = !resultsPageHref(value)
    ? !value
      ? "Pressing Enter does nothing until you set a Results page."
      : typeof value === "string" && value.includes("?")
        ? "Pressing Enter does nothing: the Results page can't include a query (the part after ?)."
        : "Pressing Enter does nothing: the Results page must be a path on this site, like /search."
    : null;
  return (
    <div>
      {field?.label && (
        <label htmlFor={inputId} style={{ display: "block", fontWeight: 600, marginBlockEnd: 8 }}>
          {field.label}
        </label>
      )}
      <input
        id={inputId}
        name={name}
        type="text"
        placeholder="/search"
        value={value ?? ""}
        readOnly={readOnly}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={warning ? warningId : undefined}
        // The editor gives raw inputs no border or padding, so without this the field is invisible.
        style={{
          background: "var(--puck-color-white, #fff)",
          border: "1px solid var(--puck-color-grey-09, #c3c3c3)",
          borderRadius: 8,
          boxSizing: "border-box",
          color: "inherit",
          font: "inherit",
          inlineSize: "100%",
          padding: "12px 15px",
        }}
      />
      {warning && <p id={warningId}>{warning}</p>}
    </div>
  );
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#x27;": "'",
};

const decode = (text: string) => text.replace(/&(?:amp|lt|gt|quot|#39|#x27);/g, (entity) => ENTITIES[entity] ?? entity);

/** A result excerpt. Only `<mark>` is kept as an element; any other tag shows as text. */
export function Excerpt({ excerpt }: { excerpt: string }): ReactElement {
  const nodes: ReactNode[] = [];
  let marked = false;
  excerpt.split(/(<\/?mark>)/).forEach((part, index) => {
    if (part === "<mark>") marked = true;
    else if (part === "</mark>") marked = false;
    else if (part) {
      const text = decode(part);
      nodes.push(marked ? <mark key={index}>{text}</mark> : <Fragment key={index}>{text}</Fragment>);
    }
  });
  return <>{nodes}</>;
}
