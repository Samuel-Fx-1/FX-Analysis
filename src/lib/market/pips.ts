import type { Instrument, Quote } from '../../types/market.js';

/** USD value of one unit of `currency`, using the quotes on screen. */
export function usdRate(currency: string, quotes: Quote[]): number | null {
  if (!currency) return null;
  if (currency === 'USD') return 1;

  const direct = quotes.find((quote) => quote.symbol === `${currency}/USD`);
  if (direct && direct.price > 0) return direct.price;

  const inverse = quotes.find((quote) => quote.symbol === `USD/${currency}`);
  if (inverse && inverse.price > 0) return 1 / inverse.price;

  return null;
}

/**
 * Value in USD of a one-pip move for one lot.
 *
 * FX: pipSize × contractSize, converted from the quote currency to USD.
 * Gold: pipSize × 100 oz. Indices: one point per contract (quote currency
 * converted when it is not USD).
 */
export function pipValuePerLot(
  instrument: Instrument,
  price: number,
  quotes: Quote[],
): number | null {
  if (!(price > 0)) return null;

  const conversion = usdRate(instrument.quote, quotes);
  if (conversion === null) return null;

  return instrument.pipSize * instrument.contractSize * conversion;
}

export interface PositionSizeInput {
  balance: number;
  riskPercent: number;
  stopPips: number;
  pipValue: number;
  lotStep?: number;
  minLots?: number;
  /** Units per lot; defaults to 100,000 for FX. Gold and indices pass their contract size. */
  contractSize?: number;
}

export interface PositionSizeResult {
  riskAmount: number;
  lots: number;
  units: number;
  perPip: number;
}

/** Risk-based position size, rounded down to the broker lot step. */
export function positionSize(input: PositionSizeInput): PositionSizeResult | null {
  const { balance, riskPercent, stopPips, pipValue } = input;
  const lotStep = input.lotStep ?? 0.01;
  const minLots = input.minLots ?? 0;
  const contractSize = input.contractSize ?? 100_000;

  if (!(balance > 0) || !(riskPercent > 0) || !(stopPips > 0) || !(pipValue > 0)) return null;

  const riskAmount = (balance * riskPercent) / 100;
  const rawLots = riskAmount / (stopPips * pipValue);
  const lots = Math.max(minLots, Math.floor(rawLots / lotStep) * lotStep);

  return {
    riskAmount,
    lots: Number(lots.toFixed(2)),
    units: Number((lots * contractSize).toFixed(0)),
    perPip: Number((lots * pipValue).toFixed(2)),
  };
}

/** R multiple of a target or exit relative to the stop. */
export function riskReward(entry: number, stop: number, target: number): number | null {
  const risk = Math.abs(entry - stop);
  if (!(risk > 0)) return null;
  return Math.abs(target - entry) / risk;
}

export function pipsBetween(from: number, to: number, pipSize: number): number {
  if (!(pipSize > 0)) return 0;
  return Math.abs(to - from) / pipSize;
}
