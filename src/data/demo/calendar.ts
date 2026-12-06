import type { CalendarEvent } from '../../server/calendar';

/** Fallback schedule shown only when no calendar key is configured. */
export function sampleCalendar(now: Date = new Date()): CalendarEvent[] {
  const at = (dayOffset: number, hour: number, minute: number): string => {
    const date = new Date(now);
    date.setUTCDate(date.getUTCDate() + dayOffset);
    date.setUTCHours(hour, minute, 0, 0);
    return date.toISOString();
  };

  const base = [
    { day: 0, hour: 12, minute: 30, country: 'United States', currency: 'USD', event: 'CPI (sample event)', impact: 'high' as const },
    { day: 0, hour: 18, minute: 0, country: 'United States', currency: 'USD', event: 'FOMC minutes (sample event)', impact: 'high' as const },
    { day: 1, hour: 9, minute: 0, country: 'Euro Area', currency: 'EUR', event: 'ECB press conference (sample event)', impact: 'high' as const },
    { day: 1, hour: 14, minute: 0, country: 'United Kingdom', currency: 'GBP', event: 'BoE speech (sample event)', impact: 'medium' as const },
    { day: 2, hour: 6, minute: 0, country: 'Germany', currency: 'EUR', event: 'ZEW sentiment (sample event)', impact: 'medium' as const },
    { day: 3, hour: 12, minute: 30, country: 'United States', currency: 'USD', event: 'Non-farm payrolls (sample event)', impact: 'high' as const },
    { day: 4, hour: 23, minute: 50, country: 'Japan', currency: 'JPY', event: 'Trade balance (sample event)', impact: 'low' as const },
  ];

  return base.map((event, index) => ({
    id: `sample-${index}`,
    date: at(event.day, event.hour, event.minute),
    country: event.country,
    currency: event.currency,
    event: event.event,
    impact: event.impact,
    actual: null,
    forecast: '—',
    previous: '—',
  }));
}
