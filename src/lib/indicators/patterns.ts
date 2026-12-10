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

function isBull(candle: Candle): boolean {
  return candle.close > candle.open;
}

function isBear(candle: Candle): boolean {
  return candle.close < candle.open;
}

function upperWick(candle: Candle): number {
  return candle.high - Math.max(candle.open, candle.close);
}

function lowerWick(candle: Candle): number {
  return Math.min(candle.open, candle.close) - candle.low;
}

function bodyRatio(candle: Candle): number {
  const r = range(candle);
  return r <= 0 ? 0 : body(candle) / r;
}

function mid(candle: Candle): number {
  return (candle.open + candle.close) / 2;
}

/** Simple trend read over the last few closes before index. */
function trend(candles: Candle[], index: number, lookback = 5): 'up' | 'down' | 'flat' {
  const start = Math.max(0, index - lookback);
  const slice = candles.slice(start, index);
  if (slice.length < 2) return 'flat';
  const first = slice[0].close;
  const last = slice[slice.length - 1].close;
  if (last > first * 1.002) return 'up';
  if (last < first * 0.998) return 'down';
  return 'flat';
}

function approxEqual(a: number, b: number, tolerance = 0.0005): boolean {
  const scale = Math.max(Math.abs(a), Math.abs(b), 1e-9);
  return Math.abs(a - b) / scale <= tolerance;
}

