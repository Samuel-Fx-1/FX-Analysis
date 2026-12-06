import { BarChart3, Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Instrument } from '../../types/market';
import { HeaderClock } from './HeaderClock';
import { HeaderMiniChart, TickerTape } from './HeaderTradingView';
import { MarketStatusBar } from './MarketStatusBar';
import { SymbolSelector } from './SymbolSelector';

interface HeaderProps {
  instrument: Instrument;
  symbols: string[];
  onSelectSymbol: (symbol: string) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export function Header({ instrument, symbols, onSelectSymbol, sidebarOpen, onToggleSidebar }: HeaderProps) {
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
          <Link to="/" className="flex items-center gap-2 min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-gold" aria-label="ProFX Analysis home">
            <div className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-br from-gold to-amber-600 flex items-center justify-center">
              <BarChart3 size={16} className="text-black" />
            </div>
            <div className="hidden sm:block min-w-0">
              <div className="text-sm font-bold text-text-primary leading-tight truncate">ProFX Analysis</div>
              <p className="text-[10px] text-text-muted leading-tight truncate">Rule-based technical research</p>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:block w-36">
            <SymbolSelector value={instrument.symbol} onChange={onSelectSymbol} compact id="header-symbol-selector" />
          </div>
          <HeaderMiniChart instrument={instrument} />
          <HeaderClock />
        </div>
      </div>

      <div className="h-9 border-t border-border-subtle bg-bg-primary/80 overflow-hidden">
        <TickerTape symbols={symbols} />
      </div>
      <MarketStatusBar />
    </header>
  );
}
