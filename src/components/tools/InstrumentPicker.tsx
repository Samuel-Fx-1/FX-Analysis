import { useId } from 'react';
import { INSTRUMENTS } from '../../lib/market/instruments';

export function InstrumentPicker({
  value,
  onChange,
  label = 'Instrument',
}: {
  value: string;
  onChange: (symbol: string) => void;
  label?: string;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
      {label}
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary focus:border-gold focus:outline-none"
      >
        {INSTRUMENTS.map((instrument) => (
          <option key={instrument.symbol} value={instrument.symbol}>
            {instrument.label} — {instrument.group}
          </option>
        ))}
      </select>
    </label>
  );
}
