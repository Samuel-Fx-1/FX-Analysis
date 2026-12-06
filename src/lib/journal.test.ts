import { describe, expect, it } from 'vitest';
import { expectancyR, journalStats, rMultiple, type JournalEntry } from './journal';

function entry(overrides: Partial<JournalEntry>): JournalEntry {
  return {
    id: 't1',
    symbol: 'EUR/USD',
    direction: 'long',
    entry: 1.08,
    stop: 1.075,
    target: 1.09,
    lots: 1,
    openedAt: '2025-06-25T08:00:00Z',
    notes: '',
    ...overrides,
  };
}

describe('rMultiple', () => {
  it('measures a long win against the stop distance', () => {
    expect(rMultiple(entry({ exit: 1.09 }))).toBeCloseTo(2, 8);
  });

  it('measures a short win and a loss', () => {
    expect(rMultiple(entry({ direction: 'short', entry: 1.08, stop: 1.085, exit: 1.07 }))).toBeCloseTo(2, 8);
    expect(rMultiple(entry({ exit: 1.075 }))).toBeCloseTo(-1, 8);
  });

  it('returns null for open trades and invalid stops', () => {
    expect(rMultiple(entry({}))).toBeNull();
    expect(rMultiple(entry({ stop: 1.08, exit: 1.09 }))).toBeNull();
  });
});

describe('journalStats', () => {
  const entries = [
    entry({ id: 'win', exit: 1.09 }),
    entry({ id: 'loss', exit: 1.075 }),
    entry({ id: 'open' }),
  ];

  it('aggregates closed results only', () => {
    const stats = journalStats(entries);
    expect(stats.total).toBe(3);
    expect(stats.open).toBe(1);
    expect(stats.closed).toBe(2);
    expect(stats.wins).toBe(1);
    expect(stats.losses).toBe(1);
    expect(stats.winRate).toBe(50);
    expect(stats.totalR).toBeCloseTo(1, 8);
    expect(stats.avgR).toBeCloseTo(0.5, 8);
    expect(stats.bestR).toBeCloseTo(2, 8);
    expect(stats.worstR).toBeCloseTo(-1, 8);
  });

  it('returns nulls with no closed trades', () => {
    const stats = journalStats([entry({})]);
    expect(stats.closed).toBe(0);
    expect(stats.winRate).toBeNull();
    expect(stats.avgR).toBeNull();
    expect(stats.bestR).toBeNull();
    expect(expectancyR(stats)).toBeNull();
  });

  it('computes expectancy from the sample win rate', () => {
    expect(expectancyR(journalStats(entries))).toBeCloseTo(0.5, 8);
  });
});
