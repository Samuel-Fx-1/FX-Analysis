import { describe, expect, it } from 'vitest';
import type { Candle } from '../../types/candle';
import { demoCandles } from '../../data/demo/candles';
import { analyzeCandles } from '../indicators/analyze';
import { requireInstrument } from '../market/instruments';
import { getTimeframe } from '../market/timeframes';
import { buildReport, buildScenarios, type AnalysisReport, type TradePlan } from './engine';

const instrument = requireInstrument('EUR/USD');

function reportFor(symbol: string): AnalysisReport {
  const target = requireInstrument(symbol);
  const h4 = demoCandles(getTimeframe('4h')!, target);
  const d1 = demoCandles(getTimeframe('1d')!, target);
  const w1 = demoCandles(getTimeframe('1w')!, target);
  const analysis = analyzeCandles(h4, '4h');
  const daily = analyzeCandles(d1, '1d');
  const weekly = analyzeCandles(w1, '1w');

  if (!analysis) throw new Error(`demo 4h series for ${symbol} should be analysable`);

  return buildReport({
    instrument: target,
    candles: h4,
    analysis,
    daily,
    higherTimeframe: weekly,
    timeframe: '4h',
    mode: 'sample',
    generatedAt: '2025-06-25T16:00:00Z',
  });
}

function demoReport(): AnalysisReport {
  return reportFor(instrument.symbol);
}

function trendingCandles(direction: 1 | -1): Candle[] {
  return Array.from({ length: 320 }, (_, index) => {
    const base = 1.2 + direction * index * 0.0005;
    return {
      time: 1_700_000_000 + index * 14_400,
      open: base,
      close: base + direction * 0.0004,
      high: base + 0.0008,
      low: base - 0.0008,
      volume: 1000,
    };
  });
}

describe('buildReport', () => {
  const report = demoReport();

  it('scores only inside -100..100 with seven bounded rules', () => {
    expect(report.score).toBeGreaterThanOrEqual(-100);
    expect(report.score).toBeLessThanOrEqual(100);
    expect(report.confidence).toBe(Math.round(Math.abs(report.score)));
    expect(report.contributions).toHaveLength(7);
    expect(report.contributions.reduce((sum, item) => sum + item.max, 0)).toBe(100);

    for (const item of report.contributions) {
      expect(Math.abs(item.points)).toBeLessThanOrEqual(item.max);
      expect(item.reason.length).toBeGreaterThan(0);
    }
  });

  it('derives the bias from the score thresholds', () => {
    const expected = report.score >= 20 ? 'bullish' : report.score <= -20 ? 'bearish' : 'neutral';
    expect(report.bias).toBe(expected);
  });

  it('builds a plan whose risk and reward are internally consistent', () => {
    const plan = report.plan;
    expect(plan).not.toBeNull();
    if (!plan) return;

    if (plan.direction === 'long') {
      expect(plan.stop).toBeLessThan(plan.entryMid);
      expect(plan.entryMid).toBeLessThan(plan.target1);
      expect(plan.target1).toBeLessThan(plan.target2);
    } else {
      expect(plan.stop).toBeGreaterThan(plan.entryMid);
      expect(plan.target1).toBeLessThan(plan.entryMid);
      expect(plan.target2).toBeLessThan(plan.target1);
    }

    expect(plan.riskReward1).toBe(1.5);
    expect(plan.riskReward2).toBe(2.5);
    expect(plan.stopPips).toBeGreaterThan(0);
    expect(plan.target1Pips / plan.stopPips).toBeCloseTo(1.5, 1);
    expect(plan.target2Pips / plan.stopPips).toBeCloseTo(2.5, 1);
  });

  it('makes scenario probabilities sum to exactly 100', () => {
    const total = report.scenarios.reduce((sum, scenario) => sum + scenario.probability, 0);
    expect(total).toBe(100);
    for (const scenario of report.scenarios) {
      expect(scenario.probability).toBeGreaterThanOrEqual(0);
      expect(scenario.probability).toBeLessThanOrEqual(100);
      expect(scenario.condition.length).toBeGreaterThan(0);
    }
  });

  it('lists supports below and resistances above the close', () => {
    expect(report.support.every((level) => level < report.close)).toBe(true);
    expect(report.resistance.every((level) => level > report.close)).toBe(true);
  });

  it('is deterministic for the same candles', () => {
    const again = demoReport();
    expect(again.score).toBe(report.score);
    expect(again.bias).toBe(report.bias);
    expect(again.plan?.stop).toBe(report.plan?.stop);
    expect(again.scenarios.map((scenario) => scenario.probability)).toEqual(
      report.scenarios.map((scenario) => scenario.probability),
    );
  });

  it('reports a bearish rule score for a steadily falling series', () => {
    const candles = trendingCandles(-1);
    const analysis = analyzeCandles(candles, '4h');
    expect(analysis).not.toBeNull();

    const bearish = buildReport({
      instrument,
      candles,
      analysis: analysis!,
      daily: null,
      higherTimeframe: null,
      timeframe: '4h',
      mode: 'sample',
      generatedAt: '2025-06-25T16:00:00Z',
    });

    expect(bearish.bias).not.toBe('bullish');
    expect(bearish.score).toBeLessThan(20);
    expect(bearish.plan?.direction).toBe('short');
  });
});

