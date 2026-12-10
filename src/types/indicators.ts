import type { Timeframe } from './candle.js';

/** A single plotted series point, aligned to a candle timestamp. */
export interface IndicatorPoint {
  time: number;
  value: number;
}

export interface MacdAnalysis {
  macd: number | null;
  signal: number | null;
  histogram: number | null;
  series: {
    macd: IndicatorPoint[];
    signal: IndicatorPoint[];
    histogram: IndicatorPoint[];
  };
}

export interface BollingerAnalysis {
  upper: number | null;
  middle: number | null;
  lower: number | null;
  percentB: number | null;
  /** Band width as a percentage of the middle band. */
  bandwidth: number | null;
  series: {
    upper: IndicatorPoint[];
    middle: IndicatorPoint[];
    lower: IndicatorPoint[];
  };
}

export interface KeltnerAnalysis {
  upper: number | null;
  middle: number | null;
  lower: number | null;
}

export interface SwingPoint {
  index: number;
  time: number;
  price: number;
  type: 'high' | 'low';
}

export interface FibonacciLevel {
  ratio: number;
  label: string;
  price: number;
  kind: 'anchor' | 'retracement' | 'extension';
}

export interface FibonacciAnalysis {
  swingHigh: SwingPoint;
  swingLow: SwingPoint;
  direction: 'up' | 'down';
  range: number;
  levels: FibonacciLevel[];
}

export interface PivotLevels {
  pivot: number;
  r1: number;
  r2: number;
  r3: number;
  s1: number;
  s2: number;
  s3: number;
}

export interface TechnicalAnalysis {
  timeframe: Timeframe;
  candleCount: number;
  close: number;
  ema: {
    e9: number | null;
    e21: number | null;
    e50: number | null;
    e100: number | null;
    e200: number | null;
  };
  sma: {
    s50: number | null;
    s200: number | null;
  };
  rsi14: number | null;
  stochastic: { k: number | null; d: number | null };
  macd: MacdAnalysis;
  atr14: number | null;
  bollinger: BollingerAnalysis;
  keltner: KeltnerAnalysis;
  fibonacci: FibonacciAnalysis | null;
  pivots: PivotLevels | null;
  swings: { highs: SwingPoint[]; lows: SwingPoint[] };
  trend: 'bullish' | 'bearish' | 'neutral';
  series: {
    ema21: IndicatorPoint[];
    ema50: IndicatorPoint[];
  };
}
