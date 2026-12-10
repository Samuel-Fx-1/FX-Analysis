import { createTtlCache } from '../lib/market/cache.js';
import { findInstrument } from '../lib/market/instruments.js';
import type { ApiResult } from './quotes.js';
import { redactSecrets } from './redact.js';

const COT_SOCRATA_ENDPOINT = 'https://publicreporting.cftc.gov/resource/6dca-aqww.json';
const CACHE_TTL_MS = 6 * 60 * 60_000;

/**
 * Legacy weekly files are the fallback when Socrata is unreachable (it 403s
 * from some networks). Each file covers one exchange; the market string from
 * the instrument table tells us which one to fetch.
 */
const WEEKLY_FILES: { match: string; url: string }[] = [
  {
    match: 'COMMODITY EXCHANGE INC.',
    url: 'https://www.cftc.gov/dea/futures/deacmxsf.htm',
  },
  {
    match: 'CHICAGO MERCANTILE EXCHANGE',
    url: 'https://www.cftc.gov/dea/futures/deacmesf.htm',
  },
];

export interface CotReport {
  symbol: string;
  market: string;
  reportDate: string;
  long: number;
  short: number;
  net: number;
  changeNet: number;
  openInterest: number;
  source: 'cftc-socrata' | 'cftc-weekly';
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

export function weeklyFileFor(market: string): string | null {
  return WEEKLY_FILES.find((entry) => market.includes(entry.match))?.url ?? null;
}

/** The legacy report is fixed-width text wrapped in <pre>, so strip tags and read rows. */
function asPlainText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

function numericCells(line: string): number[] {
  const matches = line.match(/-?\d[\d,]*/g);
  if (!matches) return [];
  return matches
    .map((cell) => Number.parseInt(cell.replace(/,/g, ''), 10))
    .filter((value) => Number.isFinite(value));
}

function firstPositionRow(lines: string[], start: number): number[] | null {
  for (let index = start; index < lines.length; index += 1) {
    const cells = numericCells(lines[index]);
    // The legacy format always prints nine category cells.
    if (cells.length >= 9) return cells.slice(0, 9);
  }
  return null;
}

export function parseWeeklyCotReport(
  html: string,
  symbol: string,
  market: string,
): CotReport | null {
  const lines = asPlainText(html).split(/\r?\n/);
  const headerIndex = lines.findIndex((line) => line.trim().startsWith(market));
  if (headerIndex < 0) return null;

  const block = lines.slice(headerIndex, headerIndex + 40);
  const dateIndex = block.findIndex((line) => /FUTURES ONLY POSITIONS AS OF/.test(line));
  if (dateIndex < 0) return null;

  const dateMatch = /(\d{2})\/(\d{2})\/(\d{2})/.exec(block[dateIndex]);
  if (!dateMatch) return null;

  const commitmentsIndex = block.findIndex(
    (line, index) => index > dateIndex && /^\s*COMMITMENTS\s*$/.test(line),
  );
  if (commitmentsIndex < 0) return null;

  const positions = firstPositionRow(block, commitmentsIndex + 1);
  if (!positions) return null;

  const changesIndex = block.findIndex(
    (line, index) => index > commitmentsIndex && /CHANGES FROM/.test(line),
  );
  const changes = changesIndex >= 0 ? firstPositionRow(block, changesIndex + 1) : null;

  const openInterestLine = block
    .slice(dateIndex, commitmentsIndex)
    .find((line) => /OPEN INTEREST:\s*[\d,]+/.test(line));
  const openInterestMatch = openInterestLine
    ? /OPEN INTEREST:\s*([\d,]+)/.exec(openInterestLine)
    : null;
  const openInterest = openInterestMatch
    ? Number.parseInt(openInterestMatch[1].replace(/,/g, ''), 10)
    : 0;

  const [long, short] = positions;
  const changeNet = changes ? changes[0] - changes[1] : 0;

  return {
    symbol,
    market,
    reportDate: `20${dateMatch[3]}-${dateMatch[1]}-${dateMatch[2]}`,
    long,
    short,
    net: long - short,
    changeNet,
    openInterest,
    source: 'cftc-weekly',
  };
}

async function loadFromSocrata(
  instrument: { symbol: string; cotMarket?: string },
  fetchImpl: typeof fetch,
): Promise<CotReport | null> {
  const params = new URLSearchParams({
    $where: `market_and_exchange_names='${instrument.cotMarket}'`,
    $order: 'report_date_as_yyyy_mm_dd DESC',
    $limit: '6',
    $select:
      'market_and_exchange_names,report_date_as_yyyy_mm_dd,noncomm_positions_long_all,noncomm_positions_short_all,open_interest_all',
  });

  const response = await fetchImpl(`${COT_SOCRATA_ENDPOINT}?${params.toString()}`, {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`CFTC Socrata request failed (HTTP ${response.status})`);
  }

  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || rows.length === 0) return null;

