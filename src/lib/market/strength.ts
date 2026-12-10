import type { Quote } from '../../types/market.js';
import { findInstrument } from './instruments';

export const STRENGTH_CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'NZD'] as const;

export interface CurrencyStrength {
  currency: string;
  /** Average signed daily change of the loaded pairs that contain this currency. */
  score: number;
  samples: number;
}

/**
 * A transparent relative-strength read, not a dollar index: each loaded pair
 * contributes its daily change to the base currency and the negative change to
 * the quote currency. Averages avoid giving USD more weight just because it
 * appears in more pairs.
 */
export function currencyStrength(quotes: Quote[]): CurrencyStrength[] {
  const totals = new Map<string, { sum: number; count: number }>();
  for (const quote of quotes) {
    const instrument = findInstrument(quote.symbol);
    if (!instrument || !Number.isFinite(quote.changePercent)) continue;
    const legs: { code: string; sign: number }[] = [];
    if (instrument.base) legs.push({ code: instrument.base, sign: 1 });
    if (instrument.quote) legs.push({ code: instrument.quote, sign: -1 });
    for (const leg of legs) {
      if (!(STRENGTH_CURRENCIES as readonly string[]).includes(leg.code)) continue;
      const entry = totals.get(leg.code) ?? { sum: 0, count: 0 };
      entry.sum += quote.changePercent * leg.sign;
      entry.count += 1;
      totals.set(leg.code, entry);
    }
  }

  return [...totals.entries()]
    .map(([currency, { sum, count }]) => ({ currency, score: count > 0 ? sum / count : 0, samples: count }))
    .sort((a, b) => b.score - a.score);
}
