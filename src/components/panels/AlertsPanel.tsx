import { useEffect, useMemo, useState } from 'react';
import { Bell, Trash2 } from 'lucide-react';
import { useMarketData } from '../../hooks/useMarketData';
import { evaluateAlerts, loadAlerts, saveAlerts, type AlertCondition, type PriceAlert } from '../../lib/alerts';
import { formatPrice } from '../../lib/market/format';
import { findInstrument } from '../../lib/market/instruments';
import type { Instrument } from '../../types/market';

export function AlertsPanel({ instrument, price }: { instrument: Instrument; price: number | null }) {
  const [alerts, setAlerts] = useState<PriceAlert[]>(() => loadAlerts());
  const [condition, setCondition] = useState<AlertCondition>('above');
  const [value, setValue] = useState('');
  const { snapshot } = useMarketData();

  useEffect(() => {
    saveAlerts(alerts);
  }, [alerts]);

  const prices = useMemo(() => {
    const map: Record<string, number | undefined> = {};
    for (const quote of snapshot.quotes) map[quote.symbol] = quote.price;
    if (price !== null) map[instrument.symbol] = price;
    return map;
  }, [snapshot.quotes, price, instrument.symbol]);

  const evaluated = evaluateAlerts(alerts, prices);

  const addAlert = () => {
    const parsed = Number.parseFloat(value);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    setAlerts((current) => [
      {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        symbol: instrument.symbol,
        condition,
        price: parsed,
        createdAt: new Date().toISOString(),
      },
      ...current,
    ]);
    setValue('');
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs font-semibold text-text-primary">
        <Bell size={13} className="text-gold" /> Price alerts
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="text-[10px] text-text-muted">
          Condition
          <select
            value={condition}
            onChange={(event) => setCondition(event.target.value as AlertCondition)}
            className="block mt-0.5 bg-bg-card border border-border-subtle rounded px-2 py-1 text-[11px] text-text-primary"
          >
            <option value="above">Goes above</option>
            <option value="below">Goes below</option>
          </select>
        </label>
        <label className="text-[10px] text-text-muted">
          Price
          <input
            type="number"
            step="any"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={price === null ? '0.00000' : formatPrice(price, instrument.precision)}
            className="block mt-0.5 w-28 bg-bg-card border border-border-subtle rounded px-2 py-1 text-[11px] text-text-primary price-font"
          />
        </label>
        <button
          type="button"
          onClick={addAlert}
          className="px-2.5 py-1.5 rounded bg-gold/15 text-gold text-[11px] font-semibold hover:bg-gold/25"
        >
          Add alert
        </button>
      </div>

      {evaluated.length === 0 ? (
        <p className="text-[10px] text-text-muted">No alerts yet. Alerts are stored in this browser only.</p>
      ) : (
        <ul className="space-y-1.5">
          {evaluated.map((alert) => {
            const precision = findInstrument(alert.symbol)?.precision ?? instrument.precision;
            return (
            <li
              key={alert.id}
              className={`flex items-center gap-2 text-[11px] rounded px-2 py-1.5 border ${
                alert.triggered ? 'border-bull/40 bg-bull/10 text-bull' : 'border-border-subtle bg-bg-elevated/30 text-text-secondary'
              }`}
            >
              <span className="font-semibold">{alert.symbol}</span>
              <span>{alert.condition === 'above' ? '≥' : '≤'}</span>
              <span className="price-font">{formatPrice(alert.price, precision)}</span>
              <span className="text-[10px] text-text-muted flex-1">
                {alert.triggered
                  ? `triggered at ${alert.currentPrice === null ? '—' : formatPrice(alert.currentPrice, precision)}`
                  : alert.currentPrice === null
                    ? 'waiting for price'
                    : `last ${formatPrice(alert.currentPrice, precision)}`}
              </span>
              <button
                type="button"
                onClick={() => setAlerts((current) => current.filter((item) => item.id !== alert.id))}
                aria-label="Delete alert"
                className="p-1 text-text-muted hover:text-bear"
              >
                <Trash2 size={11} />
              </button>
            </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
