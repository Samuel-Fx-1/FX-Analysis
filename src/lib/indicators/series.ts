import type { Candle } from '../../types/candle';

type Series = (number | null)[];

/** Simple moving average; leading values are null until the window is full. */
export function sma(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(null);
  if (period <= 0) return out;

  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

/** Exponential moving average, seeded with the SMA of the first window. */
export function ema(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(null);
  if (period <= 0 || values.length < period) return out;

  const seed = values.slice(0, period).reduce((sum, value) => sum + value, 0) / period;
  const multiplier = 2 / (period + 1);
  out[period - 1] = seed;

  let previous = seed;
  for (let i = period; i < values.length; i++) {
    previous = values[i] * multiplier + previous * (1 - multiplier);
    out[i] = previous;
  }
  return out;
}

/** EMA over the non-null tail of an existing series, re-aligned to it. */
export function emaOfSeries(series: Series, period: number): Series {
  const out: Series = series.map(() => null);
  const start = series.findIndex((value) => value !== null);
  if (start === -1) return out;

  const compact = series.slice(start).map((value) => value as number);
  const computed = ema(compact, period);
  for (let i = 0; i < computed.length; i++) {
    out[start + i] = computed[i];
  }
  return out;
}

/** Population standard deviation over a rolling window. */
export function rollingStdDev(values: number[], period: number): Series {
  const out: Series = new Array(values.length).fill(null);
  if (period <= 0) return out;

  for (let i = period - 1; i < values.length; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += values[j];
    const mean = sum / period;

    let variance = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = values[j] - mean;
      variance += diff * diff;
    }
    out[i] = Math.sqrt(variance / period);
  }
  return out;
}

/** Wilder's RSI. */
export function rsi(values: number[], period = 14): Series {
  const out: Series = new Array(values.length).fill(null);
  if (values.length <= period) return out;

  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= period; i++) {
    const change = values[i] - values[i - 1];
    if (change >= 0) gainSum += change;
    else lossSum -= change;
  }

  let averageGain = gainSum / period;
  let averageLoss = lossSum / period;
  out[period] = averageLoss === 0 ? 100 : 100 - 100 / (1 + averageGain / averageLoss);

  for (let i = period + 1; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? -change : 0;
    averageGain = (averageGain * (period - 1) + gain) / period;
    averageLoss = (averageLoss * (period - 1) + loss) / period;
    out[i] = averageLoss === 0 ? 100 : 100 - 100 / (1 + averageGain / averageLoss);
  }
  return out;
}

function smoothSeries(series: Series, period: number): Series {
  const out: Series = series.map(() => null);
  const start = series.findIndex((value) => value !== null);
  if (start === -1) return out;

  for (let i = start; i < series.length; i++) {
    if (i - start + 1 < period) continue;
    let sum = 0;
    let valid = true;
    for (let j = i - period + 1; j <= i; j++) {
      const value = series[j];
      if (value === null) {
        valid = false;
        break;
      }
      sum += value;
    }
    if (valid) out[i] = sum / period;
  }
  return out;
}

/** Slow stochastic %K and %D, default (14, 3, 3). */
export function stochastic(
  candles: Candle[],
  period = 14,
  kSmoothing = 3,
  dSmoothing = 3,
): { k: Series; d: Series } {
  const raw: Series = candles.map(() => null);

  for (let i = period - 1; i < candles.length; i++) {
    let highest = -Infinity;
    let lowest = Infinity;
    for (let j = i - period + 1; j <= i; j++) {
      if (candles[j].high > highest) highest = candles[j].high;
      if (candles[j].low < lowest) lowest = candles[j].low;
    }
    const range = highest - lowest;
    raw[i] = range === 0 ? 50 : ((candles[i].close - lowest) / range) * 100;
  }

  const k = smoothSeries(raw, kSmoothing);
  const d = smoothSeries(k, dSmoothing);
  return { k, d };
}

export function macd(
  values: number[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9,
): { macd: Series; signal: Series; histogram: Series } {
  const fast = ema(values, fastPeriod);
  const slow = ema(values, slowPeriod);

  const macdLine: Series = values.map((_, index) => {
    const fastValue = fast[index];
    const slowValue = slow[index];
    if (fastValue === null || slowValue === null) return null;
    return fastValue - slowValue;
  });

  const signal = emaOfSeries(macdLine, signalPeriod);
  const histogram: Series = macdLine.map((value, index) => {
    const signalValue = signal[index];
    if (value === null || signalValue === null) return null;
    return value - signalValue;
  });

  return { macd: macdLine, signal, histogram };
}

export function trueRange(candles: Candle[]): number[] {
  return candles.map((candle, index) => {
    if (index === 0) return candle.high - candle.low;
    const previousClose = candles[index - 1].close;
    return Math.max(
      candle.high - candle.low,
      Math.abs(candle.high - previousClose),
      Math.abs(candle.low - previousClose),
    );
  });
}

/** Wilder's Average True Range. */
export function atr(candles: Candle[], period = 14): Series {
  const ranges = trueRange(candles);
  const out: Series = candles.map(() => null);
  if (candles.length < period) return out;

  let sum = 0;
  for (let i = 0; i < period; i++) sum += ranges[i];
  let previous = sum / period;
  out[period - 1] = previous;

  for (let i = period; i < ranges.length; i++) {
    previous = (previous * (period - 1) + ranges[i]) / period;
    out[i] = previous;
  }
  return out;
}

export function bollinger(
  values: number[],
  period = 20,
  multiplier = 2,
): { upper: Series; middle: Series; lower: Series } {
  const middle = sma(values, period);
  const deviation = rollingStdDev(values, period);

  const upper: Series = values.map((_, index) => {
    const mean = middle[index];
    const sd = deviation[index];
    return mean === null || sd === null ? null : mean + multiplier * sd;
  });
  const lower: Series = values.map((_, index) => {
    const mean = middle[index];
    const sd = deviation[index];
    return mean === null || sd === null ? null : mean - multiplier * sd;
  });

  return { upper, middle, lower };
}

/** Keltner channel: EMA of close ± multiplier × ATR. */
export function keltner(
  candles: Candle[],
  period = 20,
  multiplier = 2,
): { upper: Series; middle: Series; lower: Series } {
  const closes = candles.map((candle) => candle.close);
  const middle = ema(closes, period);
  const averageRange = atr(candles, period);

  const upper: Series = candles.map((_, index) => {
    const mean = middle[index];
    const range = averageRange[index];
    return mean === null || range === null ? null : mean + multiplier * range;
  });
  const lower: Series = candles.map((_, index) => {
    const mean = middle[index];
    const range = averageRange[index];
    return mean === null || range === null ? null : mean - multiplier * range;
  });

  return { upper, middle, lower };
}
