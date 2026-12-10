import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Trash2 } from 'lucide-react';
import { journalStats, loadJournal, rMultiple, saveJournal, type JournalEntry } from '../../lib/journal';
import type { Instrument } from '../../types/market';
import { formatPrice } from '../../lib/market/format';
import { findInstrument } from '../../lib/market/instruments';

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function JournalPanel({
  instrument,
  price,
  prices = {},
}: {
  instrument: Instrument;
  price: number | null;
  prices?: Record<string, number | undefined>;
}) {
  const [entries, setEntries] = useState<JournalEntry[]>(() => loadJournal());
  const [direction, setDirection] = useState<'long' | 'short'>('long');
  const [entry, setEntry] = useState('');
  const [stop, setStop] = useState('');
  const [target, setTarget] = useState('');
  const [lots, setLots] = useState('0.10');
  const [notes, setNotes] = useState('');
  const [exitDraft, setExitDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    saveJournal(entries);
  }, [entries]);

  const stats = useMemo(() => journalStats(entries), [entries]);

  const add = () => {
    const entryPrice = Number.parseFloat(entry);
    const stopPrice = Number.parseFloat(stop);
    const targetPrice = Number.parseFloat(target);
    if (![entryPrice, stopPrice, targetPrice].every((value) => Number.isFinite(value) && value > 0)) return;

    setEntries((current) => [
      {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        symbol: instrument.symbol,
        direction,
        entry: entryPrice,
        stop: stopPrice,
        target: targetPrice,
        lots: Number.parseFloat(lots) || 0,
        openedAt: today(),
        notes,
      },
      ...current,
    ]);
    setEntry('');
    setStop('');
    setTarget('');
    setNotes('');
  };

  const closeTrade = (id: string) => {
    const raw = exitDraft[id];
    const exit = Number.parseFloat(raw ?? '');
    if (!Number.isFinite(exit)) return;

    setEntries((current) =>
      current.map((item) =>
        item.id === id ? { ...item, exit, closedAt: today() } : item,
      ),
    );
    setExitDraft((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-text-primary">
        <BookOpen size={13} className="text-gold" /> Trade journal
        <span className="text-[10px] text-text-muted font-normal">stored in this browser</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        {[
          { label: 'Closed', value: stats.closed.toString() },
          { label: 'Win rate', value: stats.winRate === null ? '—' : `${stats.winRate.toFixed(0)}%` },
          { label: 'Total R', value: `${stats.totalR >= 0 ? '+' : ''}${stats.totalR.toFixed(2)}R` },
          { label: 'Avg R', value: stats.avgR === null ? '—' : `${stats.avgR.toFixed(2)}R` },
          { label: 'Open', value: stats.open.toString() },
        ].map((item) => (
          <div key={item.label} className="bg-bg-elevated/40 rounded-lg p-2 border border-border-subtle">
            <div className="text-[9px] uppercase tracking-wider text-text-muted">{item.label}</div>
            <div className="price-font text-sm font-semibold text-text-primary">{item.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
        <label className="text-[10px] text-text-muted md:col-span-1">
          Direction
          <select
            value={direction}
            onChange={(event) => setDirection(event.target.value as 'long' | 'short')}
            className="block mt-0.5 w-full bg-bg-card border border-border-subtle rounded px-2 py-1 text-[11px] text-text-primary"
          >
            <option value="long">Long</option>
            <option value="short">Short</option>
          </select>
        </label>
        {[
          { label: 'Entry', value: entry, set: setEntry },
          { label: 'Stop', value: stop, set: setStop },
          { label: 'Target', value: target, set: setTarget },
          { label: 'Lots', value: lots, set: setLots },
        ].map((field) => (
          <label key={field.label} className="text-[10px] text-text-muted">
            {field.label}
            <input
              type="number"
              step="any"
              value={field.value}
              onChange={(event) => field.set(event.target.value)}
              className="block mt-0.5 w-full bg-bg-card border border-border-subtle rounded px-2 py-1 text-[11px] text-text-primary price-font"
            />
          </label>
        ))}
        <button
          type="button"
          onClick={add}
          className="self-end px-2 py-1.5 rounded bg-gold/15 text-gold text-[11px] font-semibold hover:bg-gold/25"
        >
          Log trade
        </button>
      </div>

      <input
        type="text"
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        placeholder="Reason / notes (optional)"
        className="w-full bg-bg-card border border-border-subtle rounded px-2 py-1 text-[11px] text-text-primary"
      />

      {entries.length === 0 ? (
        <p className="text-[10px] text-text-muted">No trades logged yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b border-border-subtle text-text-muted">
                {['Date', 'Symbol', 'Side', 'Entry', 'Stop', 'Target', 'Exit', 'R', ''].map((header) => (
                  <th key={header} className="text-left py-1.5 px-1.5 font-semibold whitespace-nowrap">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.map((item) => {
                const r = rMultiple(item);
                const rowInstrument = findInstrument(item.symbol);
                const precision = rowInstrument?.precision ?? instrument.precision;
                const rowPrice = prices[item.symbol] ?? (item.symbol === instrument.symbol ? price : null);
                return (
                  <tr key={item.id} className="border-b border-border-subtle/40">
                    <td className="py-1.5 px-1.5 text-text-muted font-mono">{item.openedAt}</td>
                    <td className="py-1.5 px-1.5 text-text-primary">{item.symbol}</td>
                    <td className={`py-1.5 px-1.5 ${item.direction === 'long' ? 'text-bull' : 'text-bear'}`}>{item.direction}</td>
                    <td className="py-1.5 px-1.5 price-font text-text-secondary">{formatPrice(item.entry, precision)}</td>
                    <td className="py-1.5 px-1.5 price-font text-text-secondary">{formatPrice(item.stop, precision)}</td>
                    <td className="py-1.5 px-1.5 price-font text-text-secondary">{formatPrice(item.target, precision)}</td>
                    <td className="py-1.5 px-1.5">
                      {r !== null ? (
                        <span className={r >= 0 ? 'text-bull' : 'text-bear'}>{r.toFixed(2)}R</span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <input
                            type="number"
                            step="any"
                            value={exitDraft[item.id] ?? ''}
                            onChange={(event) =>
                              setExitDraft((current) => ({ ...current, [item.id]: event.target.value }))
                            }
                            placeholder={rowPrice === null ? '' : formatPrice(rowPrice, precision)}
                            className="w-20 bg-bg-card border border-border-subtle rounded px-1 py-0.5 text-[10px] price-font"
                          />
                          <button
                            type="button"
                            onClick={() => closeTrade(item.id)}
                            className="text-[9px] text-gold hover:underline"
                          >
                            close
                          </button>
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 px-1.5 text-[9px] text-text-muted max-w-[120px] truncate">{item.notes}</td>
                    <td className="py-1.5 px-1.5">
                      <button
                        type="button"
                        onClick={() => setEntries((current) => current.filter((row) => row.id !== item.id))}
                        aria-label="Delete trade"
                        className="text-text-muted hover:text-bear"
                      >
                        <Trash2 size={11} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
