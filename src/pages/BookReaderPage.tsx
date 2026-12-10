import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';

interface Manifest {
  title: string;
  pages: number;
  width: number;
  height: number;
}

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2.0;
const ZOOM_STEP = 0.1;

export default function BookReaderPage() {
  const { slug } = useParams<{ slug: string }>();
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [resumePage, setResumePage] = useState<number | null>(null);
  const [loaded, setLoaded] = useState<Set<number>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);

  const storageKey = `profx.book.page.${slug}`;

  useEffect(() => {
    document.title = slug ? `Book · ${slug}` : 'Book · ProFX Analysis';
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    setManifest(null);
    setError(null);
    fetch(`/book-pages/${slug}/manifest.json`)
      .then((r) => {
        if (!r.ok) throw new Error('not found');
        return r.json();
      })
      .then((data: Manifest) => {
        setManifest(data);
        // resume
        try {
          const saved = localStorage.getItem(storageKey);
          if (saved) {
            const n = parseInt(saved, 10);
            if (Number.isFinite(n) && n >= 1 && n <= data.pages) {
              setResumePage(n);
            }
          }
        } catch {
          // ignore
        }
      })
      .catch(() => setError('This book is not available. Its PDF may be missing.'));
  }, [slug, storageKey]);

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
    pageRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [manifest]);

  // persist current page
  useEffect(() => {
    if (!manifest || !slug) return;
    try {
      localStorage.setItem(storageKey, String(currentPage));
    } catch {
      // ignore
    }
  }, [currentPage, manifest, slug, storageKey]);

  // keyboard
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'PageDown') {
        e.preventDefault();
        scrollByPage(1);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        scrollByPage(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrollToPage(1);
      } else if (e.key === 'End') {
        e.preventDefault();
        if (manifest) scrollToPage(manifest.pages);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => Math.min(ZOOM_MAX, +(z + ZOOM_STEP).toFixed(2)));
      } else if (e.key === '-') {
        e.preventDefault();
        setZoom((z) => Math.max(ZOOM_MIN, +(z - ZOOM_STEP).toFixed(2)));
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [manifest]);

  function scrollByPage(delta: number) {
    const container = containerRef.current;
    if (!container) return;
    container.scrollBy({ top: delta * container.clientHeight * 0.9, behavior: 'smooth' });
  }

  function scrollToPage(n: number) {
    const el = pageRefs.current[n - 1];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function resume() {
    if (resumePage) scrollToPage(resumePage);
  }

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

  // pinch zoom (mobile)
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
      if (e.touches.length === 2) {
        startDist = dist(e.touches);
        startZoom = zoom;
      }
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

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/books" className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold hover:underline">
          <ArrowLeft size={12} /> Back to library
        </Link>
        <p className="text-sm text-text-secondary">{error}</p>
      </div>
    );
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

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col gap-2">
      {/* sticky top bar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-border-subtle bg-bg-card/90 px-3 py-2 backdrop-blur">
        <Link to="/books" className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold hover:underline">
          <ArrowLeft size={12} /> Back
        </Link>
        <span className="truncate text-sm font-bold text-text-primary">{manifest.title}</span>
        <span className="text-[10px] text-text-muted">
          Page {currentPage} / {manifest.pages}
        </span>
        {resumePage && resumePage !== currentPage && (
          <button
            type="button"
            onClick={resume}
            className="rounded-lg border border-gold/40 bg-gold/10 px-2 py-1 text-[10px] font-semibold text-gold hover:bg-gold/20"
          >
            Resume on page {resumePage}
          </button>
        )}
        <div className="ml-auto flex items-center gap-1">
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
          >
            <Download size={12} /> PDF
          </a>
        </div>
      </div>

      {/* pages */}
      <div ref={containerRef} className="flex-1 overflow-auto rounded-xl border border-border-subtle bg-bg-primary/40 p-2">
        <div className="mx-auto flex flex-col gap-3" style={{ width: `${zoom * 100}%`, maxWidth: 'none' }}>
          {Array.from({ length: manifest.pages }, (_, i) => i + 1).map((n) => (
            <div
              key={n}
              ref={(el) => {
                pageRefs.current[n - 1] = el;
              }}
              className="relative"
              style={{ aspectRatio: `${manifest.width} / ${manifest.height}` }}
            >
              {!loaded.has(n) && (
                <div className="absolute inset-0 animate-pulse rounded-lg bg-bg-elevated" />
              )}
              <img
                src={`/book-pages/${slug}/page-${String(n).padStart(3, '0')}.webp`}
                alt={`Page ${n}`}
                loading={n <= 2 ? 'eager' : 'lazy'}
                fetchPriority={n <= 2 ? 'high' : 'auto'}
                width={manifest.width}
                height={manifest.height}
                onLoad={() => setLoaded((prev) => new Set(prev).add(n))}
                style={{ width: '100%', height: 'auto' }}
                className="rounded-lg border border-border-subtle bg-bg-card"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
