import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Crosshair,
  Eye,
  Globe,
  Layers,
  Plus,
  Scale,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { CandlestickPatterns } from '../components/sections/CandlestickPatterns';
import { Levels } from '../components/sections/Levels';
import { Macro } from '../components/sections/Macro';
import { MultiTimeframe } from '../components/sections/MultiTimeframe';
import { Overview } from '../components/sections/Overview';
import { Scenarios } from '../components/sections/Scenarios';
import { Setup } from '../components/sections/Setup';
import { SmartMoney } from '../components/sections/SmartMoney';
import { Structure } from '../components/sections/Structure';
import { TechnicalAnalysis } from '../components/sections/TechnicalAnalysis';
import { Verdict } from '../components/sections/Verdict';
import { Volatility } from '../components/sections/Volatility';
import { useMarketData } from '../hooks/useMarketData';
import { useSymbolAnalysis } from '../hooks/useSymbolAnalysis';
import { formatAsOf, formatPercent, formatPrice } from '../lib/market/format';
import { INSTRUMENTS, findInstrument } from '../lib/market/instruments';
import type { Instrument } from '../types/market';
import { findInstrumentBySlug, pairSlug } from '../lib/market/pairs';
import { useWorkspace } from '../routes/workspace';
import type { SymbolAnalysis } from '../hooks/useSymbolAnalysis';
import { Badge } from '../components/ui';

const TABS = [
  { id: 'summary', label: 'Summary', icon: Eye },
  { id: 'structure', label: 'Structure', icon: Layers },
  { id: 'timeframes', label: 'Timeframes', icon: BarChart3 },
  { id: 'technical', label: 'Technical', icon: Activity },
  { id: 'ict-smc', label: 'ICT / SMC', icon: Crosshair },
  { id: 'patterns', label: 'Patterns', icon: Sparkles },
  { id: 'macro', label: 'Macro', icon: Globe },
  { id: 'scenarios', label: 'Scenarios', icon: Scale },
  { id: 'setup', label: 'Setup', icon: Target },
  { id: 'verdict', label: 'Verdict', icon: Star },
] as const;

type SectionId = (typeof TABS)[number]['id'];
const SECTION_IDS = new Set<string>(TABS.map((tab) => tab.id));

function pairHref(symbol: string, section: SectionId = 'summary'): string {
  return `/analysis/${pairSlug(symbol)}/${section}`;
}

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
              to={pairHref(instrument.symbol)}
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

function AnalysisHeader({ data, instrument }: { data: SymbolAnalysis; instrument: Instrument }) {
  const { snapshot } = useMarketData();
  const { watchlist, addToWatchlist } = useWorkspace();
  const quote = snapshot.quotes.find((item) => item.symbol === instrument.symbol);
  const report = data.report;
  const live = data.isLive;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border-subtle bg-bg-card/60 p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[10px] text-text-muted">
            <Link to="/" className="hover:text-gold">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to={`/analysis/${pairSlug(instrument.symbol)}`} className="hover:text-gold">Analysis</Link>
            <span aria-hidden="true">/</span>
            <span className="text-text-secondary">{instrument.symbol}</span>
          </nav>
          <div className="flex flex-wrap items-baseline gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">{instrument.label}</h1>
            <span className="text-[10px] uppercase tracking-wider text-text-muted">{instrument.group}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {report ? (
              <>
                <span className="price-font text-lg font-semibold text-text-primary">{formatPrice(report.close, instrument.precision)}</span>
                <span className={quote && quote.changePercent < 0 ? 'text-bear' : 'text-bull'}>
                  {quote ? formatPercent(quote.changePercent) : '—'}
                </span>
                <Badge variant={report.bias === 'bullish' ? 'bull' : report.bias === 'bearish' ? 'bear' : 'neutral'}>
                  {report.bias}
                </Badge>
                <Badge variant={report.score > 0 ? 'bull' : report.score < 0 ? 'bear' : 'neutral'}>
                  Score {report.score > 0 ? '+' : ''}{report.score}
                </Badge>
              </>
            ) : (
              <span className="text-text-muted">Waiting for candles…</span>
            )}
          </div>
          <p className="text-[10px] text-text-secondary">
            {live ? 'Live provider data' : 'Sample data'} · 4H candles {formatAsOf(data.states['4h'].series.meta.asOf)} ·{' '}
            {data.states['4h'].series.candles.length} bars
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => addToWatchlist(instrument.symbol)}
            disabled={watchlist.includes(instrument.symbol)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-medium px-2.5 py-1.5 text-[11px] font-semibold text-text-secondary hover:border-gold/50 hover:text-gold disabled:opacity-40"
          >
            <Plus size={12} /> {watchlist.includes(instrument.symbol) ? 'In watchlist' : 'Watchlist'}
          </button>
          <Link
            to="/alerts"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-medium px-2.5 py-1.5 text-[11px] font-semibold text-text-secondary hover:border-gold/50 hover:text-gold"
          >
            <Bell size={12} /> Alerts
          </Link>
        </div>
      </div>

      {data.status === 'error' && data.error && (
        <p role="alert" className="mt-3 rounded-lg border border-gold/20 bg-gold/5 p-2 text-[10px] text-text-secondary">
          Live data failed, so the figures below use sample candles. {data.error}
        </p>
      )}
    </section>
  );
}

