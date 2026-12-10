import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Search } from 'lucide-react';
import { Badge } from '../components/ui';
import { BOOKS, BOOK_CATEGORIES, type BookCategory } from '../data/books';

interface IndexEntry {
  slug: string;
  title: string;
  pages: number;
  cover: string;
}

export default function BooksPage() {
  const [books, setBooks] = useState<IndexEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<BookCategory | 'All'>('All');
  const [sort, setSort] = useState<'az' | 'pages'>('az');
  const [failedCovers, setFailedCovers] = useState<Set<string>>(new Set());
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});

  useEffect(() => {
    document.title = 'Books · ProFX Analysis';
    fetch('/book-pages/index.json')
      .then((r) => (r.ok ? r.json() : { books: [] }))
      .then((data) => {
        if (Array.isArray(data?.books)) setBooks(data.books);
      })
      .catch(() => setBooks([]))
      .finally(() => setLoading(false));
  }, []);

  // read progress for all books
  useEffect(() => {
    const map: Record<string, number> = {};
    for (const b of BOOKS) {
      try {
        const saved = localStorage.getItem(`profx.book.page.${b.slug}`);
        if (saved) {
          const n = parseInt(saved, 10);
          if (Number.isFinite(n) && n >= 1) map[b.slug] = n;
        }
      } catch {
        // ignore
      }
    }
    setProgressMap(map);
  }, []);

  const bySlug = useMemo(() => {
    const m = new Map(BOOKS.map((b) => [b.slug, b]));
    return m;
  }, []);

  const filtered = useMemo(() => {
    let list = books;
    if (category !== 'All') {
      list = list.filter((b) => bySlug.get(b.slug)?.category === category);
    }
    const q = query.trim().toLowerCase();
    if (q) list = list.filter((b) => b.title.toLowerCase().includes(q));
    if (sort === 'az') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else {
      list = [...list].sort((a, b) => b.pages - a.pages);
    }
    return list;
  }, [books, category, query, sort, bySlug]);

  // continue reading: books with progress, sorted by recency (just by slug order for now)
  const continueReading = useMemo(() => {
    return books
      .filter((b) => progressMap[b.slug] && progressMap[b.slug] >= 1)
      .map((b) => ({ book: b, page: progressMap[b.slug] }))
      .sort((a, b) => b.page - a.page);
  }, [books, progressMap]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Library</p>
        <h1 className="text-2xl font-bold text-text-primary">Books</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          Trading study notes. Open any book to read it page by page.
        </p>
      </header>

      {continueReading.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-text-primary">Continue reading</h2>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {continueReading.map(({ book, page }) => (
              <Link
                key={book.slug}
                to={`/books/${book.slug}#page-${page}`}
                className="flex gap-3 rounded-2xl border border-border-subtle bg-bg-card/50 p-3 transition hover:border-gold/40"
              >
                <img
                  src={`/book-pages/${book.slug}/${book.cover || 'cover.webp'}`}
                  alt={`${book.title} cover`}
                  loading="lazy"
                  className="h-20 w-14 shrink-0 rounded object-cover"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate text-xs font-bold text-text-primary">{book.title}</span>
                  <span className="text-[10px] text-text-muted">Page {page} of {book.pages}</span>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-bg-elevated">
                    <div
                      className="h-full rounded-full bg-gold"
                      style={{ width: `${Math.min(100, (page / book.pages) * 100)}%` }}
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search books by title"
            aria-label="Search books by title"
            className="w-full rounded-xl border border-border-subtle bg-bg-card/50 py-2 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as 'az' | 'pages')}
          aria-label="Sort books"
          className="rounded-xl border border-border-subtle bg-bg-card/50 px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-gold/40"
        >
          <option value="az">A-Z</option>
          <option value="pages">Most pages</option>
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategory('All')}
          className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${category === 'All' ? 'border-gold bg-gold/10 text-gold' : 'border-border-subtle bg-bg-card/50 text-text-secondary hover:text-text-primary'}`}
        >
          All
        </button>
        {BOOK_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${category === c ? 'border-gold bg-gold/10 text-gold' : 'border-border-subtle bg-bg-card/50 text-text-secondary hover:text-text-primary'}`}
          >
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-text-muted">Loading library…</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-text-muted">No books match.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {filtered.map((book) => {
            const coverSrc = `/book-pages/${book.slug}/${book.cover || 'cover.webp'}`;
            const showFallback = failedCovers.has(book.slug);
            const progress = progressMap[book.slug];
            return (
              <Link
                key={book.slug}
                to={`/books/${book.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-bg-card/50 transition hover:border-gold/40"
              >
                <div className="aspect-[5/7] w-full overflow-hidden bg-bg-elevated/40">
                  {showFallback ? (
                    <div className="flex h-full w-full items-center justify-center p-4 text-center text-sm font-semibold text-text-secondary">
                      {book.title}
                    </div>
                  ) : (
                    <img
                      src={coverSrc}
                      alt={`${book.title} cover`}
                      loading="lazy"
                      onError={() => setFailedCovers((prev) => new Set(prev).add(book.slug))}
                      className="h-full w-full object-cover transition group-hover:scale-[1.02]"
                    />
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h2 className="text-sm font-bold text-text-primary">{book.title}</h2>
                  <Badge variant="neutral">{book.pages} pages</Badge>
                  {progress && progress >= 1 && (
                    <div className="space-y-1">
                      <span className="text-[10px] text-text-muted">Page {progress} of {book.pages}</span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-elevated">
                        <div
                          className="h-full rounded-full bg-gold"
                          style={{ width: `${Math.min(100, (progress / book.pages) * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                  <span className="mt-auto inline-flex items-center gap-1 text-[11px] font-semibold text-gold">
                    <BookOpen size={12} /> Read now
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
EOF