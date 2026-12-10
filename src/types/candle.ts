import type { DataMode, MarketStatus } from './market.js';

export type Timeframe = '15m' | '1h' | '4h' | '1d' | '1w';

/** One OHLC bar. `time` is a UNIX timestamp in seconds (UTC). */
export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface CandleMeta {
  provider: string;
  providerLabel: string;
  mode: DataMode;
  symbol: string;
  timeframe: Timeframe;
  /** ISO-8601 timestamp of the newest bar. */
  asOf: string;
}

export interface CandleSeries {
  candles: Candle[];
  meta: CandleMeta;
}

export interface CandleState {
  series: CandleSeries;
  status: MarketStatus;
  error: string | null;
  isLive: boolean;
}
