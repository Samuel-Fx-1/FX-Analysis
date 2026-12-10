import { describe, expect, it } from 'vitest';
import type { Quote } from '../../types/market.js';
import { requireInstrument } from './instruments';
import { pipValuePerLot, pipsBetween, positionSize, riskReward, usdRate } from './pips';

function quote(symbol: string, price: number): Quote {
  return {
    symbol,
    label: symbol,
    price,
    change: 0,
    changePercent: 0,
    asOf: '2025-06-25T16:00:00Z',
  };
}

const quotes = [
  quote('EUR/USD', 1.08),
  quote('GBP/USD', 1.27),
  quote('USD/JPY', 156.5),
  quote('USD/CHF', 0.9),
];

describe('usdRate', () => {
  it('returns 1 for USD', () => {
    expect(usdRate('USD', quotes)).toBe(1);
  });

  it('uses a direct pair when one is on screen', () => {
    expect(usdRate('EUR', quotes)).toBe(1.08);
  });

  it('inverts an inverse pair', () => {
    expect(usdRate('JPY', quotes)).toBeCloseTo(1 / 156.5, 8);
  });

  it('returns null when the currency is unavailable', () => {
    expect(usdRate('AUD', quotes)).toBeNull();
    expect(usdRate('', quotes)).toBeNull();
  });
});

describe('pipValuePerLot', () => {
  it('values an EUR/USD pip at $10 per standard lot', () => {
    expect(pipValuePerLot(requireInstrument('EUR/USD'), 1.08, quotes)).toBe(10);
  });

  it('converts JPY pip value through the inverse USD/JPY quote', () => {
    const value = pipValuePerLot(requireInstrument('USD/JPY'), 156.5, quotes);
    expect(value).not.toBeNull();
    expect(value!).toBeCloseTo((0.01 * 100_000) / 156.5, 6);
  });

  it('uses 0.1 and 100 oz for gold', () => {
    expect(pipValuePerLot(requireInstrument('XAU/USD'), 2350, quotes)).toBe(10);
  });

  it('converts a EUR-quoted index through the EUR/USD quote', () => {
    // GER40 is one point per contract, quoted in EUR: 1 point × 1 × 1.08 USD.
    expect(pipValuePerLot(requireInstrument('GER40'), 18_000, quotes)).toBeCloseTo(1.08, 8);
  });

  it('values a JPY cross through the same inverse conversion', () => {
    // EUR/JPY: 0.01 × 100 000 JPY, converted with USD/JPY at 156.5.
    expect(pipValuePerLot(requireInstrument('EUR/JPY'), 170, quotes)).toBeCloseTo(1000 / 156.5, 6);
  });

  it('returns null without a usable price or conversion', () => {
    expect(pipValuePerLot(requireInstrument('EUR/USD'), 0, quotes)).toBeNull();
    expect(pipValuePerLot(requireInstrument('EUR/AUD'), 1.65, quotes)).toBeNull();
  });
});

describe('positionSize', () => {
  it('risks the requested percentage and rounds lots down', () => {
    const result = positionSize({ balance: 10_000, riskPercent: 1, stopPips: 20, pipValue: 10 });
    expect(result).toEqual({ riskAmount: 100, lots: 0.5, units: 50_000, perPip: 5 });
  });

  it('rounds down to the 0.01 lot step', () => {
    const result = positionSize({ balance: 10_000, riskPercent: 1, stopPips: 30, pipValue: 10 });
    expect(result?.lots).toBe(0.33);
    expect(result?.units).toBe(33_000);
  });

  it('rejects non-positive inputs', () => {
    expect(positionSize({ balance: 0, riskPercent: 1, stopPips: 20, pipValue: 10 })).toBeNull();
    expect(positionSize({ balance: 10_000, riskPercent: 1, stopPips: 0, pipValue: 10 })).toBeNull();
    expect(positionSize({ balance: 10_000, riskPercent: 1, stopPips: 20, pipValue: 0 })).toBeNull();
  });
});

describe('riskReward', () => {
  it('computes R multiples for longs and shorts', () => {
    expect(riskReward(1.08, 1.075, 1.09)).toBeCloseTo(2, 8);
    expect(riskReward(1.08, 1.085, 1.07)).toBeCloseTo(2, 8);
  });

  it('returns null for a zero-risk stop', () => {
    expect(riskReward(1.08, 1.08, 1.09)).toBeNull();
  });
});

describe('pipsBetween', () => {
  it('uses each instrument pip size', () => {
    expect(pipsBetween(1.08, 1.082, 0.0001)).toBeCloseTo(20, 8);
    expect(pipsBetween(156.0, 156.5, 0.01)).toBeCloseTo(50, 8);
    expect(pipsBetween(2350, 2351, 0.1)).toBeCloseTo(10, 8);
  });
});
