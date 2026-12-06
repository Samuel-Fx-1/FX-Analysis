/** Shared market-data contracts used by the API, the providers and the UI. */

export type DataMode = 'live' | 'sample';
export type InstrumentKind = 'forex' | 'metal' | 'index';
export type InstrumentGroup = 'major' | 'minor' | 'metal' | 'index';

export interface Instrument {
  /** Canonical symbol used across the UI, e.g. "EUR/USD". */
  symbol: string;
  /** Symbol as the upstream provider expects it. */
  providerSymbol: string;
  label: string;
  kind: InstrumentKind;
  group: InstrumentGroup;
  /** Base currency (empty for indices). */
  base: string;
  /** Quote currency (empty for indices). */
  quote: string;
  /** Decimal places used when rendering the price. */
  precision: number;
  /** One pip in price terms: 0.0001 FX, 0.01 JPY pairs, 0.1 gold, 1 index point. */
  pipSize: number;
  /** Units per 1.00 lot: 100,000 FX, 100 oz gold, 1 index contract. */
  contractSize: number;
  /** Human label for a pip: "pip" or "pt". */
  pipLabel: string;
  /** Exact CFTC market name, when a COT report exists for it. */
  cotMarket?: string;
}

export interface Quote {
  symbol: string;
  label: string;
  price: number;
  change: number;
  changePercent: number;
  previousClose?: number;
  open?: number;
  high?: number;
  low?: number;
  asOf: string;
}

export interface QuoteMeta {
  provider: string;
  providerLabel: string;
  mode: DataMode;
  asOf: string;
  delayed: boolean;
}

export interface MarketSnapshot {
  quotes: Quote[];
  meta: QuoteMeta;
  warnings: string[];
}

export type MarketStatus = 'loading' | 'ready' | 'error';

export interface MarketState {
  snapshot: MarketSnapshot;
  status: MarketStatus;
  error: string | null;
  isLive: boolean;
}

export interface ProviderQuotes {
  quotes: Quote[];
  asOf: string;
  warnings: string[];
}

export interface MarketDataProvider {
  id: string;
  label: string;
  mode: DataMode;
  delayed: boolean;
  getQuotes(instruments: Instrument[]): Promise<ProviderQuotes>;
}
