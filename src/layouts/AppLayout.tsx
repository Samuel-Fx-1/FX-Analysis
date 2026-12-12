import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  Gauge,
  Home,
  Info,
  LineChart,
  NotebookPen,
    Plus,
  Target,
} from 'lucide-react';
import { Header } from '../components/layout/Header';
import { SessionClock } from '../components/layout/SessionClock';
import { SymbolSelector } from '../components/layout/SymbolSelector';
import { Watchlist, WatchlistHeading } from '../components/layout/Watchlist';
import { requireInstrument } from '../lib/market/instruments';
import { pairSlug } from '../lib/market/pairs';
import { useWorkspace } from '../routes/workspace';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/analysis', label: 'Analysis', icon: LineChart },
  { to: '/markets', label: 'Markets', icon: ChartNoAxesCombined },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/tools', label: 'Tools', icon: Gauge },
  { to: '/journal', label: 'Journal', icon: NotebookPen },
  { to: '/learn', label: 'Learn', icon: BookOpen },
  { to: '/strategy', label: 'Strategy', icon: Target },
  { to: '/track-record', label: 'Track record', icon: Activity },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/about', label: 'About', icon: Info },
];

export function AppLayout() {
  const { lastPair, rememberPair, watchlist, addToWatchlist, removeFromWatchlist, tickerSymbols } = useWorkspace();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const instrument = requireInstrument(lastPair);
  const analysisPath = `/analysis/${pairSlug(lastPair)}`;

  useEffect(() => {
    setSidebarOpen(false);
    if (!location.hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectSymbol = (symbol: string) => {
    rememberPair(symbol);
    navigate(`/analysis/${pairSlug(symbol)}`);
    setSidebarOpen(false);
  };

  const isActive = (to: string, end = false) => {
    if (to === '/analysis') return location.pathname.startsWith('/analysis');
    if (end) return location.pathname === to;
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  return (
    <div className="min-h-screen bg-bg-primary">
      <a href="#main" className="skip-link">Skip to main content</a>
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
          className="fixed inset-0 top-[92px] lg:top-[136px] z-30 bg-black/50 lg:hidden"
        />
      )}

      <aside
        aria-label="Site navigation"
        className={`fixed top-[92px] lg:top-[136px] left-0 bottom-0 w-64 bg-bg-secondary/95 backdrop-blur-xl border-r border-border-subtle z-40 overflow-y-auto transform transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full max-lg:hidden'
        }`}
      >
        <div className="p-3 space-y-4">
          <SymbolSelector value={lastPair} onChange={selectSymbol} />

          <div className="rounded-xl bg-bg-card border border-border-subtle p-2.5">
            <div className="flex items-center justify-between">
              <WatchlistHeading />
              <button
                type="button"
                onClick={() => addToWatchlist(lastPair)}
                aria-label={`Add ${instrument.label} to watchlist`}
                disabled={watchlist.includes(lastPair)}
                className="p-1 rounded text-text-muted hover:text-gold disabled:opacity-30"
              >
                <Plus size={11} />
              </button>
            </div>
            <Watchlist
              symbols={watchlist}
              selected={lastPair}
              onSelect={selectSymbol}
              onRemove={removeFromWatchlist}
            />
          </div>

          <div className="rounded-xl bg-bg-card border border-border-subtle p-2.5">
            <SessionClock />
          </div>

          <nav className="space-y-0.5 pb-4" aria-label="Primary">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to === '/analysis' ? analysisPath : to}
                end={end}
                className={`nav-link flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-all border-l-2 ${
                  isActive(to, end)
                    ? 'active bg-gold/10 text-gold border-gold'
                    : 'border-transparent text-text-muted hover:text-text-secondary hover:bg-bg-card'
                }`}
              >
                <Icon size={14} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>

      <main id="main" tabIndex={-1} className="lg:ml-64 pt-[92px] lg:pt-[136px] focus:outline-none">
        <div className="max-w-5xl mx-auto p-4 lg:p-6 space-y-6">
          <Outlet />
          <footer className="border-t border-border-subtle pt-6 text-center text-[10px] text-text-secondary space-y-2">
            <p>ProFX Analysis · rule-based technical research for education only, not financial advice.</p>
            <p>
              Prices: Twelve Data when a key is configured, otherwise clearly labelled sample data. Every figure links to
              the computed candle series it came from.
            </p>
            <nav aria-label="Legal and site information" className="flex flex-wrap justify-center gap-4">
              <Link to="/about" className="hover:text-gold">About</Link>
              <Link to="/privacy" className="hover:text-gold">Privacy</Link>
              <Link to="/terms" className="hover:text-gold">Terms</Link>
              <Link to="/disclaimer" className="hover:text-gold">Risk disclaimer</Link>
            </nav>
          </footer>
        </div>
      </main>
    </div>
  );
}
