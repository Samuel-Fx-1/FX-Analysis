import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Search } from 'lucide-react';
import { Badge } from '../components/ui';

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
  const [failedCovers, setFailedCovers] = useState<Set<string>>(new Set());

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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return books;
    return books.filter((b) => b.title.toLowerCase().includes(q));
  }, [books, query]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Library</p>
        <h1 className="text-2xl font-bold text-text-primary">Books</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          Trading study notes. Open any book to read it page by page.
        </p>
      </header>

      <div className="relative max-w-md">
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

      {loading ? (
        <p className="text-sm text-text-muted">Loading library…</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-text-muted">No books match.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {filtered.map((book) => {
            const coverSrc = `/book-pages/${book.slug}/${book.cover || 'cover.webp'}`;
            const showFallback = failedCovers.has(book.slug);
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
