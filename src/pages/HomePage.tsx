import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Clock,
  GraduationCap,
  LineChart,
  Shield,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useMarketData } from '../hooks/useMarketData';
import { useScoreSnapshot } from '../hooks/useScoreSnapshot';
import { useCandles } from '../hooks/useCandles';
import { sessionStates } from '../lib/sessions';
import { formatAsOf, formatPercent, formatPrice } from '../lib/market/format';
import { requireInstrument } from '../lib/market/instruments';
import { pairSlug } from '../lib/market/pairs';
import { useWorkspace } from '../routes/workspace';
import { BOOKS } from '../data/books';
import { Badge } from '../components/ui';
import { SkeletonLine } from '../components/Skeleton';

const PILLARS = [
  { to: '/analysis', icon: LineChart, title: 'ANALYZE', desc: 'Multi-timeframe analysis, trend and momentum scores, key levels and ATR-based trade plans for every instrument.', bullets: ['4H / daily / weekly filters', 'ATR-based entry, stop and targets', 'Every number traceable to candles'] },
  { to: '/learn', icon: GraduationCap, title: 'LEARN', desc: 'A free library of books and lessons: from your first candlestick to chart patterns, indicators and risk.', bullets: ['14 free books', 'Plain-language glossary', 'Risk and psychology'] },
  { to: '/strategy', icon: Target, title: 'BUILD', desc: 'Turn what you learn into your own written setup: rules, risk per trade, a checklist and a journal.', bullets: ['6-step guided builder', 'Position size, pip value, R:R tools', 'Saves to your browser'] },
];

const LEARNING_PATH = [
  { title: 'Foundations', help: 'Pips, lots, leverage, how a trade works', slugs: ['beginners-guide', 'forex-in-urdu'] },
  { title: 'Read the chart', help: 'Candlesticks, trends, support/resistance, chart patterns', slugs: ['candlesticks', 'candle-stick', 'chart-patterns', 'identifying-chart-patterns', 'trendline-breakout-trading', 'trendline-trading-strategy-secret-revealed'] },
  { title: 'Indicators and confluence', help: 'How to combine tools without clutter', slugs: ['technical-indicators'] },
  { title: 'Risk and psychology', help: 'Position sizing, risk-reward, discipline, journaling', slugs: ['trading-planner', 'jesse-livermore'] },
  { title: 'Build and test', help: 'Write rules, test on history, review', slugs: ['firepips-remote-trading-system', 'trend-ltf-htm', 'hfa-course-outline'] },
];

const STRATEGY_FLOW = [
  'Choose market and timeframe',
  'Define your bias rule',
  'Define your entry trigger',
  'Set stop-loss and target (ATR-based)',
  'Set risk per trade',
  'Test and journal',
];

const TOOLKIT = [
  { to: '/tools/position-size', icon: Calculator, title: 'Position size', text: 'Lots from balance, risk % and stop distance.' },
  { to: '/tools/pip-calculator', icon: TrendingUp, title: 'Pip value', text: 'Pip value and trade P/L in USD.' },
  { to: '/tools/prop-firm', icon: Shield, title: 'Prop-firm buffer', text: 'Daily and max drawdown headroom.' },
  { to: '/strategy', icon: Clock, title: 'Session clock', text: 'Which markets are open now.' },
];

/**
 * Mounts a below-the-fold block only when it approaches the viewport. The
 * price snapshot is the fourth section on mobile, so its four candle series
 * and reports no longer compete with the hero for the main thread on load.
 */
function useInViewMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return { ref, mounted };
}

function ScoreCardSlot() {
  // Same height as a loaded card (188px at mobile width) so swapping the slot
  // for the card does not move the rest of the page and force a full re-layout.
  return <div className="min-h-[188px] rounded-xl border border-border-subtle bg-bg-card/40 p-4" aria-hidden="true"><div className="h-4 w-24 rounded bg-bg-elevated/60" /><div className="mt-4 h-5 w-20 rounded bg-bg-elevated/50" /><div className="mt-3 h-3 w-2/3 rounded bg-bg-elevated/40" /></div>;
}

