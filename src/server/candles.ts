import { createTtlCache } from '../lib/market/cache.js';
import { findInstrument } from '../lib/market/instruments.js';
import { getTimeframe } from '../lib/market/timeframes.js';
import { fetchCandles } from '../lib/market/twelveDataCandles.js';
import type { CandleSeries } from '../types/candle';
import type { ApiResult } from './quotes.js';
import { redactSecrets } from './redact.js';

/** One /time_series call costs 1 credit, so a 60s cache keeps usage minimal. */
const CACHE_TTL_MS = 60_000;
const cache = createTtlCache<CandleSeries>(CACHE_TTL_MS, 64);
const inFlight = new Map<string, Promise<CandleSeries>>();

async function loadCandles(
  apiKey: string,
  symbol: string,
  timeframeId: string,
  fetchImpl: typeof fetch,
): Promise<CandleSeries> {
  const timeframe = getTimeframe(timeframeId);
  if (!timeframe) throw new Error(`Unsupported timeframe: ${timeframeId}`);

  const instrument = findInstrument(symbol);
  if (!instrument) throw new Error(`Unsupported symbol: ${symbol}`);

  const key = `${instrument.symbol}:${timeframe.id}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const pending = inFlight.get(key);
  if (pending) return pending;

  const request = fetchCandles({ apiKey, fetchImpl, instrument, timeframe }).then(({ candles, meta }) => {
    const series: CandleSeries = { candles, meta };
    cache.set(key, series);
    return series;
  });

  inFlight.set(key, request);
  try {
    return await request;
  } finally {
    inFlight.delete(key);
  }
}

export async function handleCandlesRequest(
  timeframeId: string | null,
  symbol: string | null,
  apiKey: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<ApiResult> {
  const timeframe = getTimeframe(timeframeId);
  if (!timeframe) {
    return {
      status: 400,
      body: {
        error: { code: 'invalid_timeframe', message: 'Supported timeframes: 15m, 1h, 4h, 1d, 1w.' },
      },
    };
  }

  const instrument = symbol ? findInstrument(symbol) : undefined;
  if (!instrument) {
    return {
      status: 400,
      body: { error: { code: 'invalid_symbol', message: 'Unknown or missing symbol.' } },
    };
  }

  if (!apiKey) {
    return {
      status: 503,
      body: {
        error: {
          code: 'not_configured',
          message: 'TWELVE_DATA_API_KEY is not set, so the app is rendering demo candles.',
        },
      },
    };
  }

  try {
    const series = await loadCandles(apiKey, instrument.symbol, timeframe.id, fetchImpl);
    return { status: 200, body: series, maxAge: CACHE_TTL_MS / 1000, staleWhileRevalidate: 120 };
  } catch (error) {
    return {
      status: 502,
      body: {
        error: {
          code: 'provider_error',
          message: redactSecrets(
            error instanceof Error ? error.message : 'Market data provider failed',
            apiKey,
          ),
        },
      },
    };
  }
}
