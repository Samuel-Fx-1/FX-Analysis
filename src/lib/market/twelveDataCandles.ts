import type { Candle, CandleMeta } from '../../types/candle.js';
import type { Instrument } from '../../types/market.js';
import type { TimeframeSpec } from './timeframes.js';

const TIME_SERIES_ENDPOINT = 'https://api.twelvedata.com/time_series';

interface TwelveDataBar {
  datetime?: string;
  open?: string;
  high?: string;
  low?: string;
  close?: string;
  volume?: string;
}

function parseTime(datetime: string): number | null {
  const normalized = datetime.includes('T') ? datetime : datetime.replace(' ', 'T');
  const hasClock = normalized.includes(':');
  const parsed = Date.parse(hasClock ? `${normalized}Z` : `${normalized}T00:00:00Z`);
  if (Number.isNaN(parsed)) return null;
  return Math.floor(parsed / 1000);
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || value.trim() === '') return null;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseBars(payload: unknown): Candle[] {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Twelve Data returned an unexpected response');
  }
  const root = payload as { status?: string; message?: string; values?: unknown };

  if (root.status === 'error') {
    throw new Error(typeof root.message === 'string' ? root.message : 'Twelve Data returned an error');
  }
  if (!Array.isArray(root.values)) return [];

  const byTime = new Map<number, Candle>();
  for (const raw of root.values as TwelveDataBar[]) {
    if (!raw || typeof raw.datetime !== 'string') continue;

    const time = parseTime(raw.datetime);
    const open = toNumber(raw.open);
    const high = toNumber(raw.high);
    const low = toNumber(raw.low);
    const close = toNumber(raw.close);
    if (time === null || open === null || high === null || low === null || close === null) continue;

    byTime.set(time, {
      time,
      open,
      high,
      low,
      close,
      volume: toNumber(raw.volume) ?? undefined,
    });
  }

  return [...byTime.values()].sort((a, b) => a.time - b.time);
}

/** Server-side only: reads OHLC bars for the instrument's primary symbol. */
export async function fetchCandles(options: {
  apiKey: string;
  fetchImpl?: typeof fetch;
  instrument: Instrument;
  timeframe: TimeframeSpec;
}): Promise<{ candles: Candle[]; meta: CandleMeta }> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const { instrument, timeframe } = options;

  const params = new URLSearchParams({
    symbol: instrument.providerSymbol,
    interval: timeframe.providerInterval,
    outputsize: String(timeframe.outputsize),
    order: 'asc',
    timezone: 'UTC',
    apikey: options.apiKey,
  });

  const response = await fetchImpl(`${TIME_SERIES_ENDPOINT}?${params.toString()}`, {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Twelve Data request failed (HTTP ${response.status})`);
  }

  const candles = parseBars(await response.json());
  if (candles.length === 0) {
    throw new Error('Twelve Data returned no candles for this interval');
  }

  const last = candles[candles.length - 1];
  return {
    candles,
    meta: {
      provider: 'twelve-data',
      providerLabel: 'Twelve Data',
      mode: 'live',
      symbol: instrument.symbol,
      timeframe: timeframe.id,
      asOf: new Date(last.time * 1000).toISOString(),
    },
  };
}
