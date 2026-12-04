// Typed client for the search API. In dev, Vite proxies /api/* to the backend and strips /api
// (see vite.config.ts), so '/api/items' reaches 'GET /items'.
// Adapt: endpoint paths and the types below. Type only the fields the UI uses.

export interface ItemSummary {
  id: number;
  title: string;
}

export interface SearchResult {
  items: ItemSummary[];
  total: number;
}

/** What the card shows. Nullable fields are data the backend may not have: never coerce to 0. */
export interface ItemDetail {
  id: number;
  title: string;
  subtitle: string | null;
  primary: { value: number; unit: string } | null;
  stats: { label: string; value: number | null; unit: string }[];
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText} for ${url}`);
  }
  return (await response.json()) as T;
}

export function searchItems(q: string, limit: number, signal?: AbortSignal): Promise<SearchResult> {
  const params = new URLSearchParams({ q, limit: String(limit) });
  return getJson<SearchResult>(`/api/items?${params.toString()}`, signal);
}

export function getItem(id: number, signal?: AbortSignal): Promise<ItemDetail> {
  return getJson<ItemDetail>(`/api/items/${id}`, signal);
}
