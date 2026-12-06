import { useCallback, useSyncExternalStore } from 'react';
import { getCandleState, refreshCandles, subscribeCandles } from '../lib/market/candleStore';
import type { CandleState, Timeframe } from '../types/candle';

export interface UseCandlesResult extends CandleState {
  refresh: () => void;
}

/** Shares one cached candle series (and refresh timer) per symbol/timeframe. */
export function useCandles(symbol: string, timeframe: Timeframe): UseCandlesResult {
  const subscribe = useCallback(
    (listener: () => void) => subscribeCandles(symbol, timeframe, listener),
    [symbol, timeframe],
  );
  const getSnapshot = useCallback(() => getCandleState(symbol, timeframe), [symbol, timeframe]);

  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const refresh = useCallback(() => {
    void refreshCandles(symbol, timeframe);
  }, [symbol, timeframe]);

  return { ...state, refresh };
}
