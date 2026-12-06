import type { Candle, Timeframe } from '../../types/candle';
import type { TechnicalAnalysis } from '../../types/indicators';
import type { Instrument } from '../../types/market';

export type Bias = 'bullish' | 'bearish' | 'neutral';

export interface ScoreContribution {
  key: string;
  label: string;
  points: number;
  max: number;
  reason: string;
}

export interface TradePlan {
  direction: 'long' | 'short';
  entryLow: number;
  entryHigh: number;
  entryMid: number;
  stop: number;
  target1: number;
  target2: number;
  stopPips: number;
  target1Pips: number;
  target2Pips: number;
  riskReward1: number;
  riskReward2: number;
}

export interface Scenario {
  id: string;
  label: string;
  /**
   * Rule-derived weight out of 100. Not an observed frequency: there is no
   * backtest behind it, so the UI must never call it a probability.
   */
  modelScore: number;
  condition: string;
  invalidation: string;
}

export interface AnalysisReport {
  symbol: string;
  label: string;
  timeframe: Timeframe;
  generatedAt: string;
  close: number;
  pipSize: number;
  bias: Bias;
  score: number;
  confidence: number;
  contributions: ScoreContribution[];
  plan: TradePlan | null;
  scenarios: Scenario[];
  support: number[];
  resistance: number[];
  summary: string;
  mode: 'live' | 'sample';
}

