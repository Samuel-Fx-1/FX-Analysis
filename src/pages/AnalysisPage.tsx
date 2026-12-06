import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Instrument } from '../types/market';
import { INSTRUMENTS } from '../lib/market/instruments';
import { findInstrumentBySlug, pairSlug } from '../lib/market/pairs';
import { useWorkspace } from '../routes/workspace';

function PairFallback({ slug }: { slug: string }) {
  return (
    <section className="rounded-2xl border border-gold/20 bg-bg-card/50 p-6">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Unknown instrument</p>
      <h1 className="mt-2 text-2xl font-bold text-text-primary">
        We could not find “{slug || 'that pair'}”.
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-text-secondary">
        Supported pairs use the instrument name without punctuation: EUR/USD is <code className="text-gold">eurusd</code>,
        XAU/USD is <code className="text-gold">xauusd</code>, and SPX 500 is <code className="text-gold">spx500</code>.
      </p>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {INSTRUMENTS.map((instrument) => (
          <li key={instrument.symbol}>
            <Link
              to={`/analysis/${pairSlug(instrument.symbol)}`}
              className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-primary/40 px-3 py-2 text-xs text-text-secondary hover:border-gold/40 hover:text-gold"
            >
              <span className="font-semibold text-text-primary">{instrument.label}</span>
              <span className="text-[10px]">{instrument.group}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/" className="mt-5 inline-block text-xs font-semibold text-gold hover:underline">Back to home</Link>
    </section>
  );
}

function AnalysisPlaceholder({ instrument }: { instrument: Instrument }) {
  return (
    <section className="rounded-2xl border border-border-subtle bg-bg-card/50 p-6">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Analysis</p>
      <h1 className="mt-2 text-2xl font-bold text-text-primary">{instrument.label}</h1>
      <p className="mt-2 text-sm text-text-secondary">The section tabs for this pair are being assembled.</p>
    </section>
  );
}

export default function AnalysisPage() {
  const { pair } = useParams<{ pair: string }>();
  const { rememberPair } = useWorkspace();
  const instrument = findInstrumentBySlug(pair);

  useEffect(() => {
    if (instrument) rememberPair(instrument.symbol);
  }, [instrument, rememberPair]);

  if (!instrument) return <PairFallback slug={pair ?? ''} />;
  return <AnalysisPlaceholder instrument={instrument} />;
}
