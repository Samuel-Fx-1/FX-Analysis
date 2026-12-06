import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useCalendar } from '../../hooks/useCalendar';
import type { CalendarImpact } from '../../server/calendar';
import { Badge } from '../ui';
import { SkeletonLine } from '../Skeleton';

const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Tokyo',
  'Asia/Sydney',
];

const IMPACT_LABEL: Record<CalendarImpact, string> = { high: 'High', medium: 'Medium', low: 'Low' };
const IMPACT_ORDER: Record<CalendarImpact, number> = { high: 0, medium: 1, low: 2 };

function formatEventTime(iso: string, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function CalendarPanel() {
  const { events, mode, status, error } = useCalendar();
  const [impact, setImpact] = useState<'all' | CalendarImpact>('high');
  const [timeZone, setTimeZone] = useState(() => {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return TIMEZONES.includes(resolved) ? resolved : 'UTC';
  });

  const filtered = useMemo(() => {
    return events
      .filter((event) => impact === 'all' || event.impact === impact)
      .sort((a, b) => IMPACT_ORDER[a.impact] - IMPACT_ORDER[b.impact] || a.date.localeCompare(b.date))
      .slice(0, 14);
  }, [events, impact]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-text-primary">
          <CalendarDays size={13} className="text-gold" /> Economic calendar
          <Badge variant={mode === 'live' ? 'info' : 'gold'}>{mode === 'live' ? 'LIVE' : 'SAMPLE'}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <label className="sr-only" htmlFor="calendar-impact">
            Impact filter
          </label>
          <select
            id="calendar-impact"
            value={impact}
            onChange={(event) => setImpact(event.target.value as 'all' | CalendarImpact)}
            className="text-[10px] bg-bg-card border border-border-subtle rounded px-2 py-1 text-text-secondary"
          >
            <option value="all">All impacts</option>
            <option value="high">High only</option>
            <option value="medium">Medium+</option>
          </select>
          <label className="sr-only" htmlFor="calendar-timezone">
            Timezone
          </label>
          <select
            id="calendar-timezone"
            value={timeZone}
            onChange={(event) => setTimeZone(event.target.value)}
            className="text-[10px] bg-bg-card border border-border-subtle rounded px-2 py-1 text-text-secondary"
          >
            {TIMEZONES.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
        </div>
      </div>

      {mode === 'sample' && (
        <p className="text-[10px] text-gold">
          Sample schedule — no calendar API key configured. Times and event names are illustrative, not real releases.
        </p>
      )}
      {mode === 'live' && error && <p className="text-[10px] text-bear">{error}</p>}

      {status === 'loading' ? (
        <div className="space-y-2">
          <SkeletonLine />
          <SkeletonLine width="w-5/6" />
          <SkeletonLine width="w-2/3" />
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-[10px] text-text-muted">No events match this filter.</p>
      ) : (
        <ul className="space-y-1.5">
          {filtered.map((event) => (
            <li key={event.id} className="flex items-center gap-2 text-[11px] bg-bg-elevated/30 rounded px-2 py-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  event.impact === 'high' ? 'bg-bear' : event.impact === 'medium' ? 'bg-gold' : 'bg-text-muted'
                }`}
                title={IMPACT_LABEL[event.impact]}
              />
              <span className="font-mono text-[10px] text-text-muted shrink-0 w-[118px]">
                {formatEventTime(event.date, timeZone)}
              </span>
              <span className="text-text-muted shrink-0 w-8">{event.currency || event.country.slice(0, 3)}</span>
              <span className="text-text-secondary truncate flex-1">{event.event}</span>
              {event.actual && <span className="price-font text-[10px] text-text-primary shrink-0">A {event.actual}</span>}
              {event.forecast && event.forecast !== '—' && (
                <span className="price-font text-[10px] text-text-muted shrink-0">F {event.forecast}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