describe('buildScenarios', () => {
  const plan: TradePlan = {
    direction: 'long',
    entryLow: 1.0795,
    entryHigh: 1.0805,
    entryMid: 1.08,
    stop: 1.075,
    target1: 1.0875,
    target2: 1.0925,
    stopPips: 50,
    target1Pips: 75,
    target2Pips: 125,
    riskReward1: 1.5,
    riskReward2: 2.5,
  };

  it('totals exactly 100 for every possible score', () => {
    for (let score = -100; score <= 100; score += 1) {
      const scenarios = buildScenarios(score, plan);
      const total = scenarios.reduce((sum, scenario) => sum + scenario.probability, 0);
      expect(total).toBe(100);
      for (const scenario of scenarios) {
        expect(scenario.probability).toBeGreaterThanOrEqual(0);
        expect(scenario.probability).toBeLessThanOrEqual(100);
      }
    }
  });

  it('totals exactly 100 for a short plan as well', () => {
    for (const score of [-100, -55, -20, 0, 20, 55, 100]) {
      const scenarios = buildScenarios(score, { ...plan, direction: 'short' });
      expect(scenarios.reduce((sum, scenario) => sum + scenario.probability, 0)).toBe(100);
    }
  });

  it('returns a single 100% range case when there is no plan', () => {
    expect(buildScenarios(42, null)).toEqual([
      expect.objectContaining({ id: 'range', probability: 100 }),
    ]);
  });

  it('leans towards the trade direction when the score is strongly aligned', () => {
    const continuation = (direction: 'long' | 'short') =>
      buildScenarios(90, { ...plan, direction }).find((scenario) => scenario.id === 'continuation')?.probability;

    expect(continuation('long')).toBeGreaterThan(50);
    expect(continuation('short')).toBeGreaterThan(50);
  });
});

describe('plan geometry per instrument', () => {
  for (const symbol of ['EUR/USD', 'USD/JPY', 'XAU/USD']) {
    it(`quotes ${symbol} pip distances from the same prices it prints`, () => {
      const report = reportFor(symbol);
      const plan = report.plan;
      expect(plan).not.toBeNull();
      if (!plan) return;

      expect(report.pipSize).toBe(requireInstrument(symbol).pipSize);

      const pip = report.pipSize;
      expect(plan.stopPips).toBeCloseTo(Math.abs(plan.entryMid - plan.stop) / pip, 0);
      expect(plan.target1Pips).toBeCloseTo(Math.abs(plan.target1 - plan.entryMid) / pip, 0);
      expect(plan.target2Pips).toBeCloseTo(Math.abs(plan.target2 - plan.entryMid) / pip, 0);

      const risk = Math.abs(plan.entryMid - plan.stop);
      expect(risk).toBeGreaterThan(0);
      expect(Math.abs(plan.target1 - plan.entryMid) / risk).toBeCloseTo(1.5, 1);
      expect(Math.abs(plan.target2 - plan.entryMid) / risk).toBeCloseTo(2.5, 1);
    });
  }
});
