import type { Candle, Timeframe } from '../../types/candle';
import type { Instrument } from '../../types/market';
import { analyzeCandles } from '../indicators/analyze';
import { buildReport } from '../analysis/engine';

export interface BacktestOptions {
  /** Bars of history fed to the rule engine for each signal. Default 200. */
  lookback?: number;
  /** Bars to look ahead for an outcome. Default 20. */
  horizon?: number;
  /** Only take trades whose |score| is at least this. Default 0 (all). */
  minScore?: number;
  /** Allow overlapping trades. Default false. */
  allowOverlap?: boolean;
  /** Pass daily/higher-TF analysis. Default false (null). */
  useHigherTimeframes?: boolean;
}

export interface BacktestTrade {
  index: number;
  time: number;
  direction: 'long' | 'short';
  score: number;
  bias: string;
  entry: number;
  stop: number;
  target: number;
  risk: number;
  outcome: 'win' | 'loss' | 'timeout';
  r: number;
  barsHeld: number;
  exitPrice: number;
}

export interface BacktestResult {
  instrument: string;
  timeframe: Timeframe;
  trades: BacktestTrade[];
  wins: number;
  losses: number;
  timeouts: number;
  completed: number;
  hitRate: number;
  avgR: number;
  totalR: number;
  maxDrawdown: number;
  profitFactor: number | null;
}

const DEFAULT_LOOKBACK = 200;
const DEFAULT_HORIZON = 20;

function simulateOutcome(
  candles: Candle[],
  fromIndex: number,
  plan: { direction: 'long' | 'short'; entryMid: number; stop: number; target1: number; riskReward1: number },
  horizon: number,
): { outcome: 'win' | 'loss' | 'timeout'; r: number; barsHeld: number; exitPrice: number } {
  const entry = plan.entryMid;
  const stop = plan.stop;
  const target = plan.target1;
  const risk = Math.abs(entry - stop);
  const isLong = plan.direction === 'long';
  const limit = Math.min(candles.length, fromIndex + horizon);

  for (let j = fromIndex; j < limit; j++) {
    const c = candles[j];
    if (isLong) {
      if (c.low <= stop) {
        return { outcome: 'loss', r: -1, barsHeld: j - fromIndex + 1, exitPrice: stop };
      }
      if (c.high >= target) {
        return { outcome: 'win', r: plan.riskReward1, barsHeld: j - fromIndex + 1, exitPrice: target };
      }
    } else {
      if (c.high >= stop) {
        return { outcome: 'loss', r: -1, barsHeld: j - fromIndex + 1, exitPrice: stop };
      }
      if (c.low <= target) {
        return { outcome: 'win', r: plan.riskReward1, barsHeld: j - fromIndex + 1, exitPrice: target };
      }
    }
  }

  const last = candles[limit - 1];
  const exitPrice = last ? last.close : entry;
  const r = risk > 0 ? (isLong ? (exitPrice - entry) / risk : (entry - exitPrice) / risk) : 0;
  return { outcome: 'timeout', r, barsHeld: Math.max(1, limit - fromIndex), exitPrice };
}

export function runBacktest(
  candles: Candle[],
  instrument: Instrument,
  timeframe: Timeframe,
  options: BacktestOptions = {},
): BacktestResult {
  const lookback = Math.max(20, options.lookback ?? DEFAULT_LOOKBACK);
  const horizon = Math.max(1, options.horizon ?? DEFAULT_HORIZON);
  const minScore = options.minScore ?? 0;
  const allowOverlap = options.allowOverlap ?? false;

  const trades: BacktestTrade[] = [];
  let inTradeUntil = -1;

  for (let i = lookback - 1; i < candles.length - 1; i++) {
    if (!allowOverlap && i < inTradeUntil) continue;

    const window = candles.slice(Math.max(0, i - lookback + 1), i + 1);
    if (window.length < 20) continue;

    const analysis = analyzeCandles(window, timeframe);
    if (!analysis) continue;

    const report = buildReport({
      instrument,
      candles: window,
      analysis,
      daily: null,
      higherTimeframe: null,
      timeframe,
      mode: 'sample',
    });

    const plan = report.plan;
    if (!plan) continue;
    if (Math.abs(report.score) < minScore) continue;

    const entry = plan.entryMid;
    const stop = plan.stop;
    const risk = Math.abs(entry - stop);
    if (!(risk > 0)) continue;

    const sim = simulateOutcome(candles, i + 1, plan, horizon);
    const trade: BacktestTrade = {
      index: i,
      time: candles[i].time,
      direction: plan.direction,
      score: report.score,
      bias: report.bias,
      entry,
      stop,
      target: plan.target1,
      risk,
      outcome: sim.outcome,
      r: sim.r,
      barsHeld: sim.barsHeld,
      exitPrice: sim.exitPrice,
    };
    trades.push(trade);

    inTradeUntil = i + sim.barsHeld;
  }

  const wins = trades.filter((t) => t.outcome === 'win').length;
  const losses = trades.filter((t) => t.outcome === 'loss').length;
  const timeouts = trades.filter((t) => t.outcome === 'timeout').length;
  const completed = wins + losses;
  const hitRate = completed > 0 ? wins / completed : 0;
  const totalR = trades.reduce((s, t) => s + t.r, 0);
  const avgR = trades.length > 0 ? totalR / trades.length : 0;

  // Max drawdown on cumulative R curve.
  let peak = 0;
  let equity = 0;
  let maxDrawdown = 0;
  for (const t of trades) {
    equity += t.r;
    if (equity > peak) peak = equity;
    const dd = peak - equity;
    if (dd > maxDrawdown) maxDrawdown = dd;
  }

  const grossWin = trades.filter((t) => t.r > 0).reduce((s, t) => s + t.r, 0);
  const grossLoss = Math.abs(trades.filter((t) => t.r < 0).reduce((s, t) => s + t.r, 0));
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0;

  return {
    instrument: instrument.symbol,
    timeframe,
    trades,
    wins,
    losses,
    timeouts,
    completed,
    hitRate,
    avgR,
    totalR,
    maxDrawdown,
    profitFactor,
  };
}

export function formatReport(result: BacktestResult): string {
  const lines: string[] = [];
  lines.push(`Backtest: ${result.instrument} ${result.timeframe}`);
  lines.push(`Trades: ${result.trades.length}  (wins ${result.wins}, losses ${result.losses}, timeouts ${result.timeouts})`);
  lines.push(`Hit rate: ${(result.hitRate * 100).toFixed(1)}%`);
  lines.push(`Avg R: ${result.avgR.toFixed(3)}`);
  lines.push(`Total R: ${result.totalR.toFixed(2)}`);
  lines.push(`Max drawdown: ${result.maxDrawdown.toFixed(2)} R`);
  const pf = result.profitFactor;
  lines.push(`Profit factor: ${pf === null ? 'n/a' : Number.isFinite(pf) ? pf.toFixed(2) : 'inf'}`);
  return lines.join('\n');
}
