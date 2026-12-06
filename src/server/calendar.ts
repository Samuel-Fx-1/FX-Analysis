import { createTtlCache } from '../lib/market/cache';
import type { ApiResult } from './quotes';

const TE_ENDPOINT = 'https://api.tradingeconomics.com/calendar';
const CACHE_TTL_MS = 30 * 60_000;

export type CalendarImpact = 'low' | 'medium' | 'high';

export interface CalendarEvent {
  id: string;
  date: string;
  country: string;
  currency: string;
  event: string;
  impact: CalendarImpact;
  actual: string | null;
  forecast: string | null;
  previous: string | null;
}

interface TeRow {
  Date?: string;
  Country?: string;
  Currency?: string;
  Event?: string;
  Importance?: number | string;
  Actual?: string | number | null;
  Forecast?: string | number | null;
  Previous?: string | number | null;
}

const cache = createTtlCache<CalendarEvent[]>(CACHE_TTL_MS, 4);

function impactFrom(value: TeRow['Importance']): CalendarImpact {
  const numeric = Number(value);
  if (numeric >= 3) return 'high';
  if (numeric === 2) return 'medium';
  return 'low';
}

function text(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value);
}

function normalize(rows: TeRow[]): CalendarEvent[] {
  return rows
    .filter((row) => typeof row.Date === 'string' && typeof row.Event === 'string')
    .map((row, index) => ({
      id: `${row.Date}-${row.Country ?? ''}-${index}`,
      date: new Date(row.Date as string).toISOString(),
      country: row.Country ?? '',
      currency: row.Currency ?? '',
      event: row.Event as string,
      impact: impactFrom(row.Importance),
      actual: text(row.Actual),
      forecast: text(row.Forecast),
      previous: text(row.Previous),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function handleCalendarRequest(
  apiKey: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<ApiResult> {
  if (!apiKey) {
    return {
      status: 503,
      body: {
        error: {
          code: 'not_configured',
          message: 'TRADING_ECONOMICS_API_KEY is not set, so sample events are shown.',
        },
      },
      cacheable: false,
    };
  }

  const cached = cache.get('calendar');
  if (cached) return { status: 200, body: cached, cacheable: true };

  const today = new Date();
  const start = new Date(today.getTime() - 24 * 60 * 60_000);
  const end = new Date(today.getTime() + 7 * 24 * 60 * 60_000);
  const iso = (date: Date) => date.toISOString().slice(0, 10);

  try {
    const response = await fetchImpl(
      `${TE_ENDPOINT}?c=${encodeURIComponent(apiKey)}&d1=${iso(start)}&d2=${iso(end)}&format=json`,
      { headers: { accept: 'application/json' } },
    );
    if (!response.ok) {
      throw new Error(`Calendar request failed (HTTP ${response.status})`);
    }

    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) throw new Error('Calendar response was not a list');

    const events = normalize(rows as TeRow[]);
    cache.set('calendar', events);
    return { status: 200, body: events, cacheable: true };
  } catch (error) {
    return {
      status: 502,
      body: {
        error: {
          code: 'calendar_unavailable',
          message: error instanceof Error ? error.message : 'Calendar unavailable',
        },
      },
      cacheable: false,
    };
  }
}
