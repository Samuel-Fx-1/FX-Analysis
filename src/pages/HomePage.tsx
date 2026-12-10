import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  Gauge,
  LineChart,
  NotebookPen,
  Target,
} from 'lucide-react';
import { useMarketData } from '../hooks/useMarketData';
import { useScoreSnapshot } from '../hooks/useScoreSnapshot';
import { formatAsOf, formatPercent, formatPrice } from '../lib/market/format';
import { requireInstrument } from '../lib/market/instruments';
import { pairSlug } from '../lib/market/pairs';
import { useWorkspace } from '../routes/workspace';
import { Badge } from '../components/ui';
import { SkeletonLine } from '../components/Skeleton';

const QUICK_LINKS = [
  { to: '/analysis', label: 'Pair analysis', text: 'Ten inspectable sections from structure to verdict.', icon: LineChart },
  { to: '/markets', label: 'Markets', text: 'Heat map, cross rates, currency strength and correlations.', icon: BarChart3 },
  { to: '/calendar', label: 'Calendar', text: 'Economic events and central-bank reference rates.', icon: CalendarDays },
  { to: '/tools', label: 'Tools', text: 'Position size, pip value and prop-firm buffers.', icon: Gauge },
  { to: '/journal', label: 'Journal', text: 'Log trades locally and review expectancy.', icon: NotebookPen },
  { to: '/learn', label: 'Learn', text: 'Plain-language glossary for the terms on this site.', icon: BookOpen },
  { to: '/track-record', label: 'Track record', text: 'What the journal does and does not prove.', icon: Target },
  { to: '/alerts', label: 'Alerts', text: 'Local price alerts evaluated against the latest quote.', icon: Bell },
];

/**
 * Each score card builds its own indicators. Mounting four of them in the same
 * commit produced one long main-thread task, so they are released one at a
 * time in idle windows; the grid keeps its shape with skeleton slots.
 */
function useStagedCount(total: number): number {
  const [mounted, setMounted] = useState(0);

  useEffect(() => {
    if (total === 0) return;
    let cancelled = false;
    let index = 0;

    const step = () => {
      if (cancelled) return;
      index += 1;
      setMounted(index);
      if (index < total) schedule();
    };
    const schedule = () => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(step, { timeout: 600 });
      } else {
        window.setTimeout(step, 80);
      }
    };

    schedule();
    return () => {
      cancelled = true;
    };
  }, [total]);

  return mounted;
}

function ScoreCardSlot() {
  return (
    <div className="rounded-xl border border-border-subtle bg-bg-card/40 p-4" aria-hidden="true">
      <div className="h-4 w-24 rounded bg-bg-elevated/60" />
      <div className="mt-4 h-5 w-20 rounded bg-bg-elevated/50" />
      <div className="mt-3 h-3 w-2/3 rounded bg-bg-elevated/40" />
    </div>
  );
}

function ScoreCard({ symbol }: { symbol: string }) {
  const instrument = requireInstrument(symbol);
  const { report, status, isLive, asOf } = useScoreSnapshot(symbol);
  const { snapshot } = useMarketData();
  const quote = snapshot.quotes.find((item) => item.symbol === symbol);
  const leading = report?.scenarios[0] ?? null;

  return (
    <Link
      to={`/analysis/${pairSlug(symbol)}/summary`}
      className="group rounded-xl border border-border-subtle bg-bg-card/60 p-4 transition-colors hover:border-gold/40 hover:bg-bg-card"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-sm font-bold text-text-primary group-hover:text-gold">{instrument.label}</div>
          <div className="mt-0.5 text-[10px] text-text-muted">{instrument.group}</div>
        </div>
        {report ? (
          <Badge variant={report.bias === 'bullish' ? 'bull' : report.bias === 'bearish' ? 'bear' : 'neutral'}>
            {report.bias}
          </Badge>
        ) : (
          <span className="text-[10px] text-text-muted">{status === 'error' ? 'sample' : 'loading'}</span>
        )}
      </div>

      {report ? (
        <>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="price-font text-lg font-semibold text-text-primary">{formatPrice(report.close, instrument.precision)}</span>
            <span className={`text-xs font-semibold ${report.score >= 0 ? 'text-bull' : 'text-bear'}`}>
              {report.score > 0 ? '+' : ''}{report.score}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px]">
            <span className={quote && quote.changePercent < 0 ? 'text-bear' : 'text-bull'}>
              {quote ? formatPercent(quote.changePercent) : '—'}
            </span>
            <span className={isLive ? 'text-info' : 'text-gold'}>{isLive ? 'Live' : 'Sample'}</span>
          </div>
          {leading && (
            <div className="mt-3 border-t border-border-subtle pt-2 text-[10px] text-text-secondary">
              <span className="text-text-muted">Lead model score: </span>
              {leading.label} {leading.modelScore}/100
            </div>
          )}
        </>
      ) : (
        <div className="mt-4 space-y-2">
          <SkeletonLine width="w-2/3" />
          <SkeletonLine width="w-1/3" />
          <span className="sr-only">{instrument.label} score loading</span>
        </div>
      )}
      <div className="mt-2 text-[9px] font-mono text-text-muted">4H · {formatAsOf(asOf)}</div>
    </Link>
  );
}

