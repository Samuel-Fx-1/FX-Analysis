import type { Timeframe } from '../../types/candle.js';
import type { Instrument } from '../../types/market.js';

/**
 * Official TradingView Web Component attributes.
 *
 * Attribute names are the kebab-case form of the props documented by each
 * widget (e.g. `hideTopToolbar` -> `hide-top-toolbar`). Booleans are set as
 * present/absent attributes and arrays are comma-separated, per
 * https://www.tradingview.com/widget-docs/tutorials/web-components/configuring/
 */
export type TradingViewAttribute = string | number | boolean | readonly string[] | undefined;
export type TradingViewConfig = Record<string, TradingViewAttribute>;

export type TradingViewWidgetType =
  | 'advanced-chart'
  | 'economic-calendar'
  | 'ticker-tape'
  | 'technical-analysis'
  | 'forex-table'
  | 'mini-chart';

/** Exchange-prefixed symbols available to the free widgets. */
const INDEX_SYMBOLS: Record<string, string> = {
  SPX500: 'TVC:SPX',
  NAS100: 'TVC:NDX',
  US30: 'TVC:DJI',
  GER40: 'TVC:DAX',
};

const CURRENCY_COUNTRY: Record<string, string> = {
  USD: 'us',
  EUR: 'eu',
  GBP: 'gb',
  JPY: 'jp',
  CHF: 'ch',
  CAD: 'ca',
  AUD: 'au',
  NZD: 'nz',
};

const INDEX_COUNTRIES: Record<string, string[]> = {
  SPX500: ['us'],
  NAS100: ['us'],
  US30: ['us'],
  GER40: ['de', 'eu'],
};

/** `FX:EURUSD`, `OANDA:XAUUSD`, `TVC:SPX` — the formats the widgets accept. */
export function tradingViewSymbol(instrument: Instrument): string {
  if (instrument.kind === 'index') {
    return INDEX_SYMBOLS[instrument.symbol] ?? `TVC:${instrument.providerSymbol}`;
  }
  if (instrument.symbol === 'XAU/USD') return 'OANDA:XAUUSD';
  return `FX:${instrument.base}${instrument.quote}`;
}

const TV_INTERVALS: Record<Timeframe, string> = {
  '15m': '15',
  '1h': '60',
  '4h': '240',
  '1d': '1D',
  '1w': '1W',
};

export function tradingViewInterval(timeframe: Timeframe): string {
  return TV_INTERVALS[timeframe];
}

/** ISO code list for the Economic Calendar country filter. */
export function tradingViewCountries(instrument: Instrument): string[] {
  if (instrument.kind === 'index') {
    return INDEX_COUNTRIES[instrument.symbol] ?? [CURRENCY_COUNTRY[instrument.quote] ?? 'us'];
  }

  const countries = new Set<string>();
  for (const currency of [instrument.base, instrument.quote]) {
    const country = CURRENCY_COUNTRY[currency];
    if (country) countries.add(country);
  }
  return countries.size > 0 ? [...countries] : ['us', 'eu'];
}

/** Seven-currency set for the Forex Table, always including the pair. */
export function forexTableCurrencies(instrument: Instrument): string[] {
  const majors = ['EUR', 'USD', 'JPY', 'GBP', 'CHF', 'AUD', 'CAD'];
  if (instrument.kind === 'index') return majors;

  const wanted = [instrument.base, instrument.quote, ...majors].filter((code) => code in CURRENCY_COUNTRY);
  return [...new Set(wanted)].slice(0, 7);
}

export function userTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Etc/UTC';
  } catch {
    return 'Etc/UTC';
  }
}

export function advancedChartConfig(symbol: string, interval: string): TradingViewConfig {
  return {
    symbol,
    interval,
    theme: 'dark',
    timezone: userTimeZone(),
    chartType: 'candles',
    allowSymbolChange: false,
    hideTopToolbar: false,
    hideLegend: false,
    hideVolume: false,
    hideSnapshotButton: false,
    showDrawingToolbar: false,
    showDateRanges: true,
    showDetails: false,
    showHotlist: false,
    showPopupButton: false,
    storeSettings: false,
  };
}

export function miniChartConfig(symbol: string): TradingViewConfig {
  return {
    symbol,
    theme: 'dark',
    timeFrame: '1D',
    lineChartType: 'area',
    hideMarketStatus: true,
    showTimeRange: false,
    showTimeScale: false,
    transparent: true,
  };
}

export function technicalAnalysisConfig(symbol: string): TradingViewConfig {
  return {
    symbol,
    interval: '1D',
    theme: 'dark',
    hideLogoAndName: false,
    hideIntervals: false,
    ratingsDisplayMode: 'gauge',
    ratingsMode: 'single',
    noLinks: false,
  };
}

export function tickerTapeConfig(symbols: string[]): TradingViewConfig {
  return {
    symbols,
    theme: 'dark',
    direction: 'horizontal',
    itemSize: 'compact',
    hideChart: true,
    showHover: true,
    hideLogo: false,
  };
}

export function economicCalendarConfig(instrument: Instrument): TradingViewConfig {
  return {
    countries: tradingViewCountries(instrument),
    highImportanceOnly: false,
    theme: 'dark',
    transparent: true,
  };
}

export function forexTableConfig(instrument: Instrument): TradingViewConfig {
  return {
    currencies: forexTableCurrencies(instrument),
    displayedValue: 'dailyChange',
    heatmap: true,
    theme: 'dark',
  };
}
