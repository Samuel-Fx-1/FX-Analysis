import type { Instrument, Quote } from '../../types/market.js';
import { DEMO_AS_OF, DEMO_CHANGE_PERCENT, DEMO_TARGET_PRICE } from './prices.js';

export { DEMO_AS_OF };

export function demoQuotes(instruments: Instrument[]): Quote[] {
  return instruments.flatMap((instrument) => {
    const price = DEMO_TARGET_PRICE[instrument.symbol];
    if (!price) return [];

    const changePercent = DEMO_CHANGE_PERCENT[instrument.symbol] ?? 0;
    const previousClose = price / (1 + changePercent / 100);

    return [
      {
        symbol: instrument.symbol,
        label: instrument.label,
        price,
        change: price - previousClose,
        changePercent,
        previousClose,
        asOf: DEMO_AS_OF,
      },
    ];
  });
}
