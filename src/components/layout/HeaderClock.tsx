import { memo, useEffect, useState } from 'react';
import { Clock, Globe } from 'lucide-react';

/**
 * The only part of the header that ticks every second. Keeping it isolated
 * means the header, the ticker tape and the mini chart never re-render on the
 * clock, so TradingView widgets are not rebuilt.
 */
export const HeaderClock = memo(function HeaderClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="hidden lg:flex items-center gap-3 text-[10px] text-text-muted">
      <span className="flex items-center gap-1">
        <Clock size={10} />
        {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </span>
      <span className="flex items-center gap-1">
        <Globe size={10} />
        {now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
      </span>
    </div>
  );
});
