import { useEffect, useMemo, useState } from 'react';

const API_BASE = 'https://api.freeapi.app/api/v1/public/quotes';
const PAGE_SIZE = 10;

function normalizeQuote(item, fallbackIndex = 0) {
  const content = item?.content ?? item?.quote ?? item?.text ?? '';
  const author = item?.author ?? item?.quoteAuthor ?? item?.source ?? 'Unknown Author';
  const tags = Array.isArray(item?.tags) ? item.tags : [];
  const id = item?._id ?? item?.id ?? `${author}-${fallbackIndex}`;

  return {
    id,
    content,
    author,
    tags,
  };
}

function formatCount(value) {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('en-US').format(value);
}

function QuoteCard({ quote, index }) {
  return (
    <article className="quote-card">
      <div className="quote-card__glow" aria-hidden="true" />
      <div className="quote-card__number">{String(index + 1).padStart(2, '0')}</div>
      <p className="quote-card__mark">“</p>
      <p className="quote-card__content">{quote.content || 'A quiet quote waits here.'}</p>
      <div className="quote-card__footer">
        <div>
          <p className="quote-card__author">{quote.author}</p>
          <p className="quote-card__meta">
            {quote.tags?.length ? quote.tags.slice(0, 3).join(' • ') : 'Fresh perspective'}
          </p>
        </div>
      </div>
    </article>
  );
}

function SkeletonCard() {
  return (
    <article className="quote-card quote-card--skeleton" aria-hidden="true">
      <div className="skeleton skeleton--line skeleton--number" />
      <div className="skeleton skeleton--mark" />
      <div className="skeleton skeleton--line skeleton--wide" />
      <div className="skeleton skeleton--line skeleton--mid" />
      <div className="skeleton skeleton--line skeleton--short" />
      <div className="quote-card__footer">
        <div className="skeleton skeleton--author" />
        <div className="skeleton skeleton--meta" />
      </div>
    </article>
  );
}

export default function App() {
  const [quotes, setQuotes] = useState([]);
  const [featuredQuote, setFeaturedQuote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [error, setError] = useState('');
  const [featuredError, setFeaturedError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [activeTag, setActiveTag] = useState('All');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    document.title = 'Quotes Atlas';
  }, []);

  const refreshFeaturedQuote = async () => {
    setFeaturedLoading(true);
    setFeaturedError('');

    try {
      const response = await fetch(`${API_BASE}/random`);
      if (!response.ok) {
        throw new Error(`Unable to load featured quote (${response.status})`);
      }

      const payload = await response.json();
      const data = payload?.data ?? payload?.quote ?? payload;
      setFeaturedQuote(normalizeQuote(data));
    } catch (err) {
      setFeaturedError(err instanceof Error ? err.message : 'Unable to load a featured quote.');
    } finally {
      setFeaturedLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;

    async function loadQuotes() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_BASE}?page=${page}&limit=${PAGE_SIZE}`);
        if (!response.ok) {
          throw new Error(`Unable to load quotes (${response.status})`);
        }

        const payload = await response.json();
        const data = payload?.data ?? {};
        const list = Array.isArray(data?.data) ? data.data : Array.isArray(payload?.data) ? payload.data : [];
        const normalized = list.map(normalizeQuote);

        if (!ignore) {
          setQuotes(normalized);
          setTotalPages(Number(data?.totalPages ?? payload?.totalPages ?? 1) || 1);
          setActiveTag('All');
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'Something went wrong while loading quotes.');
          setQuotes([]);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadQuotes();

    return () => {
      ignore = true;
    };
  }, [page, reloadToken]);

  useEffect(() => {
    refreshFeaturedQuote();
  }, []);

  const tags = useMemo(() => {
    const collected = quotes.flatMap((quote) => quote.tags ?? []);
    return ['All', ...new Set(collected)].slice(0, 8);
  }, [quotes]);

  const filteredQuotes = useMemo(() => {
    const term = search.trim().toLowerCase();

    return quotes.filter((quote) => {
      const matchesSearch =
        !term ||
        quote.content.toLowerCase().includes(term) ||
        quote.author.toLowerCase().includes(term) ||
        quote.tags.some((tag) => tag.toLowerCase().includes(term));

      const matchesTag = activeTag === 'All' || quote.tags.includes(activeTag);

      return matchesSearch && matchesTag;
    });
  }, [quotes, search, activeTag]);

  const totalLoaded = filteredQuotes.length;

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="topbar__copy">
          <p className="topbar__eyebrow">FreeAPI / Quotes</p>
        </div>
      </header>

      <section className="hero hero--editorial">
        <div className="hero__copy">
          <div className="hero__header">
            <div className="hero__headline">
              <p className="eyebrow">Quote library</p>
              <h2>Stories, thoughts, and tiny bursts of clarity in one clean reading space.</h2>
            </div>

            <div className="hero__art">
              <img
                className="hero__image"
                src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRTDN0NxiSkhg5rlASmux11llWv3A1364fw8w&s"
                width="500"
                height="500"
                alt="Quote illustration"
              />
            </div>
          </div>

          <p className="hero__description">
            Browse the FreeAPI quotes feed through a more editorial layout with a strong featured
            quote, simple filters, and a calm reading grid.
          </p>

          <div className="hero__actions">
            <button className="button" type="button" onClick={refreshFeaturedQuote}>
              Shuffle featured
            </button>
            <button
              className="button button--ghost"
              type="button"
              onClick={() => setReloadToken((value) => value + 1)}
            >
              Reload list
            </button>
          </div>

          <div className="hero__stats">
            <div className="stat-card">
              <span className="stat-card__label">Current page</span>
              <strong>{page}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-card__label">Shown now</span>
              <strong>{formatCount(totalLoaded)}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-card__label">Available pages</span>
              <strong>{formatCount(totalPages)}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="toolbar" aria-label="Quote filters">
        <label className="search">
          <span className="search__icon" aria-hidden="true">
            Search
          </span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search quotes, authors, or tags"
          />
        </label>

        <div className="chips" role="tablist" aria-label="Tags">
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`chip ${activeTag === tag ? 'chip--active' : ''}`}
              onClick={() => setActiveTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      </section>

      <section className="gallery">
        <div className="gallery__header">
          <div>
            <p className="eyebrow">Quote gallery</p>
            <h2>Curated quotes from the current page</h2>
          </div>
          <p className="gallery__hint">Use the filters to narrow the reading stack.</p>
        </div>

        {error ? (
          <div className="empty-state empty-state--error">
            <p>{error}</p>
            <button className="button" type="button" onClick={() => setReloadToken((value) => value + 1)}>
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="quotes-grid">
            {Array.from({ length: PAGE_SIZE }).map((_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : filteredQuotes.length ? (
          <div className="quotes-grid">
            {filteredQuotes.map((quote, index) => (
              <QuoteCard key={quote.id} quote={quote} index={index} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No quotes match your current search or tag filter.</p>
            <button
              className="button"
              type="button"
              onClick={() => {
                setSearch('');
                setActiveTag('All');
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>

      <nav className="pager" aria-label="Pagination">
        <button
          className="button button--ghost"
          type="button"
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          disabled={page === 1 || loading}
        >
          Previous
        </button>

        <div className="pager__status">
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong>
          </span>
        </div>

        <button
          className="button"
          type="button"
          onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
          disabled={page >= totalPages || loading}
        >
          Next
        </button>
      </nav>
    </main>
  );
}
