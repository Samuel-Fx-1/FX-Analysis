import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ExternalLink, RotateCw } from 'lucide-react';
import type { TradingViewConfig, TradingViewWidgetType } from '../../lib/market/tradingview';

/**
 * Official free TradingView widgets only — no data is fetched or scraped from
 * TradingView. Each widget is its own custom element loaded from
 * widgets.tradingview-widget.com. Attribution is rendered by TradingView and
 * must never be hidden.
 */
const WIDGETS: Record<TradingViewWidgetType, { tag: string; script: string }> = {
  'advanced-chart': {
    tag: 'tv-advanced-chart',
    script: 'https://widgets.tradingview-widget.com/w/en/tv-advanced-chart.js',
  },
  'economic-calendar': {
    tag: 'tv-economic-calendar',
    script: 'https://widgets.tradingview-widget.com/w/en/tv-economic-calendar.js',
  },
  'ticker-tape': {
    tag: 'tv-ticker-tape',
    script: 'https://widgets.tradingview-widget.com/w/en/tv-ticker-tape.js',
  },
  'technical-analysis': {
    tag: 'tv-technical-analysis',
    script: 'https://widgets.tradingview-widget.com/w/en/tv-technical-analysis.js',
  },
  'forex-table': {
    tag: 'tv-forex-table',
    script: 'https://widgets.tradingview-widget.com/w/en/tv-forex-table.js',
  },
  'mini-chart': {
    tag: 'tv-mini-chart',
    script: 'https://widgets.tradingview-widget.com/w/en/tv-mini-chart.js',
  },
};

type Status = 'idle' | 'loading' | 'ready' | 'failed';

interface TradingViewWidgetProps {
  widgetType: TradingViewWidgetType;
  config: TradingViewConfig;
  /** Short name used by the loading and error states. */
  label: string;
  height?: number | string;
  className?: string;
}

/** One loader per widget script, shared by every instance on the page. */
const scriptLoads = new Map<string, Promise<void>>();

function loadWidgetScript(src: string): Promise<void> {
  const cached = scriptLoads.get(src);
  if (cached) return cached;

  const load = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = src;
    script.async = true;
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener('error', () => reject(new Error(`Could not load ${src}`)), { once: true });
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    // Do not cache a failed load, so a retry can try again.
    scriptLoads.delete(src);
    throw error;
  });

  scriptLoads.set(src, load);
  return load;
}

/**
 * Third-party widget scripts are heavy and compete with our own first paint
 * for the main thread, so they are injected after the page load event and an
 * idle window. The 9s fallback keeps a busy tab from waiting forever.
 */
function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    window.setTimeout(finish, 9_000);

    const schedule = () => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(() => finish(), { timeout: 2_500 });
      } else {
        window.setTimeout(finish, 600);
      }
    };

    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
  });
}

