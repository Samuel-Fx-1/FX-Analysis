import { useEffect, useState } from 'react';
import { sessionStates } from '../../lib/sessions';

export function SessionClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const sessions = sessionStates(now);
  const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const active = sessions.filter((session) => session.active);
  const killZone = sessions.find((session) => session.killZoneActive);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-text-muted">
        <span>Session clock</span>
        <span className="font-mono normal-case">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
      </div>

      <div className="flex flex-wrap gap-1">
        {sessions.map((session) => (
          <span
            key={session.id}
            title={`${session.name}: ${session.time.label} local`}
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-semibold border ${
              session.active
                ? 'border-bull/40 bg-bull/10 text-bull'
                : 'border-border-subtle bg-bg-elevated/40 text-text-muted'
            }`}
          >
            <span aria-hidden>{session.flag}</span>
            {session.name}
            <span className="font-mono opacity-70">{session.time.label}</span>
          </span>
        ))}
      </div>

      <p className="text-[10px] text-text-secondary leading-snug">
        {active.length > 0 ? `Open now: ${active.map((session) => session.name).join(' + ')}` : 'All major sessions are closed.'}
        {killZone ? ` · ${killZone.killZone?.label} active` : ''}
      </p>
      <p className="text-[9px] text-text-muted">Your timezone: {userTimeZone}</p>
    </div>
  );
}
