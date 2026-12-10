import type { Instrument } from '../../types/market.js';

const CME = 'CHICAGO MERCANTILE EXCHANGE';

function fx(
  symbol: string,
  group: 'major' | 'minor',
  precision: number,
  cotMarket?: string,
): Instrument {
  const [base, quote] = symbol.split('/');
  const jpy = quote === 'JPY';
  return {
    symbol,
    providerSymbol: symbol,
    label: symbol,
    kind: 'forex',
    group,
    base,
    quote,
    precision,
    pipSize: jpy ? 0.01 : 0.0001,
    contractSize: 100_000,
    pipLabel: 'pip',
    cotMarket,
  };
}

export const INSTRUMENTS: Instrument[] = [
  // Majors
  fx('EUR/USD', 'major', 5, `EURO FX - ${CME}`),
  fx('GBP/USD', 'major', 5, `BRITISH POUND - ${CME}`),
  fx('USD/JPY', 'major', 3, `JAPANESE YEN - ${CME}`),
  fx('USD/CHF', 'major', 5, `SWISS FRANC - ${CME}`),
  fx('USD/CAD', 'major', 5, `CANADIAN DOLLAR - ${CME}`),
  fx('AUD/USD', 'major', 5, `AUSTRALIAN DOLLAR - ${CME}`),
  fx('NZD/USD', 'major', 5, `NEW ZEALAND DOLLAR - ${CME}`),

  // Minors (crosses)
  fx('EUR/GBP', 'minor', 5),
  fx('EUR/JPY', 'minor', 3),
  fx('GBP/JPY', 'minor', 3),
  fx('AUD/JPY', 'minor', 3),
  fx('EUR/CHF', 'minor', 5),
  fx('EUR/AUD', 'minor', 5),
  fx('GBP/CHF', 'minor', 5),

  // Metals
  {
    symbol: 'XAU/USD',
    providerSymbol: 'XAU/USD',
    label: 'XAU/USD',
    kind: 'metal',
    group: 'metal',
    base: 'XAU',
    quote: 'USD',
    precision: 2,
    pipSize: 0.1,
    contractSize: 100,
    pipLabel: 'pip',
    cotMarket: 'GOLD - COMMODITY EXCHANGE INC.',
  },

  // Indices
  {
    symbol: 'SPX500',
    providerSymbol: 'SPX',
    label: 'SPX 500',
    kind: 'index',
    group: 'index',
    base: '',
    quote: 'USD',
    precision: 1,
    pipSize: 1,
    contractSize: 1,
    pipLabel: 'pt',
  },
  {
    symbol: 'NAS100',
    providerSymbol: 'NDX',
    label: 'NAS 100',
    kind: 'index',
    group: 'index',
    base: '',
    quote: 'USD',
    precision: 1,
    pipSize: 1,
    contractSize: 1,
    pipLabel: 'pt',
  },
  {
    symbol: 'US30',
    providerSymbol: 'DJI',
    label: 'US 30',
    kind: 'index',
    group: 'index',
    base: '',
    quote: 'USD',
    precision: 1,
    pipSize: 1,
    contractSize: 1,
    pipLabel: 'pt',
  },
  {
    symbol: 'GER40',
    providerSymbol: 'DAX',
    label: 'GER 40',
    kind: 'index',
    group: 'index',
    base: '',
    quote: 'EUR',
    precision: 1,
    pipSize: 1,
    contractSize: 1,
    pipLabel: 'pt',
  },
];

export const DEFAULT_SYMBOL = 'EUR/USD';

/** Symbols the ticker and quote cache request by default. */
export const DEFAULT_QUOTE_SYMBOLS = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'XAU/USD', 'SPX500'];

export function findInstrument(symbol: string): Instrument | undefined {
  return INSTRUMENTS.find((instrument) => instrument.symbol === symbol);
}

export function requireInstrument(symbol: string): Instrument {
  const instrument = findInstrument(symbol);
  if (!instrument) throw new Error(`Unknown symbol: ${symbol}`);
  return instrument;
}

export const INSTRUMENT_GROUPS: { id: Instrument['group']; label: string }[] = [
  { id: 'major', label: 'Majors' },
  { id: 'minor', label: 'Minors' },
  { id: 'metal', label: 'Metals' },
  { id: 'index', label: 'Indices' },
];
