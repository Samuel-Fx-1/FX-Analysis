import type { Timeframe } from '../../types/candle.js';

export interface TimeframeSpec {
  id: Timeframe;
  label: string;
  /** Interval value for Twelve Data's /time_series endpoint. */
  providerInterval: string;
  seconds: number;
  outputsize: number;
  /** How long a server-side candle cache entry stays warm. */
  cacheTtlMs: number;
}

export const TIMEFRAMES: TimeframeSpec[] = [
  { id: '15m', label: '15M', providerInterval: '15min', seconds: 900, outputsize: 400, cacheTtlMs: 60_000 },
  { id: '1h', label: '1H', providerInterval: '1h', seconds: 3_600, outputsize: 400, cacheTtlMs: 90_000 },
  { id: '4h', label: '4H', providerInterval: '4h', seconds: 14_400, outputsize: 400, cacheTtlMs: 5 * 60_000 },
  { id: '1d', label: 'D', providerInterval: '1day', seconds: 86_400, outputsize: 300, cacheTtlMs: 10 * 60_000 },
  { id: '1w', label: 'W', providerInterval: '1week', seconds: 604_800, outputsize: 260, cacheTtlMs: 30 * 60_000 },
];

export const DEFAULT_TIMEFRAME: Timeframe = '4h';

export function getTimeframe(id: string | null | undefined): TimeframeSpec | undefined {
  if (!id) return undefined;
  return TIMEFRAMES.find((timeframe) => timeframe.id === id);
}

export function timeframeLabel(id: Timeframe): string {
  return getTimeframe(id)?.label ?? id;
}