function SectionTabs({ symbol, active }: { symbol: string; active: SectionId }) {
  return (
    <nav aria-label="Analysis sections" className="overflow-x-auto">
      <ul className="flex min-w-max gap-1 rounded-xl border border-border-subtle bg-bg-card/60 p-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <li key={id}>
            <Link
              to={pairHref(symbol, id)}
              aria-current={active === id ? 'page' : undefined}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold transition-colors ${
                active === id ? 'bg-gold text-black' : 'text-text-secondary hover:bg-bg-elevated/60 hover:text-text-primary'
              }`}
            >
              <Icon size={13} /> {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function ActiveSection({ id, data, instrument }: { id: SectionId; data: SymbolAnalysis; instrument: Instrument }) {
  if (id === 'summary') return <Overview data={data} instrument={instrument} />;
  if (id === 'structure') return <Structure data={data} instrument={instrument} />;
  if (id === 'timeframes') return <MultiTimeframe data={data} instrument={instrument} />;
  if (id === 'technical') return <TechnicalAnalysis data={data} instrument={instrument} />;
  if (id === 'ict-smc') {
    return (
      <>
        <SmartMoney data={data} instrument={instrument} />
        <Levels data={data} instrument={instrument} />
      </>
    );
  }
  if (id === 'patterns') {
    return (
      <>
        <CandlestickPatterns data={data} instrument={instrument} />
        <Volatility data={data} instrument={instrument} />
      </>
    );
  }
  if (id === 'macro') return <Macro instrument={instrument} />;
  if (id === 'scenarios') return <Scenarios data={data} instrument={instrument} />;
  if (id === 'setup') return <Setup data={data} instrument={instrument} />;
  return <Verdict data={data} instrument={instrument} />;
}

function AnalysisView({ instrument, section }: { instrument: Instrument; section: SectionId }) {
  const data = useSymbolAnalysis(instrument.symbol);
  const { rememberPair } = useWorkspace();

  useEffect(() => {
    rememberPair(instrument.symbol);
  }, [instrument.symbol, rememberPair]);

  useEffect(() => {
    const label = TABS.find((tab) => tab.id === section)?.label ?? 'Summary';
    document.title = `${instrument.symbol} · ${label} · ProFX Analysis`;
  }, [instrument.symbol, section]);

  return (
    <div className="space-y-5">
      <AnalysisHeader data={data} instrument={instrument} />
      <SectionTabs symbol={instrument.symbol} active={section} />
      <ErrorBoundary key={`${instrument.symbol}-${section}`} name={section}>
        <ActiveSection id={section} data={data} instrument={instrument} />
      </ErrorBoundary>
    </div>
  );
}

export default function AnalysisPage() {
  const { pair, section } = useParams<{ pair: string; section?: string }>();
  const { lastPair } = useWorkspace();
  const instrument = findInstrumentBySlug(pair);
  const active = section ?? 'summary';

  if (!instrument) return <PairFallback slug={pair ?? ''} />;
  if (!SECTION_IDS.has(active)) {
    return <Navigate to={`/analysis/${pairSlug(instrument.symbol)}`} replace />;
  }

  // Keep the selected instrument valid even if the page is opened from a stale link.
  const resolved = findInstrument(instrument.symbol) ?? findInstrument(lastPair) ?? instrument;
  return <AnalysisView instrument={resolved} section={active as SectionId} />;
}

export { PairFallback };