export interface BuildReportInput {
  instrument: Instrument;
  candles: Candle[];
  analysis: TechnicalAnalysis;
  daily: TechnicalAnalysis | null;
  higherTimeframe: TechnicalAnalysis | null;
  timeframe: Timeframe;
  mode: 'live' | 'sample';
  generatedAt?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, precision: number): number {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

function signed(value: number): string {
  return `${value >= 0 ? '+' : ''}${value}`;
}

function trendPoints(analysis: TechnicalAnalysis | null, max: number, label: string, key: string): ScoreContribution {
  if (!analysis || analysis.ema.e50 === null) {
    return { key, label, points: 0, max, reason: 'Not enough candles to evaluate this trend filter.' };
  }

  const close = analysis.close;
  const e50 = analysis.ema.e50;
  const e200 = analysis.ema.e200;
  const above = close > e50;
  const stack = e200 === null ? null : e50 > e200;

  if (stack === null) {
    const points = above ? max / 2 : -max / 2;
    return {
      key,
      label,
      points,
      max,
      reason: `Close ${above ? 'above' : 'below'} EMA 50; EMA 200 not available yet.`,
    };
  }

  const points = above === stack ? (above ? max : -max) : above ? max / 2 : -max / 2;
  return {
    key,
    label,
    points,
    max,
    reason: `Close ${above ? 'above' : 'below'} EMA 50 and EMA 50 ${stack ? 'above' : 'below'} EMA 200 — ${
      points === 0 ? 'mixed' : points > 0 ? 'bullish' : 'bearish'
    } trend filter.`,
  };
}

function emaStack(analysis: TechnicalAnalysis): ScoreContribution {
  const max = 15;
  const { e9, e21, e50 } = analysis.ema;
  if (e9 === null || e21 === null || e50 === null) {
    return { key: 'ema-stack', label: 'EMA stack (9/21/50)', points: 0, max, reason: 'Moving averages still warming up.' };
  }

  const stackedUp = analysis.close > e9 && e9 > e21 && e21 > e50;
  const stackedDown = analysis.close < e9 && e9 < e21 && e21 < e50;
  const points = stackedUp ? max : stackedDown ? -max : 0;
  return {
    key: 'ema-stack',
    label: 'EMA stack (9/21/50)',
    points,
    max,
    reason: stackedUp
      ? 'Close > EMA 9 > EMA 21 > EMA 50 — fully stacked bullish.'
      : stackedDown
        ? 'Close < EMA 9 < EMA 21 < EMA 50 — fully stacked bearish.'
        : 'EMAs are not in a clean stack, so no directional points are awarded.',
  };
}

function rsiScore(analysis: TechnicalAnalysis): ScoreContribution {
  const max = 15;
  if (analysis.rsi14 === null) {
    return { key: 'rsi', label: 'RSI (14)', points: 0, max, reason: 'RSI not available.' };
  }

  const points = clamp(((analysis.rsi14 - 50) / 20) * max, -max, max);
  return {
    key: 'rsi',
    label: 'RSI (14)',
    points,
    max,
    reason: `RSI ${analysis.rsi14.toFixed(1)} — ${signed(Number(points.toFixed(1)))} points versus the 50 midline.`,
  };
}

function macdScore(analysis: TechnicalAnalysis): ScoreContribution {
  const max = 10;
  const histogram = analysis.macd.histogram;
  if (histogram === null || analysis.atr14 === null || analysis.atr14 === 0) {
    return { key: 'macd', label: 'MACD histogram', points: 0, max, reason: 'MACD not available.' };
  }

  const normalized = histogram / analysis.atr14;
  const points = clamp(normalized * 40, -max, max);
  return {
    key: 'macd',
    label: 'MACD histogram',
    points,
    max,
    reason: `Histogram ${histogram >= 0 ? '+' : ''}${histogram.toFixed(5)} (${(normalized * 100).toFixed(1)}% of ATR) — ${
      histogram >= 0 ? 'bullish' : 'bearish'
    } momentum.`,
  };
}

function stochasticScore(analysis: TechnicalAnalysis): ScoreContribution {
  const max = 5;
  const { k, d } = analysis.stochastic;
  if (k === null || d === null) {
    return { key: 'stochastic', label: 'Stochastic (14,3,3)', points: 0, max, reason: 'Stochastic not available.' };
  }

  const points = k > d ? max : k < d ? -max : 0;
  return {
    key: 'stochastic',
    label: 'Stochastic (14,3,3)',
    points,
    max,
    reason: `%K ${k.toFixed(1)} ${k > d ? 'above' : 'below'} %D ${d.toFixed(1)} — ${
      k > d ? 'bullish' : 'bearish'
    } cross state.`,
  };
}

function structureScore(
  analysis: TechnicalAnalysis,
  candles: Candle[],
): ScoreContribution {
  const max = 15;
  const highs = analysis.swings.highs;
  const lows = analysis.swings.lows;
  const lastHigh = highs[0];
  const lastLow = lows[0];

  if (!lastHigh || !lastLow) {
    return { key: 'structure', label: 'Swing structure', points: 0, max, reason: 'No confirmed swings in the window.' };
  }

  let points = 0;
  let reason = `Last swing high ${lastHigh.price.toFixed(5)}, last swing low ${lastLow.price.toFixed(5)}.`;

  if (analysis.close > lastHigh.price) {
    points = max;
    reason = `Close ${analysis.close.toFixed(5)} broke above the last swing high ${lastHigh.price.toFixed(5)}.`;
  } else if (analysis.close < lastLow.price) {
    points = -max;
    reason = `Close ${analysis.close.toFixed(5)} broke below the last swing low ${lastLow.price.toFixed(5)}.`;
  } else {
    const midpoint = (lastHigh.price + lastLow.price) / 2;
    points = analysis.close >= midpoint ? max / 3 : -max / 3;
    reason = `Price ${analysis.close.toFixed(5)} is inside the ${lastLow.price.toFixed(5)}–${lastHigh.price.toFixed(5)} swing range, ${
      points > 0 ? 'above' : 'below'
    } its midpoint.`;
  }

  const recent = candles.slice(-3);
  if (recent.length === 3 && recent[2].close > recent[0].close && points > 0) {
    reason += ' Last three candles net higher.';
  }

  return { key: 'structure', label: 'Swing structure', points, max, reason };
}

function nearestBelow(candles: Candle[], price: number): number | null {
  let best: number | null = null;
  for (const candle of candles.slice(-80)) {
    if (candle.low < price && (best === null || candle.low > best)) best = candle.low;
  }
  return best;
}

function nearestAbove(candles: Candle[], price: number): number | null {
  let best: number | null = null;
  for (const candle of candles.slice(-80)) {
    if (candle.high > price && (best === null || candle.high < best)) best = candle.high;
  }
  return best;
}

function buildPlan(
  instrument: Instrument,
  candles: Candle[],
  analysis: TechnicalAnalysis,
  bias: Bias,
  close: number,
): TradePlan | null {
  if (analysis.atr14 === null || analysis.atr14 <= 0 || candles.length < 20) return null;

  const atr = analysis.atr14;
  const direction: 'long' | 'short' =
    bias === 'bearish' ? 'short' : bias === 'bullish' ? 'long' : close >= (analysis.pivots?.pivot ?? close) ? 'long' : 'short';

  const entryMid = direction === 'long' ? close - atr * 0.25 : close + atr * 0.25;
  const entryLow = direction === 'long' ? entryMid - atr * 0.15 : entryMid - atr * 0.05;
  const entryHigh = direction === 'long' ? entryMid + atr * 0.05 : entryMid + atr * 0.15;

  let stop: number;
  if (direction === 'long') {
    const swing = nearestBelow(candles, close);
    const atrStop = close - atr * 1.4;
    stop = Math.min(swing ?? atrStop, atrStop) - atr * 0.15;
  } else {
    const swing = nearestAbove(candles, close);
    const atrStop = close + atr * 1.4;
    stop = Math.max(swing ?? atrStop, atrStop) + atr * 0.15;
  }

  const risk = Math.abs(entryMid - stop);
  if (!(risk > 0)) return null;

  const target1 = direction === 'long' ? entryMid + risk * 1.5 : entryMid - risk * 1.5;
  const target2 = direction === 'long' ? entryMid + risk * 2.5 : entryMid - risk * 2.5;

  const precision = instrument.precision;
  return {
    direction,
    entryLow: roundTo(entryLow, precision),
    entryHigh: roundTo(entryHigh, precision),
    entryMid: roundTo(entryMid, precision),
    stop: roundTo(stop, precision),
    target1: roundTo(target1, precision),
    target2: roundTo(target2, precision),
    stopPips: Number((risk / instrument.pipSize).toFixed(1)),
    target1Pips: Number(((risk * 1.5) / instrument.pipSize).toFixed(1)),
    target2Pips: Number(((risk * 2.5) / instrument.pipSize).toFixed(1)),
    riskReward1: 1.5,
    riskReward2: 2.5,
  };
}

/**
 * Weights behind the scenario mix. Exported so the UI can describe the rule
 * from these numbers instead of restating them by hand, which would drift.
 */
export const SCENARIO_WEIGHTS = {
  continuationBase: 45,
  continuationPerPoint: 0.25,
  continuationMin: 30,
  continuationMax: 75,
  counterBase: 20,
  counterPerPoint: 0.1,
  counterMin: 10,
  counterMax: 35,
  /** The two directional cases never take more than this, leaving a range share. */
  directionalCeiling: 95,
} as const;

export function buildScenarios(score: number, plan: TradePlan | null): Scenario[] {
  const weights = SCENARIO_WEIGHTS;
  const aligned = clamp(
    weights.continuationBase + score * weights.continuationPerPoint,
    weights.continuationMin,
    weights.continuationMax,
  );
  const counter = clamp(
    weights.counterBase + Math.abs(score) * weights.counterPerPoint,
    weights.counterMin,
    weights.counterMax,
  );

  if (!plan) {
    return [
      { id: 'range', label: 'Range / no trade', modelScore: 100, condition: 'No ATR-based plan available.', invalidation: '—' },
    ];
  }

  const continuation = plan.direction === 'long' ? 'upward' : 'downward';

  // Round first, then give the remainder to the range case so the three model
  // scores always add up to exactly 100.
  const continuationScore = Math.round(aligned);
  let counterScore = Math.round(counter);
  if (continuationScore + counterScore > weights.directionalCeiling) {
    counterScore = Math.max(
      weights.counterMin,
      weights.directionalCeiling - continuationScore,
    );
  }
  const rangeScore = 100 - continuationScore - counterScore;

  return [
    {
      id: 'continuation',
      label: `${plan.direction === 'long' ? 'Bullish' : 'Bearish'} continuation`,
      modelScore: continuationScore,
      condition: `Price holds the ${plan.entryLow}–${plan.entryHigh} entry zone and moves ${continuation} through ${plan.target1}.`,
      invalidation: `A close beyond the invalidation level ${plan.stop} cancels the setup.`,
    },
    {
      id: 'counter',
      label: plan.direction === 'long' ? 'Bearish reversal' : 'Bullish reversal',
      modelScore: counterScore,
      condition: `Price rejects the entry zone and closes beyond ${plan.stop}, targeting the opposite side of the range.`,
      invalidation: `A reclaim of ${plan.entryMid} invalidates the reversal.`,
    },
    {
      id: 'range',
      label: 'Range / chop',
      modelScore: rangeScore,
      condition: `Price stays between ${plan.entryLow} and ${plan.target1} without a confirmed break.`,
      invalidation: `A decisive close outside either boundary ends the range case.`,
    },
  ];
}

/** Builds the full, auditable report from already-computed indicators. */
export function buildReport(input: BuildReportInput): AnalysisReport {
  const { instrument, candles, analysis, daily, higherTimeframe, timeframe, mode } = input;
  const close = analysis.close;

  const contributions: ScoreContribution[] = [
    trendPoints(analysis, 20, 'Trend filter (current)', 'trend-current'),
    trendPoints(daily, 20, 'Trend filter (daily)', 'trend-daily'),
    emaStack(analysis),
    rsiScore(analysis),
    macdScore(analysis),
    stochasticScore(analysis),
    structureScore(analysis, candles),
  ];

  const rawScore = contributions.reduce((sum, item) => sum + item.points, 0);
  const score = Number(clamp(rawScore, -100, 100).toFixed(1));
  const bias: Bias = score >= 20 ? 'bullish' : score <= -20 ? 'bearish' : 'neutral';

  const plan = buildPlan(instrument, candles, analysis, bias, close);
  const scenarios = buildScenarios(score, plan);

  const supports = [plan?.stop, analysis.pivots?.s1, analysis.fibonacci?.levels.find((level) => level.ratio === 0.618)?.price]
    .filter((value): value is number => typeof value === 'number' && value < close)
    .map((value) => roundTo(value, instrument.precision));
  const resistances = [plan?.target1, analysis.pivots?.r1, analysis.fibonacci?.levels.find((level) => level.ratio === 0.382)?.price]
    .filter((value): value is number => typeof value === 'number' && value > close)
    .map((value) => roundTo(value, instrument.precision));

  const confidence = Math.round(clamp(Math.abs(score), 0, 100));
  const topReasons = contributions
    .filter((item) => Math.abs(item.points) >= 5)
    .sort((a, b) => Math.abs(b.points) - Math.abs(a.points))
    .slice(0, 3);

  const summary = [
    `${instrument.label} reads ${bias} on the ${timeframe} timeframe with a rule score of ${signed(score)}/100 (confidence ${confidence}%).`,
    topReasons.length > 0
      ? `Main drivers: ${topReasons.map((item) => item.label.toLowerCase()).join(', ')}.`
      : 'No single rule carries a strong directional weight.',
    plan
      ? `ATR-based plan: ${plan.direction} ${plan.entryLow}–${plan.entryHigh}, stop ${plan.stop} (${plan.stopPips} ${instrument.pipLabel}s), targets ${plan.target1} and ${plan.target2}.`
      : 'No trade plan is available because the ATR or candle history is insufficient.',
    higherTimeframe ? `Higher-timeframe read: ${higherTimeframe.trend}.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return {
    symbol: instrument.symbol,
    label: instrument.label,
    timeframe,
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    close,
    pipSize: instrument.pipSize,
    bias,
    score,
    confidence,
    contributions,
    plan,
    scenarios,
    support: [...new Set(supports)],
    resistance: [...new Set(resistances)],
    summary,
    mode,
  };
}
