import { DEFAULT_SYMBOL, INSTRUMENTS, findInstrument } from './instruments';

export const LAST_PAIR_KEY = 'profx.lastPair.v1';

/** URL-safe pair id: EUR/USD -> eurusd, SPX500 -> spx500. */
export function pairSlug(symbol: string): string {
  return symbol.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function findInstrumentBySlug(slug: string | undefined): ReturnType<typeof findInstrument> {
  if (!slug) return undefined;
  const normalized = pairSlug(slug);
  return INSTRUMENTS.find((instrument) => pairSlug(instrument.symbol) === normalized);
}

/** Last pair the visitor opened, used by the sidebar and header links. */
export function loadLastPair(): string {
  try {
    const stored = localStorage.getItem(LAST_PAIR_KEY);
    if (stored && findInstrument(stored)) return stored;
  } catch {
    // Storage can be disabled; the default still works.
  }
  return DEFAULT_SYMBOL;
}

export function saveLastPair(symbol: string): void {
  if (!findInstrument(symbol)) return;
  try {
    localStorage.setItem(LAST_PAIR_KEY, symbol);
  } catch {
    // Storage disabled: the URL still carries the pair for this visit.
  }
}
