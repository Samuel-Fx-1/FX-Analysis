import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, Download, Maximize2, Menu, Minus, Moon, Plus, RotateCcw, Sun, X } from 'lucide-react';

interface Manifest {
  title: string;
  pages: number;
  width: number;
  height: number;
}

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2.0;
const ZOOM_STEP = 0.1;

function bookmarksKey(slug: string) {
  return `profx.book.bookmarks.${slug}`;
}
function nightKey() {
  return 'profx.book.night';
}

export default function BookReaderPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [zoom, setZoom] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [resumePage, setResumePage] = useState<number | null>(null);
  const [loaded, setLoaded] = useState<Set<number>>(new Set());
  const [night, setNight] = useState<boolean>(() => {
    try { return localStorage.getItem(nightKey()) === '1'; } catch { return false; }
  });
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [thumbMode, setThumbMode] = useState<'thumbs' | 'bookmarks'>('thumbs');
  const [jumpValue, setJumpValue] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);

  const storageKey = `profx.book.page.${slug}`;

  useEffect(() => {
    document.title = slug ? `Book · ${slug}` : 'Book · ProFX Analysis';
  }, [slug]);

  // load manifest + resume + bookmarks
  useEffect(() => {
    if (!slug) return;
    setManifest(null);
    fetch(`/book-pages/${slug}/manifest.json`)
      .then((r) => {
        if (!r.ok) throw new Error('not found');
        return r.json();
      })
      .then((data: Manifest) => {
        setManifest(data);
        try {
          const saved = localStorage.getItem(storageKey);
          if (saved) {
            const n = parseInt(saved, 10);
            if (Number.isFinite(n) && n >= 1 && n <= data.pages) setResumePage(n);
          }
          const bm = localStorage.getItem(bookmarksKey(slug));
          if (bm) {
            const arr = JSON.parse(bm);
            if (Array.isArray(arr)) setBookmarks(arr.filter((x) => Number.isFinite(x)));
          }
        } catch {
          // ignore
        }
        // hash
        const m = window.location.hash.match(/page-(\d+)/);
        if (m) {
          const n = parseInt(m[1], 10);
          if (Number.isFinite(n) && n >= 1 && n <= data.pages) {
            setTimeout(() => scrollToPage(n), 50);
          }
        }
      })
      .catch(() => navigate('/books', { replace: true }));
  }, [slug, storageKey, navigate]);

  // persist night mode
  useEffect(() => {
    try { localStorage.setItem(nightKey(), night ? '1' : '0'); } catch { /* ignore */ }
  }, [night]);

  // persist bookmarks
  useEffect(() => {
    if (!slug) return;
    try { localStorage.setItem(bookmarksKey(slug), JSON.stringify(bookmarks)); } catch { /* ignore */ }
  }, [bookmarks, slug]);

  // scroll spy
  useEffect(() => {
    if (!manifest) return;
    const container = containerRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = pageRefs.current.indexOf(entry.target as HTMLDivElement);
            if (idx >= 0) setCurrentPage(idx + 1);
          }
        }
      },
      { root: container, threshold: 0.5 },
    );
    pageRefs.current.forEach((el) => { if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, [manifest]);

  // persist current page + update hash (debounced)
  useEffect(() => {
    if (!manifest || !slug) return;
    try { localStorage.setItem(storageKey, String(currentPage)); } catch { /* ignore */ }
    const t = setTimeout(() => {
      try {
        const url = new URL(window.location.href);
        url.hash = `page-${currentPage}`;
        window.history.replaceState(null, '', url.toString());
      } catch { /* ignore */ }
    }, 250);
    return () => clearTimeout(t);
  }, [currentPage, manifest, slug, storageKey]);

  // keyboard
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'PageDown') { e.preventDefault(); scrollByPage(1); }
      else if (e.key === 'PageUp') { e.preventDefault(); scrollByPage(-1); }
      else if (e.key === 'Home') { e.preventDefault(); scrollToPage(1); }
      else if (e.key === 'End') { e.preventDefault(); if (manifest) scrollToPage(manifest.pages); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom((z) => Math.min(ZOOM_MAX, +(z + ZOOM_STEP).toFixed(2))); }
      else if (e.key === '-') { e.preventDefault(); setZoom((z) => Math.max(ZOOM_MIN, +(z - ZOOM_STEP).toFixed(2))); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [manifest]);

  // ctrl+wheel zoom
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    function onWheel(e: WheelEvent) {
      if (e.ctrlKey) {
        e.preventDefault();
        setZoom((z) => {
          const next = e.deltaY < 0 ? z + ZOOM_STEP : z - ZOOM_STEP;
          return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, +next.toFixed(2)));
        });
      }
    }
    container.addEventListener('wheel', onWheel, { passive: false });
    return () => container.removeEventListener('wheel', onWheel);
  }, []);

  // pinch zoom
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let startDist = 0;
    let startZoom = 1;
    function dist(t: TouchList) {
      const dx = t[0].clientX - t[1].clientX;
      const dy = t[0].clientY - t[1].clientY;
      return Math.hypot(dx, dy);
    }
    function onTouchStart(e: TouchEvent) {
      if (e.touches.length === 2) { startDist = dist(e.touches); startZoom = zoom; }
    }
    function onTouchMove(e: TouchEvent) {
      if (e.touches.length === 2 && startDist > 0) {
        e.preventDefault();
        const d = dist(e.touches);
        const factor = d / startDist;
        setZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, +(startZoom * factor).toFixed(2))));
      }
    }
    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
    };
  }, [zoom]);

  // prefetch next 2 pages
  useEffect(() => {
    if (!manifest || !slug) return;
    for (let i = 1; i <= 2; i++) {
      const n = currentPage + i;
      if (n >= 1 && n <= manifest.pages) {
        const img = new Image();
        img.src = `/book-pages/${slug}/page-${String(n).padStart(3, '0')}.webp`;
      }
    }
  }, [currentPage, manifest, slug]);

  function scrollByPage(delta: number) {
    const container = containerRef.current;
    if (!container) return;
    container.scrollBy({ top: delta * container.clientHeight * 0.9, behavior: 'smooth' });
  }
  function scrollToPage(n: number) {
    const el = pageRefs.current[n - 1];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function jumpToPage(n: number) {
    if (!manifest) return;
    const clamped = Math.min(manifest.pages, Math.max(1, n));
    scrollToPage(clamped);
    setJumpValue('');
  }
  function toggleBookmark(n: number) {
    setBookmarks((prev) => (prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n].sort((a, b) => a - b)));
  }
  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  }
  function resume() {
    if (resumePage) scrollToPage(resumePage);
  }

  if (!manifest) {
    return (
      <div className="space-y-4">
        <Link to="/books" className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold hover:underline">
          <ArrowLeft size={12} /> Back to library
        </Link>
        <p className="text-sm text-text-muted">Loading book…</p>
      </div>
    );
  }

  const title = manifest.title;

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col gap-2">
      {/* top bar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-border-subtle bg-bg-card/90 px-3 py-2 backdrop-blur">
        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          className="rounded-lg border border-border-subtle bg-bg-elevated/40 p-1.5 text-text-secondary hover:text-gold md:hidden"
          aria-label="Toggle thumbnails"
        >
          <Menu size={14} />
        </button>
        <Link to="/books" className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold hover:underline">
          <ArrowLeft size={12} /> Back
        </Link>
        <span className="truncate text-sm font-bold text-text-primary">{title}</span>
        <span className="text-[10px] text-text-muted">Page {currentPage} / {manifest.pages}</span>
        {resumePage && resumePage !== currentPage && (
          <button
            type="button"
            onClick={resume}
            className="rounded-lg border border-gold/40 bg-gold/10 px-2 py-1 text-[10px] font-semibold text-gold hover:bg-gold/20"
          >
            Resume on page {resumePage}
          </button>
        )}
        <form
          onSubmit={(e) => { e.preventDefault(); const n = parseInt(jumpValue, 10); if (Number.isFinite(n)) jumpToPage(n); }}
          className="flex items-center gap-1"
        >
          <input
            type="number"
            min={1}
            max={manifest.pages}
            value={jumpValue}
            onChange={(e) => setJumpValue(e.target.value)}
            placeholder="Go to page"
            aria-label="Go to page number"
            className="w-20 rounded-lg border border-border-subtle bg-bg-elevated/40 px-2 py-1 text-[10px] text-text-primary focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
          <button type="submit" className="rounded-lg border border-border-subtle bg-bg-elevated/40 px-2 py-1 text-[10px] font-semibold text-text-secondary hover:text-gold" aria-label="Jump to page">
            Go
          </button>
        </form>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => setNight((v) => !v)} className="rounded-lg border border-border-subtle bg-bg-elevated/40 p-1.5 text-text-secondary hover:text-gold" aria-label={night ? 'Day mode' : 'Night mode'}>
            {night ? <Sun size={12} /> : <Moon size={12} />}
          </button>
          <button type="button" onClick={() => setZoom((z) => Math.max(ZOOM_MIN, +(z - ZOOM_STEP).toFixed(2)))} className="rounded-lg border border-border-subtle bg-bg-elevated/40 p-1.5 text-text-secondary hover:text-gold" aria-label="Zoom out">
            <Minus size={12} />
          </button>
          <span className="w-12 text-center text-[10px] text-text-muted">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(ZOOM_MAX, +(z + ZOOM_STEP).toFixed(2)))} className="rounded-lg border border-border-subtle bg-bg-elevated/40 p-1.5 text-text-secondary hover:text-gold" aria-label="Zoom in">
            <Plus size={12} />
          </button>
          <button type="button" onClick={() => setZoom(1)} className="rounded-lg border border-border-subtle bg-bg-elevated/40 p-1.5 text-text-secondary hover:text-gold" aria-label="Fit width">
            <RotateCcw size={12} />
          </button>
          <button type="button" onClick={toggleFullscreen} className="rounded-lg border border-border-subtle bg-bg-elevated/40 p-1.5 text-text-secondary hover:text-gold" aria-label="Fullscreen">
            <Maximize2 size={12} />
          </button>
          <a
            href={`/books/${slug}.pdf`}
            download
            className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-elevated/40 px-2 py-1.5 text-[10px] font-semibold text-text-secondary hover:text-gold"
            aria-label="Download PDF"
          >
            <Download size={12} /> PDF
          </a>
        </div>
      </div>

      <div className="flex flex-1 gap-2 overflow-hidden">
        {/* sidebar */}
        <aside
          className={`${sidebarOpen ? 'block' : 'hidden'} absolute inset-y-0 left-0 z-30 w-44 shrink-0 overflow-auto rounded-xl border border-border-subtle bg-bg-card/95 p-2 backdrop-blur md:static md:block md:w-40`}
        >
          <div className="mb-2 flex items-center justify-between">
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setThumbMode('thumbs')}
                className={`rounded px-2 py-1 text-[10px] font-semibold ${thumbMode === 'thumbs' ? 'bg-gold/10 text-gold' : 'text-text-secondary'}`}
              >
                Pages
              </button>
              <button
                type="button"
                onClick={() => setThumbMode('bookmarks')}
                className={`rounded px-2 py-1 text-[10px] font-semibold ${thumbMode === 'bookmarks' ? 'bg-gold/10 text-gold' : 'text-text-secondary'}`}
              >
                Bookmarks ({bookmarks.length})
              </button>
            </div>
            <button type="button" onClick={() => setSidebarOpen(false)} className="md:hidden" aria-label="Close sidebar">
              <X size={12} />
            </button>
          </div>
          {thumbMode === 'thumbs' ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: manifest.pages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => { scrollToPage(n); setSidebarOpen(false); }}
                  className={`overflow-hidden rounded border ${currentPage === n ? 'border-gold' : 'border-border-subtle'} bg-bg-elevated`}
                  aria-label={`Go to page ${n}`}
                >
                  <img
                    src={`/book-pages/${slug}/page-${String(n).padStart(3, '0')}.webp`}
                    alt={`Page ${n} of ${title}`}
                    loading="lazy"
                    className="w-full"
                    style={{ aspectRatio: `${manifest.width} / ${manifest.height}` }}
                  />
                  <span className="block text-center text-[9px] text-text-muted">{n}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {bookmarks.length === 0 && <p className="text-[10px] text-text-muted">No bookmarks yet.</p>}
              {bookmarks.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => { scrollToPage(n); setSidebarOpen(false); }}
                  className="rounded px-2 py-1 text-left text-[10px] text-text-secondary hover:bg-bg-elevated hover:text-gold"
                >
                  Page {n}
                </button>
              ))}
            </div>
          )}
        </aside>

        {/* pages */}
        <div
          ref={containerRef}
          className="relative flex-1 overflow-auto rounded-xl border border-border-subtle bg-bg-primary/40 p-2"
        >
          {/* night mode applies to images only; but filter on container affects UI? container only has pages. OK */}
          <div className="mx-auto flex flex-col gap-3" style={{ width: `${zoom * 100}%`, maxWidth: 'none' }}>
            {Array.from({ length: manifest.pages }, (_, i) => i + 1).map((n) => {
              const isBookmarked = bookmarks.includes(n);
              return (
                <div
                  key={n}
                  ref={(el) => { pageRefs.current[n - 1] = el; }}
                  className="relative"
                  style={{ aspectRatio: `${manifest.width} / ${manifest.height}` }}
                >
                  {!loaded.has(n) && (
                    <div className="absolute inset-0 animate-pulse rounded-lg bg-bg-elevated" />
                  )}
                  <img
                    src={`/book-pages/${slug}/page-${String(n).padStart(3, '0')}.webp`}
                    alt={`Page ${n} of ${title}`}
                    loading={n <= 2 ? 'eager' : 'lazy'}
                    fetchPriority={n <= 2 ? 'high' : 'auto'}
                    width={manifest.width}
                    height={manifest.height}
                    onLoad={() => setLoaded((prev) => new Set(prev).add(n))}
                    style={{ width: '100%', height: 'auto', filter: night ? 'invert(1) hue-rotate(180deg)' : undefined }}
                    className="rounded-lg border border-border-subtle bg-bg-card"
                  />
                  <button
                    type="button"
                    onClick={() => toggleBookmark(n)}
                    className={`absolute right-2 top-2 rounded-full border p-1.5 ${isBookmarked ? 'border-gold bg-gold/20 text-gold' : 'border-border-subtle bg-bg-card/80 text-text-secondary'}`}
                    aria-label={isBookmarked ? `Remove bookmark on page ${n}` : `Bookmark page ${n}`}
                  >
                    <Bookmark size={12} fill={isBookmarked ? 'currentColor' : 'none'} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}