function ScoreCard({ symbol }: { symbol: string }) {
  const instrument = requireInstrument(symbol);
  const { report, status, isLive, asOf } = useScoreSnapshot(symbol);
  const { snapshot } = useMarketData();
  const quote = snapshot.quotes.find((item) => item.symbol === symbol);
  const leading = report?.scenarios[0] ?? null;
  return (
    <Link to={`/analysis/${pairSlug(symbol)}/summary`} className="group min-h-[188px] rounded-xl border border-border-subtle bg-bg-card/60 p-4 transition-colors hover:border-gold/40 hover:bg-bg-card">
      <div className="flex items-start justify-between gap-2">
        <div><div className="text-sm font-bold text-text-primary group-hover:text-gold">{instrument.label}</div><div className="mt-0.5 text-[10px] text-text-muted">{instrument.group}</div></div>
        {report ? <Badge variant={report.bias === 'bullish' ? 'bull' : report.bias === 'bearish' ? 'bear' : 'neutral'}>{report.bias}</Badge> : <span className="text-[10px] text-text-muted">{status === 'error' ? 'sample' : 'loading'}</span>}
      </div>
      {report ? (
        <>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="price-font text-lg font-semibold text-text-primary">{formatPrice(report.close, instrument.precision)}</span>
            <span className={`text-xs font-semibold ${report.score >= 0 ? 'text-bull' : 'text-bear'}`}>{report.score > 0 ? '+' : ''}{report.score}</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px]">
            <span className={quote && quote.changePercent < 0 ? 'text-bear' : 'text-bull'}>{quote ? formatPercent(quote.changePercent) : '—'}</span>
            <span className={isLive ? 'text-info' : 'text-gold'}>{isLive ? 'Live' : 'Sample'}</span>
          </div>
          {leading && <div className="mt-3 border-t border-border-subtle pt-2 text-[10px] text-text-secondary"><span className="text-text-muted">Lead model score: </span>{leading.label} {leading.modelScore}/100</div>}
        </>
      ) : <div className="mt-4 space-y-2"><SkeletonLine width="w-2/3" /><SkeletonLine width="w-1/3" /><span className="sr-only">{instrument.label} score loading</span></div>}
      <div className="mt-2 text-[9px] font-mono text-text-muted">4H · {formatAsOf(asOf)}</div>
    </Link>
  );
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const w = 120; const h = 36;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / range) * h}`).join(' ');
  const up = values[values.length - 1] >= values[0];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-28" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={up ? 'rgb(34 197 94)' : 'rgb(239 68 68)'} strokeWidth="1.5" />
    </svg>
  );
}

export default function HomePage() {
  const { lastPair, watchlist } = useWorkspace();
  const analysisHref = `/analysis/${pairSlug(lastPair)}`;
  const instrument = requireInstrument(lastPair);
  const { snapshot, isLive } = useMarketData();
  const quote = snapshot.quotes.find((q) => q.symbol === lastPair);
  const { report } = useScoreSnapshot(lastPair);
    const { series, status: candleStatus } = useCandles(lastPair, '4h');
  const sparkValues = useMemo(() => series.candles.slice(-24).map((c: { close: number }) => c.close), [series]);

  const scoreSymbols = watchlist.slice(0, 4);
  const { ref: scoreGridRef, mounted: scoresMounted } = useInViewMount<HTMLDivElement>();

  // returning user data
  const [continueBook, setContinueBook] = useState<{ title: string; page: number; pages: number; slug: string } | null>(null);
  const [continueStep, setContinueStep] = useState<number | null>(null);
  const [indexPages, setIndexPages] = useState<Record<string, number>>({});

  useEffect(() => {
    document.title = 'ProFX Analysis | Rule-based Forex & Gold Research';
  }, []);

  useEffect(() => {
    fetch('/book-pages/index.json').then((r) => r.ok ? r.json() : { books: [] }).then((d) => {
      const map: Record<string, number> = {};
      if (Array.isArray(d?.books)) for (const b of d.books) map[b.slug] = b.pages;
      setIndexPages(map);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    // book progress
    let found: { slug: string; page: number } | null = null;
    for (const b of BOOKS) {
      try {
        const saved = localStorage.getItem(`profx.book.page.${b.slug}`);
        if (saved) { const n = parseInt(saved, 10); if (Number.isFinite(n) && n >= 1) { found = { slug: b.slug, page: n }; break; } }
      } catch { /* ignore */ }
    }
    if (found) {
      const info = BOOKS.find((b) => b.slug === found!.slug)!;
      setContinueBook({ title: info.title, page: found.page, pages: indexPages[found.slug] || 0, slug: found.slug });
    }
    // strategy step
    try {
      const raw = localStorage.getItem('profx.strategy.plan');
      if (raw) { const p = JSON.parse(raw); if (p && Number.isFinite(p.step)) setContinueStep(p.step); }
    } catch { /* ignore */ }
  }, [indexPages]);

  const sessions = useMemo(() => sessionStates(new Date()), []);
  const openSessions = sessions.filter((s) => s.active);

  const hasReturning = Boolean(continueBook || continueStep);

  return (
    <div className="space-y-8">
      {/* 1. HERO */}
      <section className="relative overflow-hidden rounded-2xl border border-gold/20 bg-gradient-to-br from-gold/10 via-bg-card to-bg-primary p-6 sm:p-10">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
        {/* subtle animated candlestick/grid background */}
        <svg className="pointer-events-none absolute right-0 top-0 h-full w-1/2 opacity-20 motion-reduce:hidden" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
          <g stroke="currentColor" className="text-gold" strokeWidth="0.5" fill="none">
            {Array.from({ length: 12 }).map((_, i) => (
              <g key={i} transform={`translate(${i * 16 + 4},0)`}>
                <line x1="4" y1="20" x2="4" y2="80" />
                <rect x="0" y={30 + (i % 3) * 8} width="8" height={20 - (i % 3) * 4} fill="currentColor" opacity="0.4" />
              </g>
            ))}
          </g>
        </svg>
        <div className="relative grid gap-6 lg:grid-cols-2">
          <div className="max-w-2xl space-y-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">FOREX · GOLD · INDICES · LEARNING</p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-text-primary">
              Analyze the market. Learn the craft. Build your own strategy.
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-text-secondary">
              ProFX turns candles into transparent, rule-based research, then teaches you how to read charts, manage risk and design a trading plan you can test and trust.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to={analysisHref} className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2 text-xs font-bold text-black hover:bg-amber-400">
                Analyze {lastPair} <ArrowRight size={14} />
              </Link>
              <Link to="/learn" className="inline-flex items-center gap-2 rounded-lg border border-border-medium px-4 py-2 text-xs font-semibold text-text-secondary hover:border-gold/50 hover:text-gold">
                Start learning
              </Link>
              <Link to="/strategy" className="inline-flex items-center gap-1 text-xs font-semibold text-gold hover:underline">
                Build your strategy <ArrowRight size={12} />
              </Link>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-2 text-[10px] text-text-muted">
              <span>Rule-based, not signals</span><span>·</span>
              <span>Every number is traceable</span><span>·</span>
              <span>Free learning library</span><span>·</span>
              <span>Education only</span>
            </div>
          </div>

          {/* Live snapshot card */}
          <div className="rounded-2xl border border-border-subtle bg-bg-card/70 p-4 backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-gold">Live snapshot</span>
              <span className={`text-[10px] ${isLive ? 'text-info' : 'text-gold'}`}>{isLive ? 'Live' : 'Sample'}</span>
            </div>
            <div className="mt-2 text-sm font-bold text-text-primary">{instrument.label}</div>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="price-font text-2xl font-bold text-text-primary">{quote ? formatPrice(quote.price, instrument.precision) : '—'}</span>
              {quote && <span className={`text-xs font-semibold ${quote.changePercent < 0 ? 'text-bear' : 'text-bull'}`}>{formatPercent(quote.changePercent)}</span>}
            </div>
            <div className="mt-2">
              {report ? <Badge variant={report.bias === 'bullish' ? 'bull' : report.bias === 'bearish' ? 'bear' : 'neutral'}>{report.bias} · {report.score}</Badge> : <span className="text-[10px] text-text-muted">loading score…</span>}
            </div>
            <div className="mt-3"><Sparkline values={sparkValues} /></div>
            <div className="mt-3 flex items-center justify-between text-[10px] text-text-muted">
              <span>4H model score{candleStatus === 'loading' ? ' · loading candles' : ''}</span>
              <Link to={analysisHref} className="font-semibold text-gold hover:underline">Open full analysis →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. RETURNING-USER STRIP */}
      {hasReturning && (
        <section className="rounded-2xl border border-gold/30 bg-gold/5 p-4" aria-label="Continue where you left off">
          <h2 className="text-xs font-bold text-text-primary">Continue where you left off</h2>
          <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
            {continueBook && (
              <Link to={`/books/${continueBook.slug}#page-${continueBook.page}`} className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-card/60 px-3 py-2 hover:border-gold/40">
                <BookOpen size={12} className="text-gold" />
                Continue learning: {continueBook.title}, page {continueBook.page}{continueBook.pages ? ` of ${continueBook.pages}` : ''}
              </Link>
            )}
            {continueStep && (
              <Link to="/strategy" className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-card/60 px-3 py-2 hover:border-gold/40">
                <Target size={12} className="text-gold" />
                Continue your strategy: step {continueStep} of 6
              </Link>
            )}
          </div>
        </section>
      )}

      {/* 3. THREE PILLARS */}
      <section aria-labelledby="pillars-heading" className="space-y-3">
        <div><h2 id="pillars-heading" className="text-lg font-bold text-text-primary">Three things, one platform</h2><p className="text-xs text-text-secondary">Analyze, learn, build — with honesty about risk.</p></div>
        <div className="grid gap-4 md:grid-cols-3">
          {PILLARS.map(({ to, icon: Icon, title, desc, bullets }) => (
            <Link key={to} to={to} className="group rounded-2xl border border-border-subtle bg-bg-card/60 p-5 transition hover:-translate-y-0.5 hover:border-gold/40">
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-gold/10 text-gold"><Icon size={18} /></div>
              <h3 className="text-sm font-bold text-text-primary group-hover:text-gold">{title}</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-text-secondary">{desc}</p>
              <ul className="mt-3 space-y-1">{bullets.map((b) => <li key={b} className="text-[10px] text-text-muted">· {b}</li>)}</ul>
              <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-gold">Open <ArrowRight size={12} /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. TODAY'S MARKET SNAPSHOT */}
      <section aria-labelledby="market-snapshot-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><h2 id="market-snapshot-heading" className="text-lg font-bold text-text-primary">Today's market snapshot</h2><p className="text-xs text-text-secondary">A 4H-only score for the first four instruments in your watchlist. Open a pair for daily and weekly filters.</p></div>
          <span className="text-[10px] text-text-muted">Not backtested · not probabilities</span>
        </div>
        <div ref={scoreGridRef} className="grid gap-3 sm:grid-cols-2">{scoreSymbols.map((symbol) => scoresMounted ? <ScoreCard key={symbol} symbol={symbol} /> : <ScoreCardSlot key={symbol} />)}</div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-border-subtle bg-bg-card/40 p-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-gold">Sessions open now</div>
            <p className="mt-2 text-sm text-text-primary">{openSessions.length > 0 ? openSessions.map((s) => s.name).join(' + ') : 'All major sessions are closed.'}</p>
            <Link to="/learn" className="mt-2 inline-block text-[10px] text-gold hover:underline">See session clock in sidebar →</Link>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-card/40 p-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-gold">Economic calendar</div>
            <p className="mt-2 text-[11px] text-text-secondary">High-impact events and central-bank rates live on the calendar page.</p>
            <Link to="/calendar" className="mt-2 inline-block text-[10px] text-gold hover:underline">Open calendar →</Link>
          </div>
        </div>
      </section>

      {/* 5. LEARNING PATH */}
      <section aria-labelledby="path-heading" className="space-y-3">
        <div><h2 id="path-heading" className="text-lg font-bold text-text-primary">Your learning path</h2><p className="text-xs text-text-secondary">Five stages from basics to a tested strategy. Mark stages done as you go.</p></div>
        <ol className="flex flex-col gap-3 md:flex-row">
          {LEARNING_PATH.map((stage, i) => (
            <li key={stage.title} className="flex-1 rounded-xl border border-border-subtle bg-bg-card/60 p-4">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold/10 text-[10px] font-bold text-gold">{i + 1}</span>
                <span className="text-xs font-bold text-text-primary">{stage.title}</span>
              </div>
              <p className="mt-1 text-[10px] text-text-secondary">{stage.help}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {stage.slugs.map((s) => {
                  const b = BOOKS.find((x) => x.slug === s);
                  return b ? <Link key={s} to={`/books/${s}`} className="rounded bg-bg-elevated/60 px-1.5 py-0.5 text-[9px] text-text-muted hover:text-gold">{b.title}</Link> : null;
                })}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 6. BUILD YOUR STRATEGY */}
      <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-5">
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <h2 className="text-lg font-bold text-text-primary">Build your own strategy</h2>
            <p className="mt-1 text-xs text-text-secondary">Six steps from idea to a written, testable setup.</p>
            <ol className="mt-3 space-y-1">{STRATEGY_FLOW.map((s, i) => <li key={s} className="text-[11px] text-text-secondary"><span className="font-mono text-gold">{i + 1}.</span> {s}</li>)}</ol>
            <Link to="/strategy" className="mt-3 inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2 text-xs font-bold text-black hover:bg-amber-400">Build my strategy <ArrowRight size={14} /></Link>
          </div>
          <div className="rounded-xl border border-gold/20 bg-gold/5 p-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-gold">Example, not a recommendation</div>
            <div className="mt-2 text-xs text-text-primary">"My setup"</div>
            <ul className="mt-2 space-y-1 text-[10px] text-text-secondary">
              <li>Market: EUR/USD · 4H</li>
              <li>Bias: price above 50 EMA on 4H</li>
              <li>Entry: break and retest of level</li>
              <li>Stop: below swing low (1.5x ATR)</li>
              <li>Target: 2x ATR</li>
              <li>Risk: 1% per trade</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 7. FREE LIBRARY PREVIEW */}
      <section aria-labelledby="library-preview-heading" className="space-y-3">
        <div className="flex items-end justify-between">
          <div><h2 id="library-preview-heading" className="text-lg font-bold text-text-primary">Free library</h2><p className="text-xs text-text-secondary">14 books, free to read in your browser.</p></div>
          <Link to="/books" className="text-[11px] font-semibold text-gold hover:underline">Browse all 14 books →</Link>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {BOOKS.slice(0, 8).map((b) => (
            <Link key={b.slug} to={`/books/${b.slug}`} className="shrink-0">
              <img src={`/book-pages/${b.slug}/cover.webp`} alt={`${b.title} cover`} loading="lazy" className="h-32 w-20 rounded-lg border border-border-subtle object-cover" />
            </Link>
          ))}
        </div>
      </section>

      {/* 8. TRADER TOOLKIT */}
      <section aria-labelledby="toolkit-heading" className="space-y-3">
        <div><h2 id="toolkit-heading" className="text-lg font-bold text-text-primary">Trader toolkit</h2><p className="text-xs text-text-secondary">Small calculators and clocks. All client-side.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLKIT.map(({ to, icon: Icon, title, text }) => (
            <Link key={to} to={to} className="group rounded-xl border border-border-subtle bg-bg-card/60 p-4 transition hover:border-gold/40">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-gold/10 text-gold"><Icon size={15} /></div>
              <div className="text-sm font-semibold text-text-primary group-hover:text-gold">{title}</div>
              <p className="mt-1 text-[11px] text-text-secondary">{text}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* 9. HONEST RISK SECTION */}
      <section className="rounded-2xl border border-border-subtle bg-bg-card/40 p-5">
        <h2 className="text-lg font-bold text-text-primary">What ProFX is and is not</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div><div className="text-[10px] font-semibold uppercase tracking-wider text-bull">Is</div><ul className="mt-1 space-y-1 text-[11px] text-text-secondary"><li>Research you can inspect</li><li>Education</li><li>Tools to plan and review</li></ul></div>
          <div><div className="text-[10px] font-semibold uppercase tracking-wider text-bear">Is not</div><ul className="mt-1 space-y-1 text-[11px] text-text-secondary"><li>Signals</li><li>Financial advice</li><li>A promise of profit</li></ul></div>
        </div>
        <p className="mt-3 text-[11px] text-text-secondary">Trading carries a high risk of loss. Most retail traders lose money. Only risk money you can afford to lose. Read the <Link to="/disclaimer" className="text-gold hover:underline">risk disclaimer</Link>.</p>
      </section>

      <p className="text-center text-[10px] text-text-secondary">Analysis is educational and is not financial advice.</p>
    </div>
  );
}