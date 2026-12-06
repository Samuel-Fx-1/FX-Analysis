import { describe, expect, it } from 'vitest';
import { demoCandles } from '../../data/demo/candles';
import { getTimeframe } from '../market/timeframes';
import { requireInstrument } from '../market/instruments';
import { analyzeCandles } from './analyze';
import { ema, rollingStdDev, sma } from './series';

describe('sma', () => {
  it('leaves the warm-up window empty and averages the rest', () => {
    expect(sma([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });
});

describe('ema', () => {
  it('seeds with the SMA and applies the smoothing factor', () => {
    // period 2, seed = 1.5, next = 3 * 2/3 + 1.5 * 1/3 = 2.5
    const result = ema([1, 2, 3], 2);
    expect(result[0]).toBeNull();
    expect(result[1]).toBeCloseTo(1.5, 8);
    expect(result[2]).toBeCloseTo(2.5, 8);
  });

  it('returns an empty series when there is not enough data', () => {
    expect(ema([1, 2], 5)).toEqual([null, null]);
  });
});

describe('rollingStdDev', () => {
  it('is zero for a constant window and positive otherwise', () => {
    const flat = rollingStdDev([2, 2, 2, 2], 2);
    expect(flat[3]).toBeCloseTo(0, 8);

    const varied = rollingStdDev([1, 3], 2);
    expect(varied[1]).toBeCloseTo(1, 8);
  });
});

describe('analyzeCandles', () => {
  const instrument = requireInstrument('EUR/USD');
  const spec = getTimeframe('4h');
  const candles = demoCandles(spec!, instrument);

  it('computes indicators from the demo series', () => {
    const analysis = analyzeCandles(candles, '4h');
    expect(analysis).not.toBeNull();
    expect(analysis!.close).toBeCloseTo(candles[candles.length - 1].close, 8);
    expect(analysis!.ema.e50).not.toBeNull();
    expect(analysis!.atr14).not.toBeNull();
    expect(analysis!.rsi14).not.toBeNull();
    expect(analysis!.bollinger.series.upper.length).toBeGreaterThan(200);
    expect(analysis!.bollinger.series.upper.length).toBeLessThanOrEqual(candles.length);
    expect(analysis!.bollinger.series.upper.at(-1)).not.toBeNull();
  });

  it('returns null when there are not enough candles', () => {
    expect(analyzeCandles(candles.slice(0, 3), '4h')).toBeNull();
  });
});
