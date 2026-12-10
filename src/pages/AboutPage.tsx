import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Database, ExternalLink, FlaskConical, ShieldAlert } from 'lucide-react';
import { Badge } from '../components/ui';
import { useWorkspace } from '../routes/workspace';
import { pairSlug } from '../lib/market/pairs';

const SOURCES = [
  {
    name: 'Twelve Data',
    what: 'Quotes and OHLC candle series for forex, gold and indices.',
    where: 'Server routes /api/quotes and /api/candles. The API key never reaches the browser.',
    caveat: 'Free plans are delayed and rate-limited; when no key is configured the app uses labelled sample data.',
  },
  {
    name: 'CFTC Commitments of Traders',
    what: 'Weekly positioning data for the Macro section.',
    where: 'Server route /api/cot, public CFTC files.',
    caveat: 'Published weekly and may lag the market by several days.',
  },
  {
    name: 'TradingView',
    what: 'Ticker, mini chart, advanced chart, technical-rating panel, heat map and economic calendar.',
    where: 'Official embedded widgets loaded directly by the browser.',
    caveat: 'TradingView receives the browser request and may set its own cookies. Widget values may differ from the app’s own rules.',
  },
  {
    name: 'Central-bank reference table',
    what: 'A hand-checked snapshot of policy rates and decision dates.',
    where: 'Stored in the app and displayed with links to each central bank.',
    caveat: 'Not a live feed. Verify the current rate at the source before using it.',
  },
];

export default function AboutPage() {
  const { lastPair } = useWorkspace();

  useEffect(() => {
    document.title = 'About · ProFX Analysis';
  }, []);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">About</p>
        <h1 className="text-2xl font-bold text-text-primary">A small, inspectable research desk</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          ProFX Analysis is an independent, open-source technical-research project by Samuel. It turns free market data
          into a fixed rule score, a volatility-based plan and a written verdict — and shows its working.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Badge variant="gold">Independent project</Badge>
          <Badge variant="neutral">No accounts</Badge>
          <Badge variant="neutral">No analytics</Badge>
          <Badge variant="neutral">Not financial advice</Badge>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            title: 'Deterministic, not predictive',
            copy: 'Seven weighted rules produce a score in −100…+100. The same candles and settings always produce the same result. The score is not a forecast.',
            icon: FlaskConical,
          },
          {
            title: 'Show the source',
            copy: 'Every live panel names its provider and timestamp. Sample data is labelled as sample. The hand-checked rate table is dated and linked.',
            icon: Database,
          },
          {
            title: 'State the limits',
            copy: 'No backtest, no win rate and no performance claim is published. Scenario weights are model scores, not probabilities.',
            icon: ShieldAlert,
          },
        ].map(({ title, copy, icon: Icon }) => (
          <section key={title} className="rounded-2xl border border-border-subtle bg-bg-card/50 p-4">
            <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-gold/10 text-gold"><Icon size={15} /></div>
            <h2 className="text-sm font-bold text-text-primary">{title}</h2>
            <p className="mt-1.5 text-[11px] leading-relaxed text-text-secondary">{copy}</p>
          </section>
        ))}
      </div>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/50 p-5">
        <h2 className="text-sm font-bold text-text-primary">How a pair page is built</h2>
        <ol className="mt-3 grid gap-3 text-[11px] leading-relaxed text-text-secondary md:grid-cols-2">
          <li><span className="font-semibold text-gold">1. Data.</span> Five candle series (15m, 1H, 4H, daily, weekly) are loaded, or labelled sample series are used.</li>
          <li><span className="font-semibold text-gold">2. Indicators.</span> EMA trend, RSI, ATR, Bollinger width, swing structure, higher-timeframe alignment and candle patterns are computed.</li>
          <li><span className="font-semibold text-gold">3. Score.</span> Fixed rules add or subtract points. Contributions are listed individually in the verdict.</li>
          <li><span className="font-semibold text-gold">4. Plan.</span> Entry, stop and 1.5R/2.5R targets are derived from ATR and the nearest swing, with explicit invalidation.</li>
        </ol>
        <Link to={`/analysis/${pairSlug(lastPair)}/summary`} className="mt-4 inline-block text-[11px] font-semibold text-gold hover:underline">
          Open the {lastPair} analysis →
        </Link>
      </section>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/50 p-5" aria-labelledby="sources-heading">
        <h2 id="sources-heading" className="text-sm font-bold text-text-primary">Data sources and their limits</h2>
        <div className="mt-3 space-y-3">
          {SOURCES.map((source) => (
            <div key={source.name} className="rounded-lg border border-border-subtle bg-bg-elevated/20 p-3">
              <h3 className="text-xs font-semibold text-text-primary">{source.name}</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-text-secondary">{source.what}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-text-muted">{source.where}</p>
              <p className="mt-1 text-[10px] leading-relaxed text-gold/80">{source.caveat}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/50 p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-text-primary">
          <BookOpen size={15} className="text-gold" /> What this project is not
        </h2>
        <ul className="mt-2 space-y-2 text-[11px] leading-relaxed text-text-secondary">
          <li>• Not a broker, fund, signal service or licensed adviser.</li>
          <li>• Not a backtest. No historical win rate is claimed for the rule score.</li>
          <li>• Not a real-time execution system. Quotes may be delayed and alerts only run while the tab is open.</li>
          <li>• Not personalised. The engine does not know your account, risk tolerance or objectives.</li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-3 border-t border-border-subtle pt-3">
          <a
            href="https://github.com/Samuel-Fx-1/FX-Analysis"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gold hover:underline"
          >
            Source on GitHub <ExternalLink size={11} />
          </a>
          <Link to="/disclaimer" className="text-[11px] font-semibold text-gold hover:underline">Risk disclaimer</Link>
          <Link to="/track-record" className="text-[11px] font-semibold text-gold hover:underline">Track-record method</Link>
        </div>
      </section>
    </div>
  );
}
