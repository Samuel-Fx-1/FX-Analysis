import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, BarChart3, Clock, Globe, Menu, X } from 'lucide-react';
import { useMarketData } from '../../hooks/useMarketData';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import { formatPercent, formatPrice } from '../../lib/market/format';
import type { Instrument } from '../../types/market';
import { MarketStatusBar } from './MarketStatusBar';
import { SymbolSelector } from './SymbolSelector';
import { TickerBar } from './TickerBar';

interface HeaderProps {
  instrument: Instrument;
  report: SymbolAnalysis['report'];
  onSelectSymbol: (symbol: string) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export function Header({ instrument, report, onSelectSymbol, sidebarOpen, onToggleSidebar }: HeaderProps) {
  const [now, setNow] = useState(() => new Date());
  const { snapshot, status } = useMarketData();

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const quote = snapshot.quotes.find((item) => item.symbol === instrument.symbol);
  const priceValue = report?.close ?? quote?.price ?? null;
  const changePercent = quote?.changePercent ?? null;
  const up = (changePercent ?? 0) >= 0;
  const priceTone = priceValue === null ? 'text-text-secondary' : up ? 'text-bull' : 'text-bear';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-bg-secondary/95 backdrop-blur-xl border-b border-border-subtle">
      <div className="flex items-center justify-between gap-3 px-4 lg:px-6 h-14">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-2 text-text-muted hover:text-text-primary"
            aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-br from-gold to-amber-600 flex items-center justify-center">
              <BarChart3 size={16} className="text-black" />
            </div>
            <div className="hidden sm:block min-w-0">
              <h1 className="text-sm font-bold text-text-primary leading-tight truncate">ProFX Analysis</h1>
              <p className="text-[10px] text-text-muted leading-tight truncate">Rule-based technical research</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="hidden md:block w-36">
            <SymbolSelector value={instrument.symbol} onChange={onSelectSymbol} compact id="header-symbol-selector" />
          </div>

          <div className="flex items-center gap-2 bg-bg-card rounded-lg px-3 py-1.5 border border-border-subtle">
            <span className="text-xs font-bold text-text-primary hidden sm:inline">{instrument.label}</span>
            <span className={`text-sm font-bold price-font ${priceTone}`} aria-busy={status === 'loading' && priceValue === null}>
              {priceValue === null ? '—' : formatPrice(priceValue, instrument.precision)}
            </span>
            <span className={`text-[10px] price-font flex items-center gap-0.5 ${priceTone}`}>
              {changePercent !== null && (up ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />)}
              {changePercent === null ? '' : formatPercent(changePercent)}
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-3 text-[10px] text-text-muted">
            <span className="flex items-center gap-1">
              <Clock size={10} />
              {now.toLocaleTimeString()}
            </span>
            <span className="flex items-center gap-1">
              <Globe size={10} />
              {now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </div>
      </div>

      <TickerBar />
      <MarketStatusBar />
    </header>
  );
}
