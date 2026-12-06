import { useMarketData } from '../../hooks/useMarketData';
import { formatPercent, formatPrice } from '../../lib/market/format';
import { findInstrument } from '../../lib/market/instruments';
import type { Quote } from '../../types/market';

function TickerItem({ quote }: { quote: Quote }) {
  const instrument = findInstrument(quote.symbol);
  const up = quote.changePercent >= 0;

  return (
    <span className="flex items-center gap-1.5">
      <span className="text-text-muted">{quote.label}</span>
      <span className="text-text-primary font-semibold">
        {formatPrice(quote.price, instrument?.precision ?? 4)}
      </span>
      <span className={up ? 'text-bull' : 'text-bear'}>{formatPercent(quote.changePercent)}</span>
    </span>
  );
}

export function TickerBar() {
  const { snapshot, status, isLive } = useMarketData();
  const instruments = snapshot.quotes;
  if (instruments.length === 0) return null;

  const duration = Math.max(instruments.length * 5, 24);
  const loadingSample = !isLive && status === 'loading';

  return (
    <div
      className="bg-bg-primary/80 border-t border-border-subtle overflow-hidden h-7 flex items-center"
      aria-label="Market ticker"
    >
      <div
        className={`animate-ticker flex w-max ${loadingSample ? 'opacity-70' : ''}`}
        style={{ animationDuration: `${duration}s` }}
      >
        {[0, 1].map((copy) => (
          <div key={copy} className="flex items-center gap-8 px-4 whitespace-nowrap text-[10px] font-mono" aria-hidden={copy === 1}>
            {instruments.map((quote) => (
              <TickerItem key={`${copy}-${quote.symbol}`} quote={quote} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