  const [latest, previous] = rows as CotRow[];
  const long = toNumber(latest.noncomm_positions_long_all);
  const short = toNumber(latest.noncomm_positions_short_all);
  const previousLong = toNumber(previous?.noncomm_positions_long_all);
  const previousShort = toNumber(previous?.noncomm_positions_short_all);

  return {
    symbol: instrument.symbol,
    market: latest.market_and_exchange_names ?? instrument.cotMarket ?? '',
    reportDate: isoDate(latest.report_date_as_yyyy_mm_dd),
    long,
    short,
    net: long - short,
    changeNet: long - short - (previousLong - previousShort),
    openInterest: toNumber(latest.open_interest_all),
    source: 'cftc-socrata',
  };
}

async function loadFromWeeklyFile(
  instrument: { symbol: string; cotMarket?: string },
  fetchImpl: typeof fetch,
): Promise<CotReport> {
  const market = instrument.cotMarket ?? '';
  const url = weeklyFileFor(market);
  if (!url) throw new Error('No weekly CFTC file covers this market.');

  const response = await fetchImpl(url, { headers: { accept: 'text/html' } });
  if (!response.ok) {
    throw new Error(`CFTC weekly file request failed (HTTP ${response.status})`);
  }

  const report = parseWeeklyCotReport(await response.text(), instrument.symbol, market);
  if (!report) throw new Error('The weekly CFTC file did not contain this market.');
  return report;
}

export async function handleCotRequest(
  symbol: string | null,
  fetchImpl: typeof fetch = fetch,
): Promise<ApiResult> {
  const instrument = symbol ? findInstrument(symbol) : undefined;
  if (!instrument) {
    return {
      status: 400,
      body: { error: { code: 'invalid_symbol', message: 'Unknown or missing symbol.' } },
    };
  }

  if (!instrument.cotMarket) {
    return {
      status: 404,
      body: {
        error: { code: 'no_cot', message: `CFTC does not publish a legacy COT report for ${instrument.symbol}.` },
      },
    };
  }

  const cached = cache.get(instrument.symbol);
  if (cached) {
    return { status: 200, body: cached, maxAge: 3600, staleWhileRevalidate: 600 };
  }

  let primaryError: string | null = null;
  try {
    const report = await loadFromSocrata(instrument, fetchImpl);
    if (report) {
      cache.set(instrument.symbol, report);
      return { status: 200, body: report, maxAge: 3600, staleWhileRevalidate: 600 };
    }
    primaryError = 'CFTC Socrata returned no rows for this market.';
  } catch (error) {
    primaryError = redactSecrets(
      error instanceof Error ? error.message : 'CFTC Socrata request failed',
    );
  }

  try {
    const report = await loadFromWeeklyFile(instrument, fetchImpl);
    cache.set(instrument.symbol, report);
    return { status: 200, body: report, maxAge: 3600, staleWhileRevalidate: 600 };
  } catch (error) {
    const weeklyError = redactSecrets(
      error instanceof Error ? error.message : 'CFTC weekly file request failed',
    );
    return {
      status: 502,
      body: {
        error: {
          code: 'cot_unavailable',
          message: `CFTC data unavailable. Socrata: ${primaryError}. Weekly file: ${weeklyError}.`,
        },
      },
    };
  }
}