export default function HomePage() {
  const { lastPair, watchlist } = useWorkspace();
  const analysisHref = `/analysis/${pairSlug(lastPair)}`;
  const scoreSymbols = watchlist.slice(0, 4);
  const mountedScores = useStagedCount(scoreSymbols.length);

  useEffect(() => {
    document.title = 'ProFX Analysis | Rule-based Forex & Gold Research';
  }, []);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl border border-gold/20 bg-gradient-to-br from-gold/10 via-bg-card to-bg-primary p-6 sm:p-10">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
        <div className="relative max-w-2xl space-y-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Forex · Gold · Indices</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-text-primary">
            Research you can <span className="gradient-text">inspect</span>, not signals you have to trust.
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-text-secondary">
            ProFX turns candles into a deterministic rule score, an ATR-based plan and a plain-language verdict. Every
            number links to the rule and the candle window behind it.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to={analysisHref}
              className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2 text-xs font-bold text-black hover:bg-amber-400"
            >
              Analyze {lastPair} <ArrowRight size={14} />
            </Link>
            <Link
              to="/markets"
              className="inline-flex items-center gap-2 rounded-lg border border-border-medium px-4 py-2 text-xs font-semibold text-text-secondary hover:border-gold/50 hover:text-gold"
            >
              Explore markets
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="scores-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="scores-heading" className="text-lg font-bold text-text-primary">Latest model scores</h2>
            <p className="text-xs text-text-secondary">
              A 4H-only score for the first four instruments in your watchlist. Open a pair for daily and weekly filters.
            </p>
          </div>
          <span className="text-[10px] text-text-muted">Not backtested · not probabilities</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {scoreSymbols.map((symbol, index) =>
            index < mountedScores ? <ScoreCard key={symbol} symbol={symbol} /> : <ScoreCardSlot key={symbol} />,
          )}
        </div>
      </section>

      <section aria-labelledby="quick-links-heading" className="space-y-3">
        <div>
          <h2 id="quick-links-heading" className="text-lg font-bold text-text-primary">Pick a workspace</h2>
          <p className="text-xs text-text-secondary">Each page has one job and loads only its own code.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_LINKS.map(({ to, label, text, icon: Icon }) => (
            <Link
              key={to}
              to={to === '/analysis' ? analysisHref : to}
              className="group rounded-xl border border-border-subtle bg-bg-card/60 p-4 transition-colors hover:border-gold/40 hover:bg-bg-card"
            >
              <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-gold/10 text-gold">
                <Icon size={15} />
              </div>
              <div className="text-sm font-semibold text-text-primary group-hover:text-gold">{label}</div>
              <p className="mt-1 text-[11px] leading-relaxed text-text-secondary">{text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3" aria-label="How the analysis works">
        {[
          ['Seven rules, one score', 'Trend, momentum, structure, volatility and higher-timeframe filters add and subtract fixed points.'],
          ['Plan from volatility', 'Entry, stop and targets come from ATR and the nearest confirmed swing — not a fixed pip guess.'],
          ['Sources stay visible', 'Live provider data is labelled with its timestamp; sample data is labelled as sample.'],
        ].map(([title, copy]) => (
          <div key={title} className="rounded-xl border border-border-subtle bg-bg-card/40 p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gold">{title}</h2>
            <p className="mt-2 text-[11px] leading-relaxed text-text-secondary">{copy}</p>
          </div>
        ))}
      </section>

      <p className="text-center text-[10px] text-text-secondary">
        Header quotes cover the instruments in your watchlist and are labelled live or sample. Analysis is educational and
        is not financial advice.
      </p>
    </div>
  );
}
