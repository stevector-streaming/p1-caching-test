"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { safeUrl } from "@/lib/safe-url";
import { editorSiteId, renderSearchBaseUrl, renderSiteId, resultsPageHref } from "@/lib/search";
import { useSearchGate } from "@/lib/search-client";
import "./search-box.css";

export interface SearchBoxProps {
  siteId: string;
  searchBaseUrl?: string;
  resultsPage: string;
  placeholder: string;
  editing?: boolean;
}

type Option = { url: string; title: string };

const MIN_CHARS = 2;
const MAX_OPTIONS = 5;

/** A site search box: a dropdown of the best matching pages as you type, and Enter opens the results page. */
export function SearchBox({ siteId, searchBaseUrl, resultsPage, placeholder = "Search", editing = false }: SearchBoxProps) {
  const gate = useSearchGate({
    // Content saved before it had search stores no Site id, so it uses this Site's own.
    siteId: renderSiteId(siteId) || renderSiteId(editorSiteId().trim().toLowerCase()),
    searchBaseUrl: renderSearchBaseUrl(searchBaseUrl),
    editing,
  });
  const id = useId();
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;
  const [options, setOptions] = useState<Option[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [empty, setEmpty] = useState(false);
  const latest = useRef(0);

  if (!editing && gate.state !== "ready") return <></>;

  const action = resultsPageHref(resultsPage);

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const search = async (query: string) => {
    const ticket = ++latest.current;
    if (editing || gate.state !== "ready" || query.trim().length < MIN_CHARS) {
      setOptions([]);
      setEmpty(false);
      close();
      return;
    }
    try {
      const response = await gate.pagefind.debouncedSearch(query);
      if (response === null || ticket !== latest.current) return;
      const found = await Promise.all(response.results.slice(0, MAX_OPTIONS).map((result) => result.data()));
      if (ticket !== latest.current) return;
      const next = found.map((data) => ({ url: data.url, title: data.meta.title || data.url }));
      setOptions(next);
      setEmpty(next.length === 0);
      setActive(-1);
      setOpen(next.length > 0);
    } catch {
      if (ticket === latest.current) {
        setOptions([]);
        setEmpty(false);
        close();
      }
    }
  };

  const go = (url: string) => {
    const target = safeUrl(url);
    if (target) window.location.assign(target);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (editing) {
      if (event.key === "Enter") event.preventDefault();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (options.length === 0) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setOpen(true);
      setActive((current) => (current === -1 && step === -1 ? options.length - 1 : (current + step + options.length) % options.length));
    } else if (event.key === "Escape") {
      if (open) event.preventDefault();
      close();
    } else if (event.key === "Enter") {
      const chosen = open ? options[active] : undefined;
      if (chosen) {
        event.preventDefault();
        go(chosen.url);
      } else if (!action) {
        event.preventDefault();
      }
    }
  };

  return (
    <div className="p1-search-box">
      <form className="p1-search-box__form" method="get" action={action || undefined} role="search">
        <label className="p1-search-box__label" htmlFor={`${id}-input`}>
          Search this site
        </label>
        <input
          id={`${id}-input`}
          className="p1-search-box__input"
          type="search"
          name="q"
          placeholder={placeholder}
          autoComplete="off"
          readOnly={editing}
          role="combobox"
          aria-expanded={open}
          aria-controls={editing ? undefined : listId}
          aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
          aria-autocomplete="list"
          onChange={(event) => void search(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={close}
        />
        {!editing && (
          <ul id={listId} className="p1-search-box__list" role="listbox" hidden={!open}>
            {options.map((option, index) => (
              <li
                key={option.url}
                id={optionId(index)}
                className="p1-search-box__option"
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => go(option.url)}
              >
                <span className="p1-search-box__option-title">{option.title}</span>
                <span className="p1-search-box__option-path">{option.url}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="p1-search-box__status" role="status" aria-live="polite">
          {empty ? "No results" : ""}
        </p>
      </form>
    </div>
  );
}
