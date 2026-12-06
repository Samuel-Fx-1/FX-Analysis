import { createTtlCache } from '../lib/market/cache';
import { findInstrument } from '../lib/market/instruments';
import type { ApiResult } from './quotes';

const COT_ENDPOINT = 'https://publicreporting.cftc.gov/resource/6dca-aqww.json';
const CACHE_TTL_MS = 6 * 60 * 60_000;

export interface CotReport {
  symbol: string;
  market: string;
  reportDate: string;
  long: number;
  short: number;
  net: number;
  changeNet: number;
  openInterest: number;
  source: 'cftc';
}

const cache = createTtlCache<CotReport>(CACHE_TTL_MS, 32);

interface CotRow {
  market_and_exchange_names?: string;
  report_date_as_yyyy_mm_dd?: string;
  noncomm_positions_long_all?: string;
  noncomm_positions_short_all?: string;
  open_interest_all?: string;
}

function toNumber(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number.parseFloat(String(value ?? ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

function isoDate(value: string | undefined): string {
  if (!value) return new Date().toISOString().slice(0, 10);
  return value.slice(0, 10);
}

export async function handleCotRequest(
  symbol: string | null,
  fetchImpl: typeof fetch = fetch,
): Promise<ApiResult> {
  const instrument = symbol ? findInstrument(symbol) : undefined;
  if (!instrument) {
    return {
      status: 400,
      body: { error: { code: 'unknown_symbol', message: 'Unknown or missing symbol.' } },
      cacheable: false,
    };
  }

  if (!instrument.cotMarket) {
    return {
      status: 404,
      body: {
        error: { code: 'no_cot', message: `CFTC does not publish a legacy COT report for ${instrument.symbol}.` },
      },
      cacheable: false,
    };
  }

  const cached = cache.get(instrument.symbol);
  if (cached) return { status: 200, body: cached, cacheable: true };

  const params = new URLSearchParams({
    $where: `market_and_exchange_names='${instrument.cotMarket}'`,
    $order: 'report_date_as_yyyy_mm_dd DESC',
    $limit: '6',
    $select:
      'market_and_exchange_names,report_date_as_yyyy_mm_dd,noncomm_positions_long_all,noncomm_positions_short_all,open_interest_all',
  });

  try {
    const response = await fetchImpl(`${COT_ENDPOINT}?${params.toString()}`, {
      headers: { accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`CFTC request failed (HTTP ${response.status})`);
    }

    const rows: unknown = await response.json();
    if (!Array.isArray(rows) || rows.length === 0) {
      return {
        status: 404,
        body: { error: { code: 'no_cot_data', message: 'No CFTC rows returned for this market.' } },
        cacheable: false,
      };
    }

    const [latest, previous] = rows as CotRow[];
    const long = toNumber(latest.noncomm_positions_long_all);
    const short = toNumber(latest.noncomm_positions_short_all);
    const previousLong = toNumber(previous?.noncomm_positions_long_all);
    const previousShort = toNumber(previous?.noncomm_positions_short_all);

    const report: CotReport = {
      symbol: instrument.symbol,
      market: latest.market_and_exchange_names ?? instrument.cotMarket,
      reportDate: isoDate(latest.report_date_as_yyyy_mm_dd),
      long,
      short,
      net: long - short,
      changeNet: long - short - (previousLong - previousShort),
      openInterest: toNumber(latest.open_interest_all),
      source: 'cftc',
    };

    cache.set(instrument.symbol, report);
    return { status: 200, body: report, cacheable: true };
  } catch (error) {
    return {
      status: 502,
      body: {
        error: {
          code: 'cot_unavailable',
          message: error instanceof Error ? error.message : 'CFTC data unavailable',
        },
      },
      cacheable: false,
    };
  }
}
