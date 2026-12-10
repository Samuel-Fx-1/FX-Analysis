import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BellRing } from 'lucide-react';
import { AlertsPanel } from '../components/panels/AlertsPanel';
import { TelegramAlertsPanel } from '../components/panels/TelegramAlertsPanel';
import { InstrumentPicker } from '../components/tools/InstrumentPicker';
import { Badge, BulletPoint } from '../components/ui';
import { useMarketData } from '../hooks/useMarketData';
import { formatPrice } from '../lib/market/format';
import { requireInstrument } from '../lib/market/instruments';
import { pairSlug } from '../lib/market/pairs';
import { useWorkspace } from '../routes/workspace';

export default function AlertsPage() {
  const { lastPair, rememberPair } = useWorkspace();
  const [symbol, setSymbol] = useState(lastPair);
  const { snapshot, isLive } = useMarketData();
  const instrument = requireInstrument(symbol);
  const quote = snapshot.quotes.find((item) => item.symbol === symbol);

  useEffect(() => {
    document.title = 'Alerts · ProFX Analysis';
  }, []);

  useEffect(() => {
    setSymbol(lastPair);
  }, [lastPair]);

  function changeInstrument(next: string) {
    setSymbol(next);
    rememberPair(next);
  }

  return (
    <div className="space-y-5">
      <Link to="/" className="inline-flex items-center gap-1 text-[11px] text-text-secondary hover:text-gold">
        <ArrowLeft size={12} /> Back to home
      </Link>
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Alerts</p>
        <h1 className="text-2xl font-bold text-text-primary">Local price alerts</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          In-browser alerts are checked against quotes while ProFX is open in this browser. Telegram alerts (below) are
          stored on the server and fire even when the tab is closed, when the server is configured for delivery.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,420px)_1fr]">
        <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-5" aria-label="Alert setup">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-text-primary">
            <BellRing size={14} className="text-gold" /> New alert
          </div>
          <div className="space-y-3">
            <InstrumentPicker value={symbol} onChange={changeInstrument} />
            <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-elevated/30 px-3 py-2">
              <div>
                <div className="text-[9px] uppercase tracking-wider text-text-muted">Latest quote</div>
                <div className="price-font text-sm text-text-primary">
                  {quote ? formatPrice(quote.price, instrument.precision) : 'Waiting…'}
                </div>
              </div>
              <Badge variant={isLive ? 'info' : 'gold'}>{isLive ? 'Live' : 'Sample'}</Badge>
            </div>
            <AlertsPanel instrument={instrument} price={quote?.price ?? null} />
          </div>
        </section>

        <aside className="space-y-3">
          <div className="rounded-2xl border border-border-subtle bg-bg-card/50 p-4">
            <h2 className="text-xs font-bold text-text-primary">What an alert does</h2>
            <ul className="mt-2 space-y-2 text-[11px] leading-relaxed text-text-secondary">
              <li>• Compares the latest loaded quote with your price and condition.</li>
              <li>• Marks the row green once triggered and keeps it visible until you delete it.</li>
              <li>• Refreshes when the header quote poll runs; it is not a tick-by-tick feed.</li>
              <li>• Survives a reload because it is saved in localStorage.</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-border-subtle bg-bg-card/50 p-4">
            <TelegramAlertsPanel instrument={instrument} price={quote?.price ?? null} />
          </div>
          <div className="rounded-2xl border border-border-subtle bg-bg-card/50 p-4">
            <h2 className="text-xs font-bold text-text-primary">Limitations</h2>
            <div className="mt-2 space-y-2">
              <BulletPoint variant="warning">
                No notification is delivered when the tab is closed. This is not a substitute for a broker's alert system.
              </BulletPoint>
              <BulletPoint>
                A triggered alert is information, not a recommendation to buy or sell.
              </BulletPoint>
            </div>
            <Link
              to={`/analysis/${pairSlug(symbol)}/summary`}
              className="mt-3 inline-block text-[11px] font-semibold text-gold hover:underline"
            >
              Open {symbol} analysis →
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
