export type PagefindResultData = {
  url: string;
  meta: { title?: string };
  excerpt: string;
};

export type PagefindResult = {
  id: string;
  data: () => Promise<PagefindResultData>;
};

export type Pagefind = {
  options: (options: { baseUrl?: string }) => Promise<void> | void;
  init: () => Promise<void>;
  search: (query: string) => Promise<{ results: PagefindResult[] }>;
  debouncedSearch: (query: string, options?: object, wait?: number) => Promise<{ results: PagefindResult[] } | null>;
};

export async function loadPagefind(url: string): Promise<Pagefind> {
  return (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)) as Pagefind;
}
