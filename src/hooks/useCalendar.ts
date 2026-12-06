import { useEffect, useState } from 'react';
import { sampleCalendar } from '../data/demo/calendar';
import type { CalendarEvent } from '../server/calendar';

let cache: { events: CalendarEvent[]; mode: 'live' | 'sample' } | null = null;

export interface UseCalendarResult {
  events: CalendarEvent[];
  mode: 'live' | 'sample';
  status: 'loading' | 'ready';
  error: string | null;
}

/** Loads the economic calendar; falls back to a labelled sample schedule. */
export function useCalendar(): UseCalendarResult {
  const [state, setState] = useState<UseCalendarResult>(() =>
    cache
      ? { ...cache, status: 'ready', error: null }
      : { events: [], mode: 'sample', status: 'loading', error: null },
  );

  useEffect(() => {
    if (cache) return;
    let cancelled = false;

    fetch('/api/calendar', { headers: { accept: 'application/json' } })
      .then(async (response) => {
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(payload)) {
          throw new Error('Calendar service unavailable');
        }
        return payload as CalendarEvent[];
      })
      .then((events) => {
        if (cancelled) return;
        cache = { events, mode: 'live' };
        setState({ events, mode: 'live', status: 'ready', error: null });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const events = sampleCalendar();
        cache = { events, mode: 'sample' };
        setState({
          events,
          mode: 'sample',
          status: 'ready',
          error: error instanceof Error ? error.message : 'Calendar unavailable',
        });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
