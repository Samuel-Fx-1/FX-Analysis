import { useEffect, useState } from 'react';
import type { CotReport } from '../server/cot';

const cache = new Map<string, CotReport>();

export interface UseCotResult {
  report: CotReport | null;
  status: 'loading' | 'ready' | 'unavailable';
  error: string | null;
}

/** Reads the latest CFTC legacy COT report for a symbol. */
export function useCot(symbol: string): UseCotResult {
  const [report, setReport] = useState<CotReport | null>(() => cache.get(symbol) ?? null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>(
    cache.has(symbol) ? 'ready' : 'loading',
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const cached = cache.get(symbol);
    if (cached) {
      setReport(cached);
      setStatus('ready');
      setError(null);
      return;
    }

    setStatus('loading');
    setError(null);

    fetch(`/api/cot?symbol=${encodeURIComponent(symbol)}`, { headers: { accept: 'application/json' } })
      .then(async (response) => {
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message =
            payload && typeof payload === 'object' && 'error' in payload
              ? ((payload as { error?: { message?: string } }).error?.message ?? 'COT unavailable')
              : `COT request failed (HTTP ${response.status})`;
          throw new Error(message);
        }
        return payload as CotReport;
      })
      .then((payload) => {
        if (cancelled) return;
        cache.set(symbol, payload);
        setReport(payload);
        setStatus('ready');
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setReport(null);
        setStatus('unavailable');
        setError(cause instanceof Error ? cause.message : 'COT unavailable');
      });

    return () => {
      cancelled = true;
    };
  }, [symbol]);

  return { report, status, error };
}
