import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { Badge } from '../components/ui';
import { BOOKS } from '../lib/books';

interface IndexEntry {
  slug: string;
  title: string;
  pages: number;
}

export default function BooksPage() {
  const [available, setAvailable] = useState<Map<string, IndexEntry>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Books · ProFX Analysis';
    fetch('/book-pages/index.json')
      .then((r) => (r.ok ? r.json() : { books: [] }))
      .then((data) => {
        const map = new Map<string, IndexEntry>();
        if (Array.isArray(data?.books)) {
          for (const b of data.books) {
            if (b?.slug) map.set(b.slug, { slug: b.slug, title: b.title, pages: b.pages });
          }
        }
        setAvailable(map);
      })
      .catch(() => setAvailable(new Map()))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Library</p>
        <h1 className="text-2xl font-bold text-text-primary">Books</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          Trading study notes. Available books open in the reader; others are coming soon.
        </p>
      </header>

      {loading ? (
        <p className="text-sm text-text-muted">Loading library…</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {BOOKS.map((book) => {
            const info = available.get(book.slug);
            return (
              <article key={book.slug} className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-bg-card/50">
                {info ? (
                  <Link to={`/books/${book.slug}`} className="block">
                    <img
                      src={`/book-pages/${book.slug}/page-001.webp`}
                      alt={`${book.title} cover`}
                      loading="lazy"
                      width={300}
                      height={420}
                      className="h-48 w-full object-cover"
                    />
                  </Link>
                ) : (
                  <div className="flex h-48 w-full items-center justify-center bg-bg-elevated/40 text-[11px] text-text-muted">
                    No preview
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h2 className="text-sm font-bold text-text-primary">{book.title}</h2>
                  {info ? (
                    <Badge variant="neutral">{info.pages} pages</Badge>
                  ) : (
                    <span className="inline-flex w-fit items-center rounded-full border border-border-subtle bg-bg-card px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-text-muted">
                      Coming soon
                    </span>
                  )}
                  {info ? (
                    <Link
                      to={`/books/${book.slug}`}
                      className="mt-auto inline-flex items-center gap-1 text-[11px] font-semibold text-gold hover:underline"
                    >
                      <BookOpen size={12} /> Read
                    </Link>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
