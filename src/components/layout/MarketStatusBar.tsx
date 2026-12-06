import { useMarketData } from '../../hooks/useMarketData';
import { formatAsOf } from '../../lib/market/format';

export function MarketStatusBar() {
  const { snapshot, status, error, isLive } = useMarketData();
  const { meta } = snapshot;
  const warning = !isLive || status === 'error';

  let message: string;
  if (!isLive && status === 'loading') {
    message = `Loading live rates — sample values shown meanwhile (${formatAsOf(meta.asOf)})`;
  } else if (!isLive) {
    message = `Demo data · sample prices from ${formatAsOf(meta.asOf)}${error ? ` · ${error}` : ' · set TWELVE_DATA_API_KEY for live quotes'}`;
  } else if (status === 'error') {
    message = `Live feed interrupted — showing ${formatAsOf(meta.asOf)} prices${error ? ` · ${error}` : ''}`;
  } else {
    message = `Live · ${meta.providerLabel} · updated ${formatAsOf(meta.asOf)} · refreshes every 60s`;
  }

  return (
    <div
      className={`h-7 border-t border-border-subtle flex items-center gap-2 px-4 text-[10px] ${
        warning ? 'bg-gold/10 text-gold' : 'bg-bg-secondary/80 text-text-muted'
      }`}
      role="status"
      aria-live="polite"
    >
      <span className={`w-1.5 h-1.5 shrink-0 rounded-full ${warning ? 'bg-gold' : 'bg-bull animate-pulse'}`} />
      <span className="truncate">{message}</span>
      {meta.delayed && <span className="shrink-0 uppercase tracking-wide">delayed</span>}
    </div>
  );
}
