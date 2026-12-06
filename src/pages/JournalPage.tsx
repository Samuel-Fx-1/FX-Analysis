import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Calculator, Info } from 'lucide-react';
import { JournalPanel } from '../components/panels/JournalPanel';
import { Badge, BulletPoint } from '../components/ui';
import { useMarketData } from '../hooks/useMarketData';
import { requireInstrument } from '../lib/market/instruments';
import { useWorkspace } from '../routes/workspace';

export default function JournalPage() {
  const { lastPair } = useWorkspace();
  const { snapshot, isLive } = useMarketData();
  const instrument = requireInstrument(lastPair);
  const quote = snapshot.quotes.find((item) => item.symbol === lastPair);
  const prices = useMemo(() => {
    const map: Record<string, number | undefined> = {};
    for (const item of snapshot.quotes) map[item.symbol] = item.price;
    return map;
  }, [snapshot.quotes]);

  useEffect(() => {
    document.title = 'Journal · ProFX Analysis';
  }, []);

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Journal</p>
        <h1 className="text-2xl font-bold text-text-primary">Your trade record, in this browser</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          Log entries with the stop and target you actually used. R multiples are calculated from those prices, not from
          the model plan, so the record reflects your decisions.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-4 sm:p-5" aria-label="Trade journal">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-text-primary">
              <BookOpen size={15} className="text-gold" /> Trades
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-text-muted">New entries prefill with {lastPair}</span>
              <Badge variant={isLive ? 'info' : 'gold'}>{isLive ? 'Live quotes' : 'Sample quotes'}</Badge>
            </div>
          </div>
          <JournalPanel instrument={instrument} price={quote?.price ?? null} prices={prices} />
        </section>

        <aside className="space-y-3">
          <div className="rounded-2xl border border-border-subtle bg-bg-card/50 p-4">
            <h2 className="flex items-center gap-2 text-xs font-bold text-text-primary">
              <Info size={13} className="text-gold" /> How R is calculated
            </h2>
            <p className="mt-2 text-[11px] leading-relaxed text-text-secondary">
              Risk is the distance from entry to stop. A closed trade's R equals (exit − entry) ÷ (entry − stop), signed
              for direction. The journal exposes the formula so a lucky small stop cannot look like skill.
            </p>
            <BulletPoint>
              Stats are descriptive and unverified. They are not a track record unless every trade is logged.
            </BulletPoint>
          </div>
          <div className="rounded-2xl border border-border-subtle bg-bg-card/50 p-4">
            <h2 className="flex items-center gap-2 text-xs font-bold text-text-primary">
              <Calculator size={13} className="text-gold" /> Before you log
            </h2>
            <p className="mt-2 text-[11px] leading-relaxed text-text-secondary">
              Size the position and convert the stop to pips first; the journal records prices and R, not dollar risk.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <Link to="/tools/position-size" className="text-[11px] font-semibold text-gold hover:underline">Position size calculator →</Link>
              <Link to="/track-record" className="text-[11px] font-semibold text-gold hover:underline">Track-record method →</Link>
            </div>
          </div>
          <p className="px-1 text-[10px] leading-relaxed text-text-muted">
            Stored in localStorage. Clearing site data or using another browser removes the record. ProFX does not upload
            or back it up.
          </p>
        </aside>
      </div>
    </div>
  );
}
