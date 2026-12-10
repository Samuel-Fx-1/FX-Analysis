import type { Candle } from '../../types/candle.js';
import type { Instrument } from '../../types/market.js';
import type { TimeframeSpec } from '../../lib/market/timeframes.js';
import { DEMO_TARGET_PRICE } from './prices.js';

/** Same fixed timestamp as the demo quotes, so every sample figure agrees. */
export const DEMO_CANDLE_END = Date.UTC(2025, 5, 25, 16, 0, 0) / 1000;

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFor(symbol: string, timeframe: string): number {
  const input = `${symbol}:${timeframe}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Deterministic sample candles so charts and indicators still work without an
 * API key. The same symbol and timeframe always produce the same series, and
 * the final close matches the demo quote.
 */
export function demoCandles(spec: TimeframeSpec, instrument: Instrument): Candle[] {
  const count = Math.min(spec.outputsize, 320);
  const target = DEMO_TARGET_PRICE[instrument.symbol] ?? 1;
  const random = mulberry32(seedFor(instrument.symbol, spec.id));
  const seconds = spec.seconds;
  const startTime = DEMO_CANDLE_END - (count - 1) * seconds;

  const startPrice = target * 0.958;
  const volatility = 0.00065 * Math.sqrt(seconds / 3600);

  const raw: Candle[] = [];
  let price = startPrice;

  for (let i = 0; i < count; i++) {
    const open = price;
    const shock = (random() - 0.5) * 2 * volatility * open;
    const close = open + shock;
    const wick = volatility * open * 0.6;

    raw.push({
      time: startTime + i * seconds,
      open,
      high: Math.max(open, close) + random() * wick,
      low: Math.min(open, close) - random() * wick,
      close,
      volume: Math.round(1200 + random() * 4800),
    });

    price = close;
  }

  // Ramp the whole series so the final close matches the demo quote exactly.
  const correction = target - raw[raw.length - 1].close;

  return raw.map((candle, index) => {
    const shift = correction * (index / (raw.length - 1));
    const open = candle.open + shift;
    const close = candle.close + shift;
    return {
      ...candle,
      open,
      close,
      high: Math.max(candle.high + shift, open, close),
      low: Math.min(candle.low + shift, open, close),
    };
  });
}
