import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { INSTRUMENTS } from '../lib/market/instruments';
import { pairSlug } from '../lib/market/pairs';
import { useWorkspace } from '../routes/workspace';

export default function NotFoundPage() {
  const { lastPair } = useWorkspace();
  return (
    <section className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-border-subtle bg-bg-card/50 p-6 sm:p-10">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/10 text-gold">
        <Compass size={20} />
      </div>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">404</p>
        <h1 className="mt-2 text-2xl font-bold text-text-primary">This page does not exist.</h1>
        <p className="mt-2 text-sm text-text-secondary">
          The link may be old, or the address may be mistyped. Nothing was lost — your watchlist and journal stay in this
          browser.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link to="/" className="inline-flex items-center gap-2 rounded-lg bg-gold px-3 py-2 text-xs font-bold text-black hover:bg-amber-400">
          <ArrowLeft size={13} /> Home
        </Link>
        <Link to={`/analysis/${pairSlug(lastPair)}`} className="inline-flex items-center gap-2 rounded-lg border border-border-medium px-3 py-2 text-xs font-semibold text-text-secondary hover:border-gold/50 hover:text-gold">
          Analyze {lastPair}
        </Link>
      </div>
      <nav aria-label="Popular instruments" className="border-t border-border-subtle pt-4">
        <p className="mb-2 text-[10px] uppercase tracking-wider text-text-muted">Popular instruments</p>
        <div className="flex flex-wrap gap-2">
          {INSTRUMENTS.slice(0, 8).map((instrument) => (
            <Link
              key={instrument.symbol}
              to={`/analysis/${pairSlug(instrument.symbol)}`}
              className="rounded-md border border-border-subtle bg-bg-primary/40 px-2 py-1 text-[11px] text-text-secondary hover:border-gold/40 hover:text-gold"
            >
              {instrument.label}
            </Link>
          ))}
        </div>
      </nav>
    </section>
  );
}
