import { describe, expect, it } from 'vitest';
import type { Candle } from '../../types/candle';
import { detectPatterns } from './patterns';

function makeCandles(series: { o: number; h: number; l: number; c: number }[]): Candle[] {
  return series.map((s, i) => ({ time: 1_700_000_000 + i * 3600, open: s.o, high: s.h, low: s.l, close: s.c }));
}

describe('detectPatterns', () => {
  it('detects a doji', () => {
    const candles = makeCandles([
      { o: 1.1, h: 1.11, l: 1.09, c: 1.1001 },
    ]);
    // pad
    for (let i = 0; i < 5; i++) candles.unshift({ time: 1_700_000_000 - (i + 1) * 3600, open: 1.1, high: 1.101, low: 1.099, close: 1.1 });
    const patterns = detectPatterns(candles);
    expect(patterns.some((p) => p.label.toLowerCase().includes('doji'))).toBe(true);
  });

  it('detects bullish engulfing', () => {
    const candles = makeCandles([
      { o: 1.12, h: 1.125, l: 1.115, c: 1.116 }, // bearish
      { o: 1.115, h: 1.13, l: 1.114, c: 1.128 }, // bullish engulfing
    ]);
    for (let i = 0; i < 5; i++) candles.unshift({ time: 1_700_000_000 - (i + 1) * 3600, open: 1.12, high: 1.121, low: 1.119, close: 1.12 });
    const patterns = detectPatterns(candles);
    expect(patterns.some((p) => p.label === 'Bullish engulfing')).toBe(true);
  });

  it('detects hammer in a downtrend', () => {
    const base = 1.2;
    const candles: Candle[] = [];
    for (let i = 0; i < 6; i++) {
      candles.push({ time: 1_700_000_000 + i * 3600, open: base - i * 0.01, high: base - i * 0.01 + 0.001, low: base - i * 0.01 - 0.001, close: base - (i + 1) * 0.01 });
    }
    // hammer candle
    candles.push({ time: 1_700_000_000 + 6 * 3600, open: 1.14, high: 1.142, low: 1.12, close: 1.141 });
    const patterns = detectPatterns(candles);
    expect(patterns.some((p) => p.label === 'Hammer')).toBe(true);
  });

  it('returns at most 8 patterns', () => {
    const candles = makeCandles(Array.from({ length: 60 }, () => ({ o: 1.1, h: 1.12, l: 1.08, c: 1.11 })));
    const patterns = detectPatterns(candles);
    expect(patterns.length).toBeLessThanOrEqual(8);
  });

  it('sorts by index descending', () => {
    const candles = makeCandles(Array.from({ length: 20 }, (_, i) => ({ o: 1.1 + i * 0.001, h: 1.12 + i * 0.001, l: 1.08 + i * 0.001, c: 1.11 + i * 0.001 })));
    const patterns = detectPatterns(candles);
    for (let i = 1; i < patterns.length; i++) {
      expect(patterns[i].index).toBeLessThanOrEqual(patterns[i - 1].index);
    }
  });
});
