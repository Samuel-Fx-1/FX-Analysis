import type { Candle } from '../../types/candle';

export type PatternDirection = 'bullish' | 'bearish' | 'neutral';

export interface DetectedPattern {
  index: number;
  time: number;
  label: string;
  direction: PatternDirection;
  detail: string;
}

function body(candle: Candle): number {
  return Math.abs(candle.close - candle.open);
}

function range(candle: Candle): number {
  return candle.high - candle.low;
}

/**
 * Fixed two-candle and single-candle rules over the supplied window. Patterns
 * are descriptive observations, not forecasts or trade signals.
 */
export function detectPatterns(candles: Candle[], lookback = 45): DetectedPattern[] {
  const found: DetectedPattern[] = [];
  const start = Math.max(2, candles.length - lookback);

  for (let index = start; index < candles.length; index += 1) {
    const candle = candles[index];
    const previous = candles[index - 1];
    const tall = range(candle);
    if (tall <= 0) continue;

    const candleBody = body(candle);
    const upperWick = candle.high - Math.max(candle.open, candle.close);
    const lowerWick = Math.min(candle.open, candle.close) - candle.low;

    if (candleBody / tall <= 0.1) {
      found.push({
        index,
        time: candle.time,
        label: 'Doji',
        direction: 'neutral',
        detail: 'Open and close are within 10% of the candle range — indecision, not a direction.',
      });
    }

    if (lowerWick >= candleBody * 2 && upperWick <= candleBody && candleBody / tall < 0.4) {
      found.push({
        index,
        time: candle.time,
        label: 'Hammer',
        direction: 'bullish',
        detail: 'Long lower wick and a small body near the top third of the range.',
      });
    }

    if (upperWick >= candleBody * 2 && lowerWick <= candleBody && candleBody / tall < 0.4) {
      found.push({
        index,
        time: candle.time,
        label: 'Shooting star',
        direction: 'bearish',
        detail: 'Long upper wick and a small body near the bottom third of the range.',
      });
    }

    if (candle.high < previous.high && candle.low > previous.low) {
      found.push({
        index,
        time: candle.time,
        label: 'Inside bar',
        direction: 'neutral',
        detail: 'The current range sits entirely inside the previous bar — compression.',
      });
    }

    const previousBody = body(previous);
    const bullishEngulf =
      candle.close > candle.open &&
      previous.close < previous.open &&
      candleBody > previousBody &&
      candle.close >= previous.open &&
      candle.open <= previous.close;
    const bearishEngulf =
      candle.close < candle.open &&
      previous.close > previous.open &&
      candleBody > previousBody &&
      candle.close <= previous.open &&
      candle.open >= previous.close;

    if (bullishEngulf) {
      found.push({
        index,
        time: candle.time,
        label: 'Bullish engulfing',
        direction: 'bullish',
        detail: 'A higher close and a larger body swallow the previous down candle.',
      });
    }
    if (bearishEngulf) {
      found.push({
        index,
        time: candle.time,
        label: 'Bearish engulfing',
        direction: 'bearish',
        detail: 'A lower close and a larger body swallow the previous up candle.',
      });
    }
  }

  return found.sort((a, b) => b.index - a.index).slice(0, 6);
}
