import { DEMO_CANDLE_END, demoCandles } from '../../data/demo/candles.js';
import type { Candle, CandleSeries, CandleState, Timeframe } from '../../types/candle.js';
import { findInstrument, requireInstrument } from './instruments';
import { getTimeframe } from './timeframes';

const REFRESH_MS = 60_000;
const REQUEST_TIMEOUT_MS = 10_000;
const CACHE_MAX_AGE_MS = 30 * 60_000;

interface Entry {
  state: CandleState;
  listeners: Set<() => void>;
  timer: ReturnType<typeof setTimeout> | null;
  inFlight: Promise<void> | null;
  backoffFactor: number;
}

const entries = new Map<string, Entry>();

function entryKey(symbol: string, timeframe: Timeframe): string {
  return `${symbol}:${timeframe}`;
}

function cacheKey(symbol: string, timeframe: Timeframe): string {
  return `profx.candles.v2.${symbol}.${timeframe}`;
}

function isCandle(value: unknown): value is Candle {
  if (!value || typeof value !== 'object') return false;
  const candle = value as Partial<Candle>;
  return (
    typeof candle.time === 'number' &&
    Number.isFinite(candle.time) &&
    [candle.open, candle.high, candle.low, candle.close].every(
      (price) => typeof price === 'number' && Number.isFinite(price),
    )
  );
}

function parseSeries(payload: unknown): CandleSeries | null {
  if (!payload || typeof payload !== 'object') return null;
  const root = payload as Partial<CandleSeries>;
  const meta = root.meta;
  if (!Array.isArray(root.candles) || !meta || typeof meta !== 'object') return null;

  const candles = root.candles.filter(isCandle);
  if (candles.length < 20 || meta.mode !== 'live') return null;
  if (typeof meta.symbol !== 'string' || !findInstrument(meta.symbol)) return null;

  return {
    candles,
    meta: {
      provider: typeof meta.provider === 'string' ? meta.provider : 'twelve-data',
      providerLabel: typeof meta.providerLabel === 'string' ? meta.providerLabel : 'Twelve Data',
      mode: 'live',
      symbol: meta.symbol,
      timeframe: meta.timeframe ?? '4h',
      asOf: typeof meta.asOf === 'string' ? meta.asOf : new Date().toISOString(),
    },
  };
}

function sampleSeries(symbol: string, timeframe: Timeframe): CandleSeries {
  const instrument = requireInstrument(symbol);
  const spec = getTimeframe(timeframe);
  return {
    candles: spec ? demoCandles(spec, instrument) : [],
    meta: {
      provider: 'demo',
      providerLabel: 'Sample data',
      mode: 'sample',
      symbol,
      timeframe,
      asOf: new Date(DEMO_CANDLE_END * 1000).toISOString(),
    },
  };
}

function readCache(symbol: string, timeframe: Timeframe): CandleSeries | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(cacheKey(symbol, timeframe));
    if (!raw) return null;

    const series = parseSeries(JSON.parse(raw));
    if (!series || series.meta.timeframe !== timeframe) return null;

    const age = Date.now() - Date.parse(series.meta.asOf);
    if (!Number.isFinite(age) || age > CACHE_MAX_AGE_MS) return null;
    return series;
  } catch {
    return null;
  }
}

function writeCache(series: CandleSeries): void {
  try {
    window.localStorage.setItem(cacheKey(series.meta.symbol, series.meta.timeframe), JSON.stringify(series));
  } catch {
    // Storage is best-effort; charts still work without it.
  }
}

function createEntry(symbol: string, timeframe: Timeframe): Entry {
  const cached = readCache(symbol, timeframe);
  return {
    state: cached
      ? { series: cached, status: 'ready', error: null, isLive: true }
      : { series: sampleSeries(symbol, timeframe), status: 'loading', error: null, isLive: false },
    listeners: new Set(),
    timer: null,
    inFlight: null,
    backoffFactor: 1,
  };
}

function entryFor(symbol: string, timeframe: Timeframe): Entry {
  const key = entryKey(symbol, timeframe);
  const existing = entries.get(key);
  if (existing) return existing;

  const created = createEntry(symbol, timeframe);
  entries.set(key, created);
  return created;
}

function readError(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const error = (payload as { error?: unknown }).error;
  if (!error || typeof error !== 'object') return null;
  const message = (error as { message?: unknown }).message;
  return typeof message === 'string' ? message : null;
}

async function fetchSeries(symbol: string, timeframe: Timeframe): Promise<CandleSeries> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(
      `/api/candles?symbol=${encodeURIComponent(symbol)}&timeframe=${timeframe}`,
      { signal: controller.signal, cache: 'no-store', headers: { accept: 'application/json' } },
    );
    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(readError(payload) ?? `Candle request failed (HTTP ${response.status})`);
    }

    const series = parseSeries(payload);
    if (!series) throw new Error('Candle response could not be read');
    return series;
  } finally {
    clearTimeout(timeout);
  }
}

function emit(entry: Entry, next: CandleState): void {
  entry.state = next;
  entry.listeners.forEach((listener) => listener());
}

export function getCandleState(symbol: string, timeframe: Timeframe): CandleState {
  return entryFor(symbol, timeframe).state;
}

export function refreshCandles(symbol: string, timeframe: Timeframe): Promise<void> {
  const entry = entryFor(symbol, timeframe);
  if (entry.inFlight) return entry.inFlight;
  if (typeof window === 'undefined') return Promise.resolve();

  entry.inFlight = (async () => {
    if (!entry.state.isLive) {
      emit(entry, { ...entry.state, status: 'loading', error: null });
    }

    try {
      const series = await fetchSeries(symbol, timeframe);
      writeCache(series);
      entry.backoffFactor = 1;
      emit(entry, { series, status: 'ready', error: null, isLive: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to reach the market data service';
      entry.backoffFactor = Math.min(entry.backoffFactor * 2, 32);
      if (entry.state.isLive) {
        emit(entry, { ...entry.state, status: 'error', error: message });
      } else {
        emit(entry, { series: sampleSeries(symbol, timeframe), status: 'error', error: message, isLive: false });
      }
    }
  })();

  return entry.inFlight.finally(() => {
    entry.inFlight = null;
    scheduleEntryPoll(entry, symbol, timeframe);
  });
}

function scheduleEntryPoll(entry: Entry, symbol: string, timeframe: Timeframe): void {
  if (entry.listeners.size === 0) return;
  if (entry.timer) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  const delay = Math.min(REFRESH_MS * entry.backoffFactor, 5 * 60_000);
  entry.timer = setTimeout(() => {
    entry.timer = null;
    void refreshCandles(symbol, timeframe);
  }, delay);
}

export function subscribeCandles(
  symbol: string,
  timeframe: Timeframe,
  listener: () => void,
): () => void {
  const entry = entryFor(symbol, timeframe);
  entry.listeners.add(listener);

  if (!entry.timer && !entry.inFlight) {
    void refreshCandles(symbol, timeframe);
  }

  const onVisibility = () => {
    if (document.hidden) {
      if (entry.timer) { clearTimeout(entry.timer); entry.timer = null; }
    } else {
      scheduleEntryPoll(entry, symbol, timeframe);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    entry.listeners.delete(listener);
    document.removeEventListener('visibilitychange', onVisibility);
    if (entry.listeners.size === 0 && entry.timer) {
      clearTimeout(entry.timer);
      entry.timer = null;
    }
  };
}
