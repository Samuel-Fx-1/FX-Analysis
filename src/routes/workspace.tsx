import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_QUOTE_SYMBOLS, findInstrument } from '../lib/market/instruments';
import { loadLastPair, saveLastPair } from '../lib/market/pairs';
import { setQuoteSymbols } from '../lib/market/store';

const WATCHLIST_KEY = 'profx.watchlist.v1';
const MAX_WATCHLIST = 11;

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

interface WorkspaceValue {
  lastPair: string;
  rememberPair: (symbol: string) => void;
  watchlist: string[];
  addToWatchlist: (symbol: string) => void;
  removeFromWatchlist: (symbol: string) => void;
  tickerSymbols: string[];
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [lastPair, setLastPair] = useState<string>(() => loadLastPair());
  const [watchlist, setWatchlist] = useState<string[]>(loadWatchlist);

  const rememberPair = useCallback((symbol: string) => {
    if (!findInstrument(symbol)) return;
    setLastPair(symbol);
    saveLastPair(symbol);
  }, []);

  const addToWatchlist = useCallback((symbol: string) => {
    if (!findInstrument(symbol)) return;
    setWatchlist((current) => (current.includes(symbol) ? current : [...current, symbol].slice(-MAX_WATCHLIST)));
  }, []);

  const removeFromWatchlist = useCallback((symbol: string) => {
    setWatchlist((current) => current.filter((item) => item !== symbol));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    } catch {
      // Storage disabled: the watchlist still works for this tab.
    }
  }, [watchlist]);

  useEffect(() => {
    setQuoteSymbols([lastPair, ...watchlist.filter((item) => item !== lastPair)]);
  }, [lastPair, watchlist]);

  const tickerSymbols = useMemo(
    () => [lastPair, ...watchlist.filter((item) => item !== lastPair)],
    [lastPair, watchlist],
  );

  const value = useMemo<WorkspaceValue>(
    () => ({ lastPair, rememberPair, watchlist, addToWatchlist, removeFromWatchlist, tickerSymbols }),
    [lastPair, rememberPair, watchlist, addToWatchlist, removeFromWatchlist, tickerSymbols],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceValue {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return value;
}
