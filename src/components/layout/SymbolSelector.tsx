import { INSTRUMENTS, INSTRUMENT_GROUPS } from '../../lib/market/instruments';

interface SymbolSelectorProps {
  value: string;
  onChange: (symbol: string) => void;
  compact?: boolean;
  id?: string;
}

export function SymbolSelector({ value, onChange, compact = false, id = 'symbol-selector' }: SymbolSelectorProps) {
  return (
    <div className={compact ? '' : 'space-y-1'}>
      {!compact && (
        <label htmlFor={id} className="text-[10px] uppercase tracking-wider text-text-muted">
          Instrument
        </label>
      )}
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Select instrument"
        className={`w-full rounded-lg bg-bg-card border border-border-subtle text-text-primary px-2.5 font-semibold focus:outline-none focus:border-gold/60 ${
          compact ? 'py-1.5 text-xs' : 'py-2 text-xs'
        }`}
      >
        {INSTRUMENT_GROUPS.map((group) => (
          <optgroup key={group.id} label={group.label}>
            {INSTRUMENTS.filter((instrument) => instrument.group === group.id).map((instrument) => (
              <option key={instrument.symbol} value={instrument.symbol}>
                {instrument.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
