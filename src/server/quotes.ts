import { createTtlCache } from '../lib/market/cache.js';
import { DEFAULT_QUOTE_SYMBOLS, findInstrument } from '../lib/market/instruments.js';
import { createTwelveDataProvider } from '../lib/market/twelveData.js';
import type { Instrument, MarketSnapshot } from '../types/market';
import { redactSecrets } from './redact.js';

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
  /** Seconds a shared cache may reuse this payload; omitted means no-store. */
  maxAge?: number;
  /** Extra seconds a CDN may serve stale while it revalidates. */
  staleWhileRevalidate?: number;
}

export interface QuoteSymbolSelection {
  instruments: Instrument[];
  /** Requested symbols that are not on the supported list. Never echoed back. */
  unknown: string[];
  /** More unique symbols than one provider call may bill. */
  overflow: boolean;
}

export function resolveQuoteInstruments(symbolsParam: string | null): QuoteSymbolSelection {
  const requested = (symbolsParam ?? '')
    .split(',')
    .map((symbol) => symbol.trim())
    .filter(Boolean);

  const symbols = requested.length > 0 ? requested : DEFAULT_QUOTE_SYMBOLS;
  const unique = [...new Set(symbols)];
  const capped = unique.slice(0, MAX_SYMBOLS);
  const unknown = capped.filter((symbol) => !findInstrument(symbol));

  return {
    instruments: capped
      .map((symbol) => findInstrument(symbol))
      .filter((instrument): instrument is Instrument => Boolean(instrument)),
    unknown,
    overflow: unique.length > MAX_SYMBOLS,
  };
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
  const selection = resolveQuoteInstruments(symbolsParam);
  if (selection.overflow) {
    return {
      status: 400,
      body: {
        error: {
          code: 'too_many_symbols',
          message: `One request may quote at most ${MAX_SYMBOLS} symbols.`,
        },
      },
    };
  }
  if (selection.unknown.length > 0) {
    return {
      status: 400,
      body: {
        error: { code: 'invalid_symbol', message: 'A requested symbol is not on the supported list.' },
      },
    };
  }
  if (selection.instruments.length === 0) {
    return {
      status: 400,
      body: { error: { code: 'invalid_symbol', message: 'No supported symbols were requested.' } },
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
    };
  }

  try {
    const snapshot = await getLiveSnapshot(apiKey, selection.instruments);
    return { status: 200, body: snapshot, maxAge: CACHE_TTL_MS / 1000, staleWhileRevalidate: 30 };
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
