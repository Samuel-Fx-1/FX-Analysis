import type { Candle, Timeframe } from '../../types/candle';
import type { IndicatorPoint, TechnicalAnalysis } from '../../types/indicators';
import { fibonacci, pivots, swingPoints } from './levels';
import { atr, bollinger, ema, keltner, macd, rsi, sma, stochastic } from './series';

type Series = (number | null)[];

function toPoints(candles: Candle[], series: Series): IndicatorPoint[] {
  const points: IndicatorPoint[] = [];
  for (let i = 0; i < candles.length; i++) {
    const value = series[i];
    if (value !== null && Number.isFinite(value)) {
      points.push({ time: candles[i].time, value });
    }
  }
  return points;
}

function lastValue(series: Series): number | null {
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i] !== null) return series[i];
  }
  return null;
}

/** Computes every indicator the Technical Analysis section renders. */
export function analyzeCandles(candles: Candle[], timeframe: Timeframe): TechnicalAnalysis | null {
  if (candles.length < 20) return null;

  const closes = candles.map((candle) => candle.close);
  const close = closes[closes.length - 1];

  const ema9 = ema(closes, 9);
  const ema21 = ema(closes, 21);
  const ema50 = ema(closes, 50);
  const ema100 = ema(closes, 100);
  const ema200 = ema(closes, 200);
  const sma50 = sma(closes, 50);
  const sma200 = sma(closes, 200);

  const rsi14 = lastValue(rsi(closes, 14));
  const stochasticValues = stochastic(candles, 14, 3, 3);
  const macdValues = macd(closes, 12, 26, 9);

  const atrSeries = atr(candles, 14);
  const bollingerValues = bollinger(closes, 20, 2);
  const keltnerValues = keltner(candles, 20, 2);

  const bollingerUpper = lastValue(bollingerValues.upper);
  const bollingerMiddle = lastValue(bollingerValues.middle);
  const bollingerLower = lastValue(bollingerValues.lower);

  let percentB: number | null = null;
  if (bollingerUpper !== null && bollingerLower !== null) {
    const width = bollingerUpper - bollingerLower;
    percentB = width === 0 ? 0.5 : (close - bollingerLower) / width;
  }
  const bandwidth =
    bollingerUpper !== null && bollingerLower !== null && bollingerMiddle
      ? ((bollingerUpper - bollingerLower) / bollingerMiddle) * 100
      : null;

  const ema50Value = lastValue(ema50);
  const ema200Value = lastValue(ema200);
  let trend: TechnicalAnalysis['trend'] = 'neutral';
  if (ema50Value !== null) {
    const above = close > ema50Value && (ema200Value === null || ema50Value > ema200Value);
    const below = close < ema50Value && (ema200Value === null || ema50Value < ema200Value);
    trend = above ? 'bullish' : below ? 'bearish' : 'neutral';
  }

  const swings = swingPoints(candles, 2);

  return {
    timeframe,
    candleCount: candles.length,
    close,
    ema: {
      e9: lastValue(ema9),
      e21: lastValue(ema21),
      e50: ema50Value,
      e100: lastValue(ema100),
      e200: ema200Value,
    },
    sma: {
      s50: lastValue(sma50),
      s200: lastValue(sma200),
    },
    rsi14,
    stochastic: {
      k: lastValue(stochasticValues.k),
      d: lastValue(stochasticValues.d),
    },
    macd: {
      macd: lastValue(macdValues.macd),
      signal: lastValue(macdValues.signal),
      histogram: lastValue(macdValues.histogram),
      series: {
        macd: toPoints(candles, macdValues.macd),
        signal: toPoints(candles, macdValues.signal),
        histogram: toPoints(candles, macdValues.histogram),
      },
    },
    atr14: lastValue(atrSeries),
    bollinger: {
      upper: bollingerUpper,
      middle: bollingerMiddle,
      lower: bollingerLower,
      percentB,
      bandwidth,
      series: {
        upper: toPoints(candles, bollingerValues.upper),
        middle: toPoints(candles, bollingerValues.middle),
        lower: toPoints(candles, bollingerValues.lower),
      },
    },
    keltner: {
      upper: lastValue(keltnerValues.upper),
      middle: lastValue(keltnerValues.middle),
      lower: lastValue(keltnerValues.lower),
    },
    fibonacci: fibonacci(candles, 120),
    pivots: pivots(candles),
    swings: {
      highs: swings.highs.slice(-3).reverse(),
      lows: swings.lows.slice(-3).reverse(),
    },
    trend,
    series: {
      ema21: toPoints(candles, ema21),
      ema50: toPoints(candles, ema50),
    },
  };
}
