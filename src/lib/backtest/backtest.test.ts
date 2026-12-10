import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Candle, Timeframe } from '../../types/candle';
import { demoCandles } from '../../data/demo/candles';
import { getTimeframe } from '../market/timeframes';
import { requireInstrument } from '../market/instruments';
import { runBacktest, formatReport } from './backtest';

function loadCandles(): { symbol: string; timeframe: string; candles: Candle[] } {
  const path = process.env.BACKTEST_CANDLES;
  if (path) {
    const raw = JSON.parse(readFileSync(path, 'utf8'));
    if (Array.isArray(raw)) {
      return { symbol: process.env.BACKTEST_SYMBOL ?? 'EUR/USD', timeframe: process.env.BACKTEST_TIMEFRAME ?? '4h', candles: raw as Candle[] };
    }
    return {
      symbol: raw.symbol ?? process.env.BACKTEST_SYMBOL ?? 'EUR/USD',
      timeframe: raw.timeframe ?? process.env.BACKTEST_TIMEFRAME ?? '4h',
      candles: raw.candles as Candle[],
    };
  }
  const symbol = process.env.BACKTEST_SYMBOL ?? 'EUR/USD';
  const tf = process.env.BACKTEST_TIMEFRAME ?? '4h';
  const instrument = requireInstrument(symbol);
  const spec = getTimeframe(tf)!;
  return { symbol, timeframe: tf, candles: demoCandles(spec, instrument) };
}

describe('backtest harness', () => {
  it('runs the rule engine over the series and reports metrics', () => {
    const { symbol, timeframe, candles } = loadCandles();
    const instrument = requireInstrument(symbol);
    const result = runBacktest(candles, instrument, timeframe as Timeframe, {
      lookback: 120,
      horizon: 20,
      minScore: 20,
    });

    // eslint-disable-next-line no-console
    console.log('\n' + formatReport(result));

    expect(result.trades.length).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(result.hitRate)).toBe(true);
    expect(Number.isFinite(result.avgR)).toBe(true);
    expect(Number.isFinite(result.maxDrawdown)).toBe(true);
    expect(result.maxDrawdown).toBeGreaterThanOrEqual(0);
  });

  it('is deterministic for the same input', () => {
    const { symbol, timeframe, candles } = loadCandles();
    const instrument = requireInstrument(symbol);
    const a = runBacktest(candles, instrument, timeframe as Timeframe, { lookback: 120, horizon: 20, minScore: 20 });
    const b = runBacktest(candles, instrument, timeframe as Timeframe, { lookback: 120, horizon: 20, minScore: 20 });
    expect(a.trades.length).toBe(b.trades.length);
    expect(a.hitRate).toBe(b.hitRate);
    expect(a.avgR).toBe(b.avgR);
    expect(a.maxDrawdown).toBe(b.maxDrawdown);
  });
});