function attributeName(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function applyConfig(element: Element, config: TradingViewConfig): void {
  for (const [key, value] of Object.entries(config)) {
    const name = attributeName(key);
    if (value === undefined || value === false) {
      element.removeAttribute(name);
      continue;
    }
    if (value === true) {
      element.setAttribute(name, '');
      continue;
    }
    element.setAttribute(name, Array.isArray(value) ? value.join(',') : String(value));
  }
}

function TradingViewWidgetComponent({
  widgetType,
  config,
  label,
  height = 360,
  className = '',
}: TradingViewWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const configRef = useRef(config);
  configRef.current = config;

  const [inView, setInView] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [attempt, setAttempt] = useState(0);

  const definition = WIDGETS[widgetType];
  const configKey = JSON.stringify(config);
  const resolvedHeight = typeof height === 'number' ? `${height}px` : height;
  // Header widgets are only a few dozen pixels high, so they get a one-line
  // fallback instead of the full panel with the explanation paragraph.
  const compact = typeof height === 'number' && height <= 60;
  const symbol = typeof config.symbol === 'string' ? config.symbol : null;

  // Lazy-load only when the widget approaches the viewport.
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Mount the official custom element once, then update attributes in place so
  // it never reloads or flickers when the symbol, interval or config changes.
  useEffect(() => {
    if (!inView) return;
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    setStatus('loading');

    const element = document.createElement(definition.tag);
    element.setAttribute('style', 'display:block;width:100%;height:100%;border:0;');
    applyConfig(element, configRef.current);
    container.replaceChildren(element);

    const watchdog = window.setTimeout(() => {
      if (cancelled) return;
      // A registered widget that never painted usually means the widget's
      // network requests were blocked (extension, offline network, firewall).
      if (element.getBoundingClientRect().height < 8) setStatus('failed');
    }, 15_000);

    whenIdle()
      .then(() => loadWidgetScript(definition.script))
      .then(() => customElements.whenDefined(definition.tag))
      .then(() => {
        if (!cancelled) setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('failed');
      });

    return () => {
      cancelled = true;
      window.clearTimeout(watchdog);
      element.remove();
    };
  }, [inView, definition.tag, definition.script, attempt]);

  useEffect(() => {
    const element = containerRef.current?.querySelector(definition.tag);
    if (element) applyConfig(element, configRef.current);
  }, [configKey, inView, definition.tag]);

  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((current) => current + 1);
  }, []);

  return (
    <div
      className={`tv-widget relative w-full overflow-hidden ${className}`}
      style={{ height: resolvedHeight }}
      role="region"
      aria-label={`${label} (TradingView widget)`}
      aria-busy={status === 'loading' || status === 'idle'}
    >
      <div ref={containerRef} className="h-full w-full" />

      {(status === 'idle' || status === 'loading') && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-bg-elevated/20">
          <span className="text-[10px] text-text-muted">Loading {label}…</span>
        </div>
      )}

      {status === 'failed' && compact && (
        <div className="absolute inset-0 flex items-center justify-center gap-1.5 overflow-hidden rounded-lg border border-gold/20 bg-bg-card/95 px-2 text-center">
          <AlertTriangle size={12} className="shrink-0 text-gold" aria-hidden="true" />
          <span className="truncate text-[10px] font-semibold text-text-secondary">TradingView blocked</span>
          <button
            type="button"
            onClick={retry}
            title="Try again"
            aria-label={`Try loading ${label} again`}
            className="shrink-0 rounded p-0.5 text-gold hover:bg-gold/15"
          >
            <RotateCw size={11} />
          </button>
          {symbol && (
            <a
              href={`https://www.tradingview.com/chart/?symbol=${encodeURIComponent(symbol)}`}
              target="_blank"
              rel="noreferrer noopener"
              title="Open on TradingView"
              aria-label={`Open ${label} on TradingView`}
              className="shrink-0 rounded p-0.5 text-text-muted hover:text-text-primary"
            >
              <ExternalLink size={11} />
            </a>
          )}
        </div>
      )}

      {status === 'failed' && !compact && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl border border-gold/20 bg-bg-card/95 p-4 text-center">
          <AlertTriangle size={18} className="text-gold" />
          <p className="text-xs font-semibold text-text-primary">{label} could not load</p>
          <p className="max-w-sm text-[11px] leading-relaxed text-text-muted">
            TradingView may be blocked by an ad blocker, an offline network or a firewall. The rest of the dashboard keeps
            working.
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={retry}
              className="inline-flex items-center gap-1 rounded-lg bg-gold/15 px-2.5 py-1 text-[11px] font-semibold text-gold hover:bg-gold/25"
            >
              <RotateCw size={11} /> Try again
            </button>
            {symbol && (
              <a
                href={`https://www.tradingview.com/chart/?symbol=${encodeURIComponent(symbol)}`}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-2.5 py-1 text-[11px] font-semibold text-text-secondary hover:text-text-primary"
              >
                <ExternalLink size={11} /> Open on TradingView
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export const TradingViewWidget = memo(TradingViewWidgetComponent);
