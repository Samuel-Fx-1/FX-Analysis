import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { PriceChartProps } from './PriceChart';

/**
 * lightweight-charts (~170 kB) is split into its own chunk and only fetched
 * once the chart container approaches the viewport. Keeping it out of first
 * paint matters on phones, where the analysis sections below the fold are
 * rarely opened immediately.
 */
const LazyPriceChart = lazy(() =>
  import('./PriceChart').then((module) => ({ default: module.PriceChart })),
);

const ROOT_MARGIN = '400px 0px';

export function DeferredPriceChart({ height = 300, ...props }: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || visible) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: ROOT_MARGIN },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div ref={containerRef} style={{ minHeight: height }}>
      {visible ? (
        <Suspense fallback={<ChartPlaceholder height={height} label="Loading chart…" />}>
          <LazyPriceChart height={height} {...props} />
        </Suspense>
      ) : (
        <ChartPlaceholder height={height} label="Chart loads when scrolled into view" />
      )}
    </div>
  );
}

function ChartPlaceholder({ height, label }: { height: number; label: string }) {
  return (
    <div
      className="flex items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated/40 text-[10px] text-text-muted"
      style={{ height }}
      role="status"
      aria-live="polite"
    >
      {label}
    </div>
  );
}
