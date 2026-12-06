import { describe, expect, it } from 'vitest';
import type { Candle } from '../../types/candle';
import { demoCandles } from '../../data/demo/candles';
import { analyzeCandles } from '../indicators/analyze';
import { requireInstrument } from '../market/instruments';
import { getTimeframe } from '../market/timeframes';
import { buildReport, type AnalysisReport } from './engine';

const instrument = requireInstrument('EUR/USD');

function demoReport(): AnalysisReport {
  const h4 = demoCandles(getTimeframe('4h')!, instrument);
  const d1 = demoCandles(getTimeframe('1d')!, instrument);
  const w1 = demoCandles(getTimeframe('1w')!, instrument);
  const analysis = analyzeCandles(h4, '4h');
  const daily = analyzeCandles(d1, '1d');
  const weekly = analyzeCandles(w1, '1w');

  if (!analysis) throw new Error('demo 4h series should be analysable');

  return buildReport({
    instrument,
    candles: h4,
    analysis,
    daily,
    higherTimeframe: weekly,
    timeframe: '4h',
    mode: 'sample',
    generatedAt: '2025-06-25T16:00:00Z',
  });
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
