import type { ComponentConfig } from "@puckeditor/core";
import { defineMeta } from "@/lib/define-meta";
import { resolveSearchData } from "@/lib/search";
import { SearchIndexField } from "@/lib/search-client";
import { SearchResultsRender, type SearchResultsProps } from "./search-results";
export type { SearchResultsProps };

export const SearchResultsBlock: ComponentConfig<SearchResultsProps> = {
  fields: {
    siteId: {
      type: "custom" as const,
      label: "Search index",
      render: ({ value, onChange, readOnly, id, name, field }) => (
        <SearchIndexField value={value ?? ""} onChange={onChange} readOnly={readOnly} id={id} name={name} field={field} />
      ),
      ai: { exclude: true },
    },
    loadMoreLabel: {
      type: "text" as const,
      label: "Load more label",
      ai: { instructions: "Label of the button that shows more results. 1-3 words. E.g. Load more." },
    },
    unavailableText: {
      type: "text" as const,
      label: "Unavailable text",
      ai: { instructions: "One short sentence shown when search cannot be used. E.g. Search isn't available right now." },
    },
    emptyHeading: {
      type: "text" as const,
      label: "No results heading",
      ai: { instructions: "Heading shown when nothing matched. Under 8 words." },
    },
    emptyBody: {
      type: "text" as const,
      label: "No results text",
      ai: { instructions: "One short sentence suggesting what to try when nothing matched." },
    },
  },
  defaultProps: {
    siteId: "",
    searchBaseUrl: "",
    loadMoreLabel: "Load more",
    unavailableText: "Search isn't available right now",
    emptyHeading: "Nothing matched that exactly.",
    emptyBody: "Try a different word, or check the spelling.",
  },
  resolveData: resolveSearchData,
  render: SearchResultsRender,
};

export const meta = defineMeta({
  title: "Search Results",
  description: "Results of a site search for the q in the page address, with the matching page titles, highlighted excerpts and a Load more button; use on the page a search form sends visitors to.",
  categories: ["content"],
  published: true,
  registryDependencies: ["@p1/tokens", "@p1/internal-section", "@p1/internal-safe-url", "@p1/internal-search"],
});
