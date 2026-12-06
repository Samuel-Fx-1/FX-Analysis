import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Crosshair,
  Eye,
  Globe,
  Layers,
  Plus,
  Scale,
  Star,
  Target,
  Zap,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/layout/Header';
import { SessionClock } from './components/layout/SessionClock';
import { SymbolSelector } from './components/layout/SymbolSelector';
import { Watchlist, WatchlistHeading } from './components/layout/Watchlist';
import { Levels } from './components/sections/Levels';
import { Macro } from './components/sections/Macro';
import { MultiTimeframe } from './components/sections/MultiTimeframe';
import { Overview } from './components/sections/Overview';
import { Scenarios } from './components/sections/Scenarios';
import { Setup } from './components/sections/Setup';
import { Structure } from './components/sections/Structure';
import { TechnicalAnalysis } from './components/sections/TechnicalAnalysis';
import { Verdict } from './components/sections/Verdict';
import { Volatility } from './components/sections/Volatility';
import { useMarketData } from './hooks/useMarketData';
import { useSymbolAnalysis } from './hooks/useSymbolAnalysis';
import { formatPrice } from './lib/market/format';
import { DEFAULT_QUOTE_SYMBOLS, DEFAULT_SYMBOL, findInstrument, requireInstrument } from './lib/market/instruments';
import { setQuoteSymbols } from './lib/market/store';

const NAV_ITEMS = [
  { id: 'executive', label: 'Executive Summary', icon: Eye },
  { id: 'structure', label: 'Market Structure', icon: Layers },
  { id: 'mtf', label: 'Multi-Timeframe', icon: BarChart3 },
  { id: 'technical', label: 'Technical Analysis', icon: Activity },
  { id: 'levels', label: 'Levels & Pivots', icon: Crosshair },
  { id: 'volatility', label: 'Volatility', icon: Zap },
  { id: 'macro', label: 'Macro & Calendar', icon: Globe },
  { id: 'scenarios', label: 'Scenarios', icon: Scale },
  { id: 'setup', label: 'Trade Setup', icon: Target },
  { id: 'verdict', label: 'Verdict & Journal', icon: Star },
];

const WATCHLIST_KEY = 'profx.watchlist.v1';
const MAX_WATCHLIST = DEFAULT_QUOTE_SYMBOLS.length + 3;

function loadWatchlist(): string[] {
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    if (!raw) return DEFAULT_QUOTE_SYMBOLS;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_QUOTE_SYMBOLS;
    const symbols = parsed.filter(
      (item): item is string => typeof item === 'string' && item.length > 0 && Boolean(findInstrument(item)),
    );
    return symbols.length > 0 ? symbols.slice(0, MAX_WATCHLIST) : DEFAULT_QUOTE_SYMBOLS;
  } catch {
    return DEFAULT_QUOTE_SYMBOLS;
  }
}

