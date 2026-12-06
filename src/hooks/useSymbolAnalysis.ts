import { useMemo } from 'react';
import { buildReport, type AnalysisReport } from '../lib/analysis/engine';
import { analyzeCandles } from '../lib/indicators/analyze';
import { requireInstrument } from '../lib/market/instruments';
import type { CandleState, Timeframe } from '../types/candle';
import type { TechnicalAnalysis } from '../types/indicators';
import { useCandles } from './useCandles';

export const ANALYSIS_TIMEFRAMES: Timeframe[] = ['15m', '1h', '4h', '1d', '1w'];

export interface SymbolAnalysis {
  symbol: string;
  states: Record<Timeframe, CandleState>;
  analyses: Record<Timeframe, TechnicalAnalysis | null>;
  /** Primary timeframe used for the report (4H). */
  primary: TechnicalAnalysis | null;
  report: AnalysisReport | null;
  isLive: boolean;
  status: CandleState['status'];
  error: string | null;
}

export function useSymbolAnalysis(symbol: string): SymbolAnalysis {
  const m15 = useCandles(symbol, '15m');
  const h1 = useCandles(symbol, '1h');
  const h4 = useCandles(symbol, '4h');
  const d1 = useCandles(symbol, '1d');
  const w1 = useCandles(symbol, '1w');

  const states = useMemo<Record<Timeframe, CandleState>>(
    () => ({
      '15m': { series: m15.series, status: m15.status, error: m15.error, isLive: m15.isLive },
      '1h': { series: h1.series, status: h1.status, error: h1.error, isLive: h1.isLive },
      '4h': { series: h4.series, status: h4.status, error: h4.error, isLive: h4.isLive },
      '1d': { series: d1.series, status: d1.status, error: d1.error, isLive: d1.isLive },
      '1w': { series: w1.series, status: w1.status, error: w1.error, isLive: w1.isLive },
    }),
    [m15.series, m15.status, m15.error, m15.isLive, h1.series, h1.status, h1.error, h1.isLive, h4.series, h4.status, h4.error, h4.isLive, d1.series, d1.status, d1.error, d1.isLive, w1.series, w1.status, w1.error, w1.isLive],
  );

  const analyses = useMemo<Record<Timeframe, TechnicalAnalysis | null>>(
    () => ({
      '15m': analyzeCandles(states['15m'].series.candles, '15m'),
      '1h': analyzeCandles(states['1h'].series.candles, '1h'),
      '4h': analyzeCandles(states['4h'].series.candles, '4h'),
      '1d': analyzeCandles(states['1d'].series.candles, '1d'),
      '1w': analyzeCandles(states['1w'].series.candles, '1w'),
    }),
    [states],
  );

  const report = useMemo<AnalysisReport | null>(() => {
    const primary = analyses['4h'];
    if (!primary) return null;

    return buildReport({
      instrument: requireInstrument(symbol),
      candles: states['4h'].series.candles,
      analysis: primary,
      daily: analyses['1d'],
      higherTimeframe: analyses['1w'],
      timeframe: '4h',
      mode: states['4h'].isLive ? 'live' : 'sample',
      generatedAt: new Date().toISOString(),
    });
  }, [analyses, states, symbol]);

  const status = states['4h'].status;
  const isLive = states['4h'].isLive;

  return {
    symbol,
    states,
    analyses,
    primary: analyses['4h'],
    report,
    isLive,
    status,
    error: states['4h'].error,
  };
}
