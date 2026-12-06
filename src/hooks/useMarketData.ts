import { useCallback, useSyncExternalStore } from 'react';
import { getState, refresh, subscribe } from '../lib/market/store';
import type { MarketState } from '../types/market';

export interface UseMarketDataResult extends MarketState {
  refresh: () => void;
}

/**
 * Reads the shared market data store. Every component using this hook shares
 * one request cycle, one cache entry and one 60s refresh timer.
 */
export function useMarketData(): UseMarketDataResult {
  const state = useSyncExternalStore(subscribe, getState, getState);
  const refreshNow = useCallback(() => {
    void refresh();
  }, []);

  return {
    snapshot: state.snapshot,
    status: state.status,
    error: state.error,
    isLive: state.isLive,
    refresh: refreshNow,
  };
}