export function detectPatterns(candles: Candle[], lookback = 45): DetectedPattern[] {
  const found: DetectedPattern[] = [];
  const start = Math.max(2, candles.length - lookback);

  for (let index = start; index < candles.length; index += 1) {
    const candle = candles[index];
    const prev = candles[index - 1];
    const prev2 = index >= 2 ? candles[index - 2] : null;
    const tall = range(candle);
    if (tall <= 0) continue;

    const br = bodyRatio(candle);
    const uw = upperWick(candle);
    const lw = lowerWick(candle);
    const cb = body(candle);
    const t = trend(candles, index);

    // --- Single-candle formations ---

    if (br <= 0.1) {
      if (uw >= lw * 2 && lw <= cb * 1.5) {
        found.push({ index, time: candle.time, label: 'Gravestone doji', direction: 'bearish', detail: 'Doji with a long upper wick and little lower wick — rejection of higher prices.' });
      } else if (lw >= uw * 2 && uw <= cb * 1.5) {
        found.push({ index, time: candle.time, label: 'Dragonfly doji', direction: 'bullish', detail: 'Doji with a long lower wick and little upper wick — rejection of lower prices.' });
      } else if (uw >= cb * 3 && lw >= cb * 3) {
        found.push({ index, time: candle.time, label: 'Long-legged doji', direction: 'neutral', detail: 'Doji with long wicks on both sides — strong indecision.' });
      } else {
        found.push({ index, time: candle.time, label: 'Doji', direction: 'neutral', detail: 'Open and close are within 10% of the candle range — indecision, not a direction.' });
      }
    }

    if (br <= 0.3 && uw >= cb && lw >= cb && br > 0.1) {
      found.push({ index, time: candle.time, label: 'Spinning top', direction: 'neutral', detail: 'Small body with wicks on both sides — indecision.' });
    }

    if (lw >= cb * 2 && uw <= cb && br < 0.4) {
      if (t === 'down') {
        found.push({ index, time: candle.time, label: 'Hammer', direction: 'bullish', detail: 'Long lower wick and small body near the top — potential bottom after a downtrend.' });
      } else if (t === 'up') {
        found.push({ index, time: candle.time, label: 'Hanging man', direction: 'bearish', detail: 'Same shape as a hammer but after an uptrend — potential top.' });
      }
    }

    if (uw >= cb * 2 && lw <= cb && br < 0.4) {
      if (t === 'up') {
        found.push({ index, time: candle.time, label: 'Shooting star', direction: 'bearish', detail: 'Long upper wick and small body near the bottom — rejection of higher prices.' });
      } else if (t === 'down') {
        found.push({ index, time: candle.time, label: 'Inverted hammer', direction: 'bullish', detail: 'Same shape as a shooting star but after a downtrend — potential bottom.' });
      }
    }

    if (br >= 0.95) {
      found.push({
        index,
        time: candle.time,
        label: isBull(candle) ? 'Bullish marubozu' : 'Bearish marubozu',
        direction: isBull(candle) ? 'bullish' : 'bearish',
        detail: 'Long body with almost no wicks — strong conviction in that direction.',
      });
    }

    // --- Two-candle formations ---

    if (prev) {
      const prevBody = body(prev);
      const prevRange = range(prev);
      if (prevRange > 0) {
        if (candle.high < prev.high && candle.low > prev.low) {
          found.push({ index, time: candle.time, label: 'Inside bar', direction: 'neutral', detail: 'The current range sits entirely inside the previous bar — compression.' });
        }

        const bullishEngulf =
          isBull(candle) &&
          isBear(prev) &&
          cb > prevBody &&
          candle.close >= prev.open &&
          candle.open <= prev.close;
        const bearishEngulf =
          isBear(candle) &&
          isBull(prev) &&
          cb > prevBody &&
          candle.close <= prev.open &&
          candle.open >= prev.close;

        if (bullishEngulf) {
          found.push({ index, time: candle.time, label: 'Bullish engulfing', direction: 'bullish', detail: 'A higher close and a larger body swallow the previous down candle.' });
        }
        if (bearishEngulf) {
          found.push({ index, time: candle.time, label: 'Bearish engulfing', direction: 'bearish', detail: 'A lower close and a larger body swallow the previous up candle.' });
        }

        // Harami: small body contained inside previous body
        if (cb < prevBody * 0.5 && candle.high <= prev.high && candle.low >= prev.low) {
          if (isBear(prev) && isBull(candle)) {
            found.push({ index, time: candle.time, label: 'Bullish harami', direction: 'bullish', detail: 'Small bullish body inside a larger bearish body — potential reversal.' });
          } else if (isBull(prev) && isBear(candle)) {
            found.push({ index, time: candle.time, label: 'Bearish harami', direction: 'bearish', detail: 'Small bearish body inside a larger bullish body — potential reversal.' });
          }
        }

        // Dark cloud cover (bearish): prev bullish, curr bearish, opens above prev close, closes below midpoint of prev body
        if (isBull(prev) && isBear(candle) && candle.open > prev.close && candle.close < mid(prev) && candle.close > prev.open) {
          found.push({ index, time: candle.time, label: 'Dark cloud cover', direction: 'bearish', detail: 'Bearish candle closes past the midpoint of the prior bullish body.' });
        }

        // Piercing pattern (bullish): prev bearish, curr bullish, opens below prev close, closes above midpoint of prev body
        if (isBear(prev) && isBull(candle) && candle.open < prev.close && candle.close > mid(prev) && candle.close < prev.open) {
          found.push({ index, time: candle.time, label: 'Piercing pattern', direction: 'bullish', detail: 'Bullish candle closes past the midpoint of the prior bearish body.' });
        }

        // Tweezers
        if (approxEqual(prev.high, candle.high) && isBear(prev) && isBear(candle)) {
          found.push({ index, time: candle.time, label: 'Tweezers top', direction: 'bearish', detail: 'Two nearby sessions with matching highs — resistance.' });
        }
        if (approxEqual(prev.low, candle.low) && isBull(prev) && isBull(candle)) {
          found.push({ index, time: candle.time, label: 'Tweezers bottom', direction: 'bullish', detail: 'Two nearby sessions with matching lows — support.' });
        }
      }
    }

    // --- Three-candle formations ---

    if (prev && prev2) {
      // Morning star: bearish large, small star, bullish large
      if (
        isBear(prev2) && body(prev2) > 0 &&
        body(prev) < body(prev2) * 0.4 &&
        isBull(candle) && body(candle) > body(prev2) * 0.5 &&
        candle.close > mid(prev2)
      ) {
        found.push({ index, time: candle.time, label: 'Morning star', direction: 'bullish', detail: 'Three-candle bottom reversal: bearish, star, bullish.' });
      }

      // Evening star: bullish large, small star, bearish large
      if (
        isBull(prev2) && body(prev2) > 0 &&
        body(prev) < body(prev2) * 0.4 &&
        isBear(candle) && body(candle) > body(prev2) * 0.5 &&
        candle.close < mid(prev2)
      ) {
        found.push({ index, time: candle.time, label: 'Evening star', direction: 'bearish', detail: 'Three-candle top reversal: bullish, star, bearish.' });
      }

      // Three white soldiers
      if (isBull(prev2) && isBull(prev) && isBull(candle) && body(prev2) > 0 && body(prev) > 0 && body(candle) > 0 &&
          prev.close > prev2.close && candle.close > prev.close &&
          prev.open >= prev2.open && prev.open <= prev2.close &&
          candle.open >= prev.open && candle.open <= prev.close) {
        found.push({ index, time: candle.time, label: 'Three white soldiers', direction: 'bullish', detail: 'Three consecutive bullish candles with rising closes — strong buying.' });
      }

      // Three black crows
      if (isBear(prev2) && isBear(prev) && isBear(candle) && body(prev2) > 0 && body(prev) > 0 && body(candle) > 0 &&
          prev.close < prev2.close && candle.close < prev.close &&
          prev.open <= prev2.open && prev.open >= prev2.close &&
          candle.open <= prev.open && candle.open >= prev.close) {
        found.push({ index, time: candle.time, label: 'Three black crows', direction: 'bearish', detail: 'Three consecutive bearish candles with falling closes — strong selling.' });
      }
    }
  }

  return found.sort((a, b) => b.index - a.index).slice(0, 8);
}
