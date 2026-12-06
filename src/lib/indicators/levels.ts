import type { Candle } from '../../types/candle';
import type { FibonacciAnalysis, FibonacciLevel, PivotLevels, SwingPoint } from '../../types/indicators';

const RETRACEMENTS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
const EXTENSIONS = [1.272, 1.618];

/**
 * Fractal swing detection: a swing high must be strictly higher than
 * `strength` bars on each side (mirrored for lows).
 */
export function swingPoints(
  candles: Candle[],
  strength = 2,
): { highs: SwingPoint[]; lows: SwingPoint[] } {
  const highs: SwingPoint[] = [];
  const lows: SwingPoint[] = [];

  for (let i = strength; i < candles.length - strength; i++) {
    let isHigh = true;
    let isLow = true;

    for (let offset = 1; offset <= strength; offset++) {
      if (candles[i].high <= candles[i - offset].high || candles[i].high <= candles[i + offset].high) {
        isHigh = false;
      }
      if (candles[i].low >= candles[i - offset].low || candles[i].low >= candles[i + offset].low) {
        isLow = false;
      }
      if (!isHigh && !isLow) break;
    }

    if (isHigh) {
      highs.push({ index: i, time: candles[i].time, price: candles[i].high, type: 'high' });
    }
    if (isLow) {
      lows.push({ index: i, time: candles[i].time, price: candles[i].low, type: 'low' });
    }
  }

  return { highs, lows };
}

/**
 * Fibonacci retracements of the dominant swing inside the lookback window,
 * plus extension targets beyond the swing end.
 */
export function fibonacci(candles: Candle[], lookback = 120): FibonacciAnalysis | null {
  if (candles.length < 10) return null;

  const start = Math.max(0, candles.length - lookback);
  let highIndex = start;
  let lowIndex = start;

  for (let i = start; i < candles.length; i++) {
    if (candles[i].high >= candles[highIndex].high) highIndex = i;
    if (candles[i].low <= candles[lowIndex].low) lowIndex = i;
  }

  const swingHigh: SwingPoint = {
    index: highIndex,
    time: candles[highIndex].time,
    price: candles[highIndex].high,
    type: 'high',
  };
  const swingLow: SwingPoint = {
    index: lowIndex,
    time: candles[lowIndex].time,
    price: candles[lowIndex].low,
    type: 'low',
  };

  const range = swingHigh.price - swingLow.price;
  if (!(range > 0)) return null;

  const direction: 'up' | 'down' = highIndex > lowIndex ? 'up' : 'down';
  const anchor = direction === 'up' ? swingHigh.price : swingLow.price;

  const levels: FibonacciLevel[] = RETRACEMENTS.map((ratio) => {
    const price = direction === 'up' ? anchor - range * ratio : anchor + range * ratio;
    return {
      ratio,
      label: ratio === 0 || ratio === 1 ? ratio.toFixed(1) : ratio.toFixed(3),
      price,
      kind: ratio === 0 || ratio === 1 ? 'anchor' : 'retracement',
    };
  });

  for (const ratio of EXTENSIONS) {
    const price = direction === 'up' ? anchor + range * (ratio - 1) : anchor - range * (ratio - 1);
    levels.push({ ratio, label: ratio.toFixed(3), price, kind: 'extension' });
  }

  return { swingHigh, swingLow, direction, range, levels };
}

/** Classic floor-trader pivots from the last completed candle. */
export function pivots(candles: Candle[]): PivotLevels | null {
  if (candles.length < 2) return null;

  const previous = candles[candles.length - 2];
  const pivot = (previous.high + previous.low + previous.close) / 3;
  const range = previous.high - previous.low;

  return {
    pivot,
    r1: 2 * pivot - previous.low,
    s1: 2 * pivot - previous.high,
    r2: pivot + range,
    s2: pivot - range,
    r3: previous.high + 2 * (pivot - previous.low),
    s3: previous.low - 2 * (previous.high - pivot),
  };
}

/** Price distance in pips. */
export function toPips(distance: number, pipSize: number): number {
  return distance / pipSize;
}
