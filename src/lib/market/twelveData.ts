import type { Instrument, MarketDataProvider, ProviderQuotes, Quote } from '../../types/market.js';

const QUOTE_ENDPOINT = 'https://api.twelvedata.com/quote';

interface TwelveDataQuote {
  symbol?: string;
  name?: string;
  price?: string;
  close?: string;
  open?: string;
  high?: string;
  low?: string;
  previous_close?: string;
  change?: string;
  percent_change?: string;
  datetime?: string;
  timestamp?: number;
  status?: string;
  code?: number;
  message?: string;
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || value.trim() === '') return null;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toTimestamp(raw: TwelveDataQuote): string {
  if (typeof raw.timestamp === 'number' && Number.isFinite(raw.timestamp)) {
    return new Date(raw.timestamp * 1000).toISOString();
  }
  if (typeof raw.datetime === 'string') {
    const candidate = raw.datetime.includes('T') ? raw.datetime : `${raw.datetime.replace(' ', 'T')}Z`;
    const parsed = Date.parse(candidate);
    if (!Number.isNaN(parsed)) return new Date(parsed).toISOString();
  }
  return new Date().toISOString();
}

function isQuoteObject(value: unknown): value is TwelveDataQuote {
  return typeof value === 'object' && value !== null;
}

function parseBatch(payload: unknown, instruments: Instrument[]): ProviderQuotes {
  if (!isQuoteObject(payload)) {
    throw new Error('Twelve Data returned an unexpected response');
  }
  const root = payload as Record<string, unknown>;

  if (root.status === 'error') {
    throw new Error(typeof root.message === 'string' ? root.message : 'Twelve Data returned an error');
  }

  const bySymbol = new Map<string, TwelveDataQuote>();
  if (typeof root.symbol === 'string' && (root.close !== undefined || root.price !== undefined)) {
    bySymbol.set(root.symbol, root as TwelveDataQuote);
  } else {
    for (const [key, value] of Object.entries(root)) {
      if (isQuoteObject(value)) bySymbol.set(key, value);
    }
  }

  const warnings: string[] = [];
  const quotes: Quote[] = [];
  let newest = 0;

  for (const instrument of instruments) {
    const raw = bySymbol.get(instrument.providerSymbol);
    if (!raw) {
      warnings.push(`${instrument.symbol}: no data returned`);
      continue;
    }
    if (raw.status === 'error' || (raw.code !== undefined && raw.close === undefined)) {
      warnings.push(`${instrument.symbol}: ${raw.message ?? 'not available on this plan'}`);
      continue;
    }

    const price = toNumber(raw.close) ?? toNumber(raw.price);
    if (price === null) {
      warnings.push(`${instrument.symbol}: price missing from response`);
      continue;
    }

    const previousClose = toNumber(raw.previous_close);
    const change = toNumber(raw.change) ?? (previousClose === null ? 0 : price - previousClose);
    const changePercent =
      toNumber(raw.percent_change) ??
      (previousClose === null || previousClose === 0 ? 0 : (change / previousClose) * 100);
    const asOf = toTimestamp(raw);
    const asOfMs = Date.parse(asOf);
    if (!Number.isNaN(asOfMs) && asOfMs > newest) newest = asOfMs;

    quotes.push({
      symbol: instrument.symbol,
      label: instrument.label,
      price,
      change,
      changePercent,
      previousClose: previousClose ?? undefined,
      open: toNumber(raw.open) ?? undefined,
      high: toNumber(raw.high) ?? undefined,
      low: toNumber(raw.low) ?? undefined,
      asOf,
    });
  }

  return {
    quotes,
    asOf: newest > 0 ? new Date(newest).toISOString() : new Date().toISOString(),
    warnings,
  };
}

/** Server-side only: the API key must never be bundled into client code. */
export function createTwelveDataProvider(options: {
  apiKey: string;
  fetchImpl?: typeof fetch;
}): MarketDataProvider {
  const fetchImpl = options.fetchImpl ?? fetch;

  return {
    id: 'twelve-data',
    label: 'Twelve Data',
    mode: 'live',
    delayed: false,
    async getQuotes(instruments) {
      if (!options.apiKey) throw new Error('Twelve Data API key is not configured');

      const params = new URLSearchParams({
        symbol: instruments.map((instrument) => instrument.providerSymbol).join(','),
        apikey: options.apiKey,
      });

      const response = await fetchImpl(`${QUOTE_ENDPOINT}?${params.toString()}`, {
        headers: { accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`Twelve Data request failed (HTTP ${response.status})`);
      }

      return parseBatch(await response.json(), instruments);
    },
  };
}
