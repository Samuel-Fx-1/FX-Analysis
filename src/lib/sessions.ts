export interface SessionDefinition {
  id: string;
  name: string;
  timeZone: string;
  /** Local opening/closing hour (24h clock). */
  openHour: number;
  closeHour: number;
  /** Kill-zone window in the same local clock, when one exists. */
  killZone?: { startHour: number; endHour: number; label: string };
  flag: string;
}

export const SESSIONS: SessionDefinition[] = [
  {
    id: 'sydney',
    name: 'Sydney',
    timeZone: 'Australia/Sydney',
    openHour: 7,
    closeHour: 16,
    flag: '🇦🇺',
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    timeZone: 'Asia/Tokyo',
    openHour: 9,
    closeHour: 18,
    flag: '🇯🇵',
  },
  {
    id: 'london',
    name: 'London',
    timeZone: 'Europe/London',
    openHour: 8,
    closeHour: 17,
    killZone: { startHour: 7, endHour: 10, label: 'London kill zone' },
    flag: '🇬🇧',
  },
  {
    id: 'new-york',
    name: 'New York',
    timeZone: 'America/New_York',
    openHour: 8,
    closeHour: 17,
    killZone: { startHour: 13, endHour: 16, label: 'NY kill zone' },
    flag: '🇺🇸',
  },
];

export interface ZonedTime {
  hour: number;
  minute: number;
  label: string;
}

const timeFormatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  const existing = timeFormatters.get(timeZone);
  if (existing) return existing;

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  timeFormatters.set(timeZone, formatter);
  return formatter;
}

/** Wall-clock time in a specific IANA zone (handles daylight saving). */
export function zonedTime(date: Date, timeZone: string): ZonedTime {
  const parts = formatterFor(timeZone).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? '0');
  return { hour, minute, label: `${String(hour === 24 ? 0 : hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` };
}

function within(hour: number, start: number, end: number): boolean {
  if (start === end) return false;
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

export interface SessionState extends SessionDefinition {
  time: ZonedTime;
  active: boolean;
  killZoneActive: boolean;
}

export function sessionStates(date: Date): SessionState[] {
  return SESSIONS.map((session) => {
    const time = zonedTime(date, session.timeZone);
    return {
      ...session,
      time,
      active: within(time.hour, session.openHour, session.closeHour),
      killZoneActive: session.killZone
        ? within(time.hour, session.killZone.startHour, session.killZone.endHour)
        : false,
    };
  });
}

/** Times shown in the visitor's own timezone, e.g. "07:00 BST". */
export function sessionWindowInUserZone(
  date: Date,
  timeZone: string,
  hour: number,
  userTimeZone: string,
): string {
  // Build today's date in the market's zone, then render that instant locally.
  const market = zonedTime(date, timeZone);
  const offsetMinutes = market.hour * 60 + market.minute;
  const local = zonedTime(date, userTimeZone);
  const diff = local.hour * 60 + local.minute - offsetMinutes;

  const total = hour * 60 + diff;
  const normalized = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(normalized / 60)).padStart(2, '0')}:${String(normalized % 60).padStart(2, '0')}`;
}
