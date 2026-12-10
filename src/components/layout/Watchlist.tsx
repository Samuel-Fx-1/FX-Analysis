import { Star, X } from 'lucide-react';
import { useMarketData } from '../../hooks/useMarketData';
import { formatPercent, formatPrice } from '../../lib/market/format';
import { findInstrument } from '../../lib/market/instruments';

interface WatchlistProps {
  symbols: string[];
  selected: string;
  onSelect: (symbol: string) => void;
  onRemove: (symbol: string) => void;
}

export function Watchlist({ symbols, selected, onSelect, onRemove }: WatchlistProps) {
  const { snapshot } = useMarketData();

  if (symbols.length === 0) {
    return <p className="text-[10px] text-text-muted px-1">Nothing on the watchlist yet.</p>;
  }

  return (
    <ul className="space-y-0.5">
      {symbols.map((symbol) => {
        const instrument = findInstrument(symbol);
        if (!instrument) return null;

        const quote = snapshot.quotes.find((item) => item.symbol === symbol);
        const up = (quote?.changePercent ?? 0) >= 0;

        return (
          <li key={symbol} className="group flex items-center">
            <button
              type="button"
              onClick={() => onSelect(symbol)}
              aria-current={symbol === selected}
              className={`flex-1 flex items-center justify-between gap-1 rounded-md px-2 py-1.5 text-[11px] transition-colors ${
                symbol === selected ? 'bg-gold/10 text-gold' : 'text-text-secondary hover:bg-bg-card'
              }`}
            >
              <span className="font-semibold">{instrument.label}</span>
              <span className="flex items-center gap-1.5 font-mono text-[10px]">
                {quote ? (
                  <>
                    <span className="text-text-primary">{formatPrice(quote.price, instrument.precision)}</span>
                    <span className={up ? 'text-bull' : 'text-bear'}>{formatPercent(quote.changePercent)}</span>
                  </>
                ) : (
                  <span className="text-text-muted" title="No live price is available for this symbol from the current data source.">Unavailable</span>
                )}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onRemove(symbol)}
              aria-label={`Remove ${instrument.label} from watchlist`}
              className="p-1 text-text-muted hover:text-bear opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
            >
              <X size={11} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function WatchlistHeading() {
  return (
    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-text-muted mb-2">
      <Star size={10} /> Watchlist
    </div>
  );
}
