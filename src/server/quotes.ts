import { createTtlCache } from '../lib/market/cache';
import { DEFAULT_QUOTE_SYMBOLS, findInstrument } from '../lib/market/instruments';
import { createTwelveDataProvider } from '../lib/market/twelveData';
import type { Instrument, MarketSnapshot } from '../types/market';

/**
 * Twelve Data bills 1 credit per symbol, so the request is capped at 8 symbols
 * and cached for 55s — inside the free plan's 8 credits/minute.
 */
const CACHE_TTL_MS = 55_000;
const MAX_SYMBOLS = 8;

const cache = createTtlCache<MarketSnapshot>(CACHE_TTL_MS, 32);
const inFlight = new Map<string, Promise<MarketSnapshot>>();

export interface ApiResult {
  status: number;
  body: unknown;
  cacheable: boolean;
}

export function resolveQuoteInstruments(symbolsParam: string | null): Instrument[] {
  const requested = (symbolsParam ?? '')
    .split(',')
    .map((symbol) => symbol.trim())
    .filter(Boolean);

  const symbols = requested.length > 0 ? requested : DEFAULT_QUOTE_SYMBOLS;
  const unique = [...new Set(symbols)].slice(0, MAX_SYMBOLS);

  return unique
    .map((symbol) => findInstrument(symbol))
    .filter((instrument): instrument is Instrument => Boolean(instrument));
}

async function fetchSnapshot(apiKey: string, instruments: Instrument[], key: string): Promise<MarketSnapshot> {
  const provider = createTwelveDataProvider({ apiKey });
  const { quotes, asOf, warnings } = await provider.getQuotes(instruments);

  if (quotes.length === 0) {
    throw new Error('Twelve Data returned no usable quotes');
  }

  const snapshot: MarketSnapshot = {
    quotes,
    meta: {
      provider: provider.id,
      providerLabel: provider.label,
      mode: 'live',
      asOf,
      delayed: provider.delayed,
    },
    warnings,
  };

  cache.set(key, snapshot);
  return snapshot;
}

export async function getLiveSnapshot(apiKey: string, instruments: Instrument[]): Promise<MarketSnapshot> {
  const key = instruments.map((instrument) => instrument.symbol).join(',');
  const cached = cache.get(key);
  if (cached) return cached;

  const pending = inFlight.get(key);
  if (pending) return pending;

  const request = fetchSnapshot(apiKey, instruments, key);
  inFlight.set(key, request);
  try {
    return await request;
  } finally {
    inFlight.delete(key);
  }
}

export async function handleQuotesRequest(
  apiKey: string | undefined,
  symbolsParam: string | null = null,
): Promise<ApiResult> {
  const instruments = resolveQuoteInstruments(symbolsParam);
  if (instruments.length === 0) {
    return {
      status: 400,
      body: { error: { code: 'unknown_symbols', message: 'No known symbols were requested.' } },
      cacheable: false,
    };
  }

  if (!apiKey) {
    return {
      status: 503,
      body: {
        error: {
          code: 'not_configured',
          message: 'TWELVE_DATA_API_KEY is not set, so the app is rendering demo data.',
        },
      },
      cacheable: false,
    };
  }

  try {
    return { status: 200, body: await getLiveSnapshot(apiKey, instruments), cacheable: true };
  } catch (error) {
    return {
      status: 502,
      body: {
        error: {
          code: 'provider_error',
          message: error instanceof Error ? error.message : 'Market data provider failed',
        },
      },
      cacheable: false,
    };
  }
}
