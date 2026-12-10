import { useMemo } from 'react';
import { buildReport, type AnalysisReport } from '../lib/analysis/engine';
import { analyzeCandles } from '../lib/indicators/analyze';
import { requireInstrument } from '../lib/market/instruments';
import { useCandles } from './useCandles';
import type { CandleState } from '../types/candle';

export interface ScoreSnapshot {
  report: AnalysisReport | null;
  status: CandleState['status'];
  isLive: boolean;
  asOf: string;
}

/**
 * A compact 4H-only score for cards and tables. The full analysis page adds the
 * daily and weekly filters; this hook deliberately fetches one series per pair.
 */
export function useScoreSnapshot(symbol: string): ScoreSnapshot {
  const state = useCandles(symbol, '4h');
  const report = useMemo(() => {
    const analysis = analyzeCandles(state.series.candles, '4h');
    if (!analysis) return null;
    return buildReport({
      instrument: requireInstrument(symbol),
      candles: state.series.candles,
      analysis,
      daily: null,
      higherTimeframe: null,
      timeframe: '4h',
      mode: state.isLive ? 'live' : 'sample',
      generatedAt: new Date().toISOString(),
    });
  }, [state.series.candles, state.isLive, symbol]);

  return { report, status: state.status, isLive: state.isLive, asOf: state.series.meta.asOf };
}
