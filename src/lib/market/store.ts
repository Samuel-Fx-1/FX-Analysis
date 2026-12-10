import { DEMO_AS_OF, demoQuotes } from '../../data/demo/quotes.js';
import type { MarketSnapshot, MarketState, Quote } from '../../types/market.js';
import { DEFAULT_QUOTE_SYMBOLS, findInstrument } from './instruments';

const REFRESH_MS = 60_000;
const REQUEST_TIMEOUT_MS = 8_000;
const CACHE_MAX_AGE_MS = 10 * 60_000;
const MAX_SYMBOLS = 8;

function instrumentsFor(symbols: string[]) {
  return symbols
    .map((symbol) => findInstrument(symbol))
    .filter((instrument): instrument is NonNullable<typeof instrument> => Boolean(instrument));
}

function demoSnapshot(symbols: string[]): MarketSnapshot {
  return {
    quotes: demoQuotes(instrumentsFor(symbols)),
    meta: {
      provider: 'demo',
      providerLabel: 'Sample data',
      mode: 'sample',
      asOf: DEMO_AS_OF,
      delayed: false,
    },
    warnings: [],
  };
}

function isQuote(value: unknown): value is Quote {
  if (!value || typeof value !== 'object') return false;
  const quote = value as Partial<Quote>;
  return (
    typeof quote.symbol === 'string' &&
    typeof quote.label === 'string' &&
    typeof quote.price === 'number' &&
    Number.isFinite(quote.price) &&
    typeof quote.change === 'number' &&
    typeof quote.changePercent === 'number' &&
    typeof quote.asOf === 'string'
  );
}

function parseSnapshot(payload: unknown): MarketSnapshot | null {
  if (!payload || typeof payload !== 'object') return null;
  const root = payload as Partial<MarketSnapshot>;
  const meta = root.meta;
  if (!Array.isArray(root.quotes) || !meta || typeof meta !== 'object') return null;

  const quotes = root.quotes.filter(isQuote);
  if (quotes.length === 0 || meta.mode !== 'live') return null;

  return {
    quotes,
    meta: {
      provider: typeof meta.provider === 'string' ? meta.provider : 'twelve-data',
      providerLabel: typeof meta.providerLabel === 'string' ? meta.providerLabel : 'Twelve Data',
      mode: 'live',
      asOf: typeof meta.asOf === 'string' ? meta.asOf : new Date().toISOString(),
      delayed: meta.delayed === true,
    },
    warnings: Array.isArray(root.warnings)
      ? root.warnings.filter((warning): warning is string => typeof warning === 'string')
      : [],
  };
}

function readError(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const error = (payload as { error?: unknown }).error;
  if (!error || typeof error !== 'object') return null;
  const message = (error as { message?: unknown }).message;
  return typeof message === 'string' ? message : null;
}

function cacheKey(symbols: string[]): string {
  return `profx.quotes.v2.${symbols.join(',')}`;
}

let requestedSymbols = [...DEFAULT_QUOTE_SYMBOLS];
let activeCacheKey = cacheKey(requestedSymbols);

function readCachedSnapshot(): MarketSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(activeCacheKey);
    if (!raw) return null;

    const snapshot = parseSnapshot(JSON.parse(raw));
    if (!snapshot) return null;

    const age = Date.now() - Date.parse(snapshot.meta.asOf);
    if (!Number.isFinite(age) || age > CACHE_MAX_AGE_MS) return null;
    return snapshot;
  } catch {
    return null;
  }
}

function writeCachedSnapshot(snapshot: MarketSnapshot): void {
  try {
    window.localStorage.setItem(activeCacheKey, JSON.stringify(snapshot));
  } catch {
    // Caching is best-effort.
  }
}

function createInitialState(): MarketState {
  const cached = readCachedSnapshot();
  if (cached) {
    return { snapshot: cached, status: 'ready', error: null, isLive: true };
  }
  return { snapshot: demoSnapshot(requestedSymbols), status: 'loading', error: null, isLive: false };
}

let state: MarketState = createInitialState();
let inFlight: Promise<void> | null = null;
let pollTimer: ReturnType<typeof setTimeout> | null = null;
let backoffFactor = 1;
const listeners = new Set<() => void>();

function emit(next: MarketState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

async function fetchLiveSnapshot(): Promise<MarketSnapshot> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`/api/quotes?symbols=${encodeURIComponent(requestedSymbols.join(','))}`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { accept: 'application/json' },
    });
    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(readError(payload) ?? `Market data request failed (HTTP ${response.status})`);
    }

    const snapshot = parseSnapshot(payload);
    if (!snapshot) throw new Error('Market data response could not be read');
    return snapshot;
  } finally {
    clearTimeout(timeout);
  }
}

export function getState(): MarketState {
  return state;
}

/** Requests a new symbol subset for the ticker and header. */
export function setQuoteSymbols(symbols: string[]): void {
  const normalized = [...new Set(symbols)].slice(0, MAX_SYMBOLS);
  if (normalized.length === 0) return;
  if (normalized.join(',') === requestedSymbols.join(',')) return;

  requestedSymbols = normalized;
  activeCacheKey = cacheKey(normalized);

  if (state.isLive) {
    const keep = new Set(normalized);
    emit({ ...state, snapshot: { ...state.snapshot, quotes: state.snapshot.quotes.filter((quote) => keep.has(quote.symbol)) } });
  } else {
    emit({ ...state, snapshot: demoSnapshot(normalized) });
  }

  void refresh();
}

function schedulePoll(): void {
  if (listeners.size === 0) return;
  if (pollTimer) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  const delay = Math.min(REFRESH_MS * backoffFactor, 5 * 60_000);
  pollTimer = setTimeout(() => {
    pollTimer = null;
    void refresh();
  }, delay);
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  if (!pollTimer && !inFlight) {
    void refresh();
  }

  // pause/resume on visibility
  const onVisibility = () => {
    if (document.hidden) {
      if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
    } else {
      schedulePoll();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    listeners.delete(listener);
    document.removeEventListener('visibilitychange', onVisibility);
    if (listeners.size === 0) {
      if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
    }
  };
}

/** Fetches live quotes, falling back to demo data when the request fails. */
export function refresh(): Promise<void> {
  if (inFlight) return inFlight;
  if (typeof window === 'undefined') return Promise.resolve();

  inFlight = (async () => {
    if (!state.isLive) {
      emit({ ...state, status: 'loading', error: null });
    }

        try {
      const snapshot = await fetchLiveSnapshot();
      writeCachedSnapshot(snapshot);
      backoffFactor = 1;
      emit({ snapshot, status: 'ready', error: null, isLive: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to reach the market data service';
      backoffFactor = Math.min(backoffFactor * 2, 32);
      if (state.isLive) {
        emit({ ...state, status: 'error', error: message });
      } else {
        emit({ snapshot: demoSnapshot(requestedSymbols), status: 'error', error: message, isLive: false });
      }
    }
  })();
  return inFlight.finally(() => {
    inFlight = null;
    schedulePoll();
  });
}
