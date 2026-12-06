import { TIMEFRAMES } from '../../lib/market/timeframes';
import type { Timeframe } from '../../types/candle';

interface TimeframeSwitcherProps {
  value: Timeframe;
  onChange: (timeframe: Timeframe) => void;
}

export function TimeframeSwitcher({ value, onChange }: TimeframeSwitcherProps) {
  return (
    <div className="inline-flex items-center gap-0.5 rounded-lg bg-bg-elevated/60 border border-border-subtle p-0.5" role="group" aria-label="Chart timeframe">
      {TIMEFRAMES.map((timeframe) => {
        const active = timeframe.id === value;
        return (
          <button
            key={timeframe.id}
            type="button"
            onClick={() => onChange(timeframe.id)}
            aria-pressed={active}
            className={`px-2.5 py-1 rounded-md text-[10px] font-bold font-mono transition-colors ${
              active ? 'bg-gold/15 text-gold' : 'text-text-muted hover:text-text-primary'
            }`}
          >
            {timeframe.label}
          </button>
        );
      })}
    </div>
  );
}