export default function App() {
  const [symbol, setSymbol] = useState(DEFAULT_SYMBOL);
  const [watchlist, setWatchlist] = useState<string[]>(loadWatchlist);
  const [activeSection, setActiveSection] = useState('executive');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const instrument = useMemo(() => requireInstrument(symbol), [symbol]);
  const data = useSymbolAnalysis(symbol);
  const { snapshot } = useMarketData();

  useEffect(() => {
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    } catch {
      // Storage disabled: the watchlist still works for this tab.
    }
  }, [watchlist]);

  useEffect(() => {
    const symbols = [symbol, ...watchlist.filter((item) => item !== symbol)].slice(0, 8);
    setQuoteSymbols(symbols);
  }, [symbol, watchlist]);

  useEffect(() => {
    document.title = `${instrument.symbol} analysis · ProFX`;
  }, [instrument.symbol]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: '-120px 0px -60% 0px', threshold: 0.1 },
    );
    NAV_ITEMS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setSidebarOpen(false);
  };

  const selectSymbol = (next: string) => {
    setSymbol(next);
    setSidebarOpen(false);
  };

  const addToWatchlist = () => {
    setWatchlist((current) => {
      if (current.includes(symbol)) return current;
      return [...current, symbol].slice(-MAX_WATCHLIST);
    });
  };

  const quote = snapshot.quotes.find((item) => item.symbol === symbol);
  const report = data.report;
  const tickerSymbols = useMemo(() => [symbol, ...watchlist.filter((item) => item !== symbol)], [symbol, watchlist]);

  return (
    <div className="min-h-screen bg-bg-primary">
      <Header
        instrument={instrument}
        symbols={tickerSymbols}
        onSelectSymbol={selectSymbol}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((open) => !open)}
      />

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 top-[120px] z-30 bg-black/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed top-[120px] left-0 bottom-0 w-64 bg-bg-secondary/95 backdrop-blur-xl border-r border-border-subtle z-40 overflow-y-auto transform transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-3 space-y-4">
          <SymbolSelector value={symbol} onChange={selectSymbol} />

          <div className="rounded-xl bg-bg-card border border-border-subtle p-2.5">
            <div className="flex items-center justify-between">
              <WatchlistHeading />
              <button
                type="button"
                onClick={addToWatchlist}
                aria-label={`Add ${instrument.label} to watchlist`}
                disabled={watchlist.includes(symbol)}
                className="p-1 rounded text-text-muted hover:text-gold disabled:opacity-30"
              >
                <Plus size={11} />
              </button>
            </div>
            <Watchlist
              symbols={watchlist}
              selected={symbol}
              onSelect={selectSymbol}
              onRemove={(item) => setWatchlist((current) => current.filter((entry) => entry !== item))}
            />
          </div>

          <div className="rounded-xl bg-bg-card border border-border-subtle p-2.5">
            <SessionClock />
          </div>

          <div className="rounded-xl bg-bg-card border border-border-subtle p-3">
            <div className="text-[10px] uppercase tracking-wider text-text-muted mb-2">Quick stats</div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-text-muted">Price</span>
                <span className="text-text-primary font-mono font-semibold">
                  {report ? formatPrice(report.close, instrument.precision) : quote ? formatPrice(quote.price, instrument.precision) : '—'}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-text-muted">Rule score</span>
                <span className={`font-mono font-semibold ${report && report.score < 0 ? 'text-bear' : 'text-bull'}`}>
                  {report ? `${report.score > 0 ? '+' : ''}${report.score}` : '—'}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-text-muted">Bias</span>
                <span className="text-text-primary font-semibold">{report ? report.bias : '—'}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-text-muted">Data</span>
                <span className={data.isLive ? 'text-info font-semibold' : 'text-gold font-semibold'}>
                  {data.isLive ? 'Live' : 'Sample'}
                </span>
              </div>
            </div>
          </div>

          <nav className="space-y-0.5 pb-4">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => scrollTo(id)}
                className={`nav-link w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left transition-all border-l-2 ${
                  activeSection === id
                    ? 'active bg-gold/10 text-gold border-gold'
                    : 'border-transparent text-text-muted hover:text-text-secondary hover:bg-bg-card'
                }`}
              >
                <Icon size={14} />
                <span className="text-xs font-medium">{label}</span>
              </button>
            ))}
          </nav>
        </div>
      </aside>

      <main className="lg:ml-64 pt-[120px]">
        <div className="max-w-5xl mx-auto p-4 lg:p-6 space-y-6">
          <ErrorBoundary name="Executive summary">
            <Overview data={data} instrument={instrument} />
          </ErrorBoundary>
          <ErrorBoundary name="Market structure">
            <Structure data={data} instrument={instrument} />
          </ErrorBoundary>
          <ErrorBoundary name="Multi-timeframe analysis">
            <MultiTimeframe data={data} instrument={instrument} />
          </ErrorBoundary>
          <ErrorBoundary name="Technical analysis">
            <TechnicalAnalysis data={data} instrument={instrument} />
          </ErrorBoundary>
          <ErrorBoundary name="Levels">
            <Levels data={data} instrument={instrument} />
          </ErrorBoundary>
          <ErrorBoundary name="Volatility">
            <Volatility data={data} instrument={instrument} />
          </ErrorBoundary>
          <ErrorBoundary name="Macro">
            <Macro instrument={instrument} />
          </ErrorBoundary>
          <ErrorBoundary name="Scenarios">
            <Scenarios data={data} instrument={instrument} />
          </ErrorBoundary>
          <ErrorBoundary name="Trade setup">
            <Setup data={data} instrument={instrument} />
          </ErrorBoundary>
          <ErrorBoundary name="Verdict">
            <Verdict data={data} instrument={instrument} />
          </ErrorBoundary>

          <footer className="text-center text-[10px] text-text-secondary py-6 space-y-1">
            <p>ProFX Analysis · rule-based technical research for education only, not financial advice.</p>
            <p>
              Prices: Twelve Data when a key is configured, otherwise clearly labelled sample data. Every figure links to
              the computed candle series it came from.
            </p>
            <nav aria-label="Legal and site information" className="flex flex-wrap justify-center gap-4 pt-1">
              <a href="/privacy" className="hover:text-gold">Privacy</a>
              <a href="/terms" className="hover:text-gold">Terms</a>
              <a href="/disclaimer" className="hover:text-gold">Risk disclaimer</a>
            </nav>
          </footer>
        </div>
      </main>
    </div>
  );
}
