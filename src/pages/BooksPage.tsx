import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { Badge } from '../components/ui';

interface BookIndexEntry {
  slug: string;
  title: string;
  pages: number;
}

export default function BooksPage() {
  const [books, setBooks] = useState<BookIndexEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Books · ProFX Analysis';
    fetch('/book-pages/index.json')
      .then((r) => (r.ok ? r.json() : { books: [] }))
      .then((data) => setBooks(Array.isArray(data?.books) ? data.books : []))
      .catch(() => setBooks([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Library</p>
        <h1 className="text-2xl font-bold text-text-primary">Books</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          Trading study notes rendered as page images. Open a book to read it page by page.
        </p>
      </header>

      {loading ? (
        <p className="text-sm text-text-muted">Loading library…</p>
      ) : books.length === 0 ? (
        <p className="text-sm text-text-secondary">
          No books are available yet. Add PDFs to <code className="text-gold">public/books/</code> and run{' '}
          <code className="text-gold">npm run books:build</code>.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {books.map((book) => (
            <article key={book.slug} className="flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-bg-card/50">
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
              <div className="flex flex-1 flex-col gap-2 p-4">
                <h2 className="text-sm font-bold text-text-primary">{book.title}</h2>
                <Badge variant="neutral">{book.pages} pages</Badge>
                <Link
                  to={`/books/${book.slug}`}
                  className="mt-auto inline-flex items-center gap-1 text-[11px] font-semibold text-gold hover:underline"
                >
                  <BookOpen size={12} /> Read
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
