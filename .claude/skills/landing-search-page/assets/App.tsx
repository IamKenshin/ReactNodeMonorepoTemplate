import { type FormEvent, useRef, useState } from 'react';
import { type ItemDetail, getItem, searchItems } from './api.ts';
import { ResultCard } from './ResultCard.tsx';
import './App.css';

// One union, so the UI can never show a stale card next to "Searching…" or an error.
type Result =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'found'; item: ItemDetail; total: number }
  | { status: 'empty'; query: string }
  | { status: 'error'; message: string };

// Adapt: mirror the backend's validation, so a query it would reject is never sent.
const MIN_QUERY_LENGTH = 2;
const MAX_QUERY_LENGTH = 100;

export function App() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<Result>({ status: 'idle' });
  const inFlight = useRef<AbortController | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = query.trim();
    if (q.length < MIN_QUERY_LENGTH) return;

    // A newer search replaces an older one still in flight.
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    setResult({ status: 'loading' });

    try {
      const { items, total } = await searchItems(q, 1, controller.signal);
      const top = items[0];
      if (!top) {
        setResult({ status: 'empty', query: q });
        return;
      }
      // Drop this second request if the search result already has everything the card shows.
      const item = await getItem(top.id, controller.signal);
      setResult({ status: 'found', item, total });
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error(error);
      setResult({ status: 'error', message: 'Something went wrong. Please try again.' });
    }
  }

  const canSubmit = query.trim().length >= MIN_QUERY_LENGTH && result.status !== 'loading';

  return (
    <>
      {/* No placeholder logo: the name as text until the user has a real one. */}
      <header className="topbar">
        <span className="brand">Product Name</span>
      </header>

      <main>
        <section className="hero">
          <h1>Look up anything</h1>
          <p className="tagline">One sentence on what users get and where the data comes from.</p>

          <form className="search" role="search" onSubmit={(e) => void handleSubmit(e)}>
            <label htmlFor="search-query" className="visually-hidden">
              Search
            </label>
            <input
              id="search-query"
              type="search"
              placeholder="Search, e.g. a concrete example"
              autoComplete="off"
              maxLength={MAX_QUERY_LENGTH}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit" disabled={!canSubmit}>
              Search
            </button>
          </form>
        </section>

        <section className="results" aria-live="polite">
          {result.status === 'loading' && <p className="status">Searching…</p>}
          {result.status === 'empty' && (
            <p className="status">Nothing matches “{result.query}”. Try another name.</p>
          )}
          {result.status === 'error' && (
            <p className="status status-error" role="alert">
              {result.message}
            </p>
          )}
          {result.status === 'found' && (
            <>
              <ResultCard item={result.item} />
              {result.total > 1 && <p className="status">Top match of {result.total} results</p>}
            </>
          )}
        </section>
      </main>
    </>
  );
}
