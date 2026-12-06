import type { Candle } from '../../types/candle';
import { swingPoints } from './levels';

export type BreakDirection = 'bullish' | 'bearish';
export type BreakKind = 'BOS' | 'CHOCH';

export interface StructureBreak {
  index: number;
  time: number;
  price: number;
  direction: BreakDirection;
  kind: BreakKind;
}

export interface FairValueGap {
  index: number;
  time: number;
  direction: BreakDirection;
  top: number;
  bottom: number;
  status: 'open' | 'touched' | 'filled';
}

export interface OrderBlock {
  index: number;
  time: number;
  direction: BreakDirection;
  top: number;
  bottom: number;
  mitigated: boolean;
}

export interface SmcAnalysis {
  trend: BreakDirection | 'neutral';
  breaks: StructureBreak[];
  gaps: FairValueGap[];
  orderBlocks: OrderBlock[];
}

function breakEvents(candles: Candle[]): Omit<StructureBreak, 'kind'>[] {
  const { highs, lows } = swingPoints(candles, 2);
  const levels = [
    ...highs.map((swing) => ({ index: swing.index, price: swing.price, side: 'high' as const })),
    ...lows.map((swing) => ({ index: swing.index, price: swing.price, side: 'low' as const })),
  ].sort((a, b) => a.index - b.index);

  const events: Omit<StructureBreak, 'kind'>[] = [];
  for (const level of levels.slice(-18)) {
    const from = level.index + 2;
    const to = Math.min(candles.length, from + 45);
    for (let index = from; index < to; index += 1) {
      const close = candles[index].close;
      const broken = level.side === 'high' ? close > level.price : close < level.price;
      if (broken) {
        events.push({
          index,
          time: candles[index].time,
          price: level.price,
          direction: level.side === 'high' ? 'bullish' : 'bearish',
        });
        break;
      }
    }
  }

  // Several swings can break on the same candle; keep one clear event per bar.
  const deduped = new Map<number, Omit<StructureBreak, 'kind'>>();
  for (const event of events) {
    const existing = deduped.get(event.index);
    if (!existing || Math.abs(event.price - candles[event.index].close) < Math.abs(existing.price - candles[event.index].close)) {
      deduped.set(event.index, event);
    }
  }
  return [...deduped.values()].sort((a, b) => a.index - b.index);
}

function detectBreaks(candles: Candle[]): { trend: BreakDirection | 'neutral'; breaks: StructureBreak[] } {
  const events = breakEvents(candles);
  let trend: BreakDirection | 'neutral' = 'neutral';
  const breaks = events.map((event) => {
    const kind: BreakKind =
      (event.direction === 'bullish' && trend === 'bearish') || (event.direction === 'bearish' && trend === 'bullish')
        ? 'CHOCH'
        : 'BOS';
    trend = event.direction;
    return { ...event, kind };
  });

  return { trend, breaks: breaks.slice(-4).reverse() };
}

function detectGaps(candles: Candle[]): FairValueGap[] {
  const gaps: FairValueGap[] = [];
  for (let index = Math.max(2, candles.length - 90); index < candles.length; index += 1) {
    const first = candles[index - 2];
    const third = candles[index];
    const bullish = third.low > first.high;
    const bearish = third.high < first.low;
    if (!bullish && !bearish) continue;

    const gap: FairValueGap = bullish
      ? { index, time: third.time, direction: 'bullish', top: third.low, bottom: first.high, status: 'open' }
      : { index, time: third.time, direction: 'bearish', top: first.low, bottom: third.high, status: 'open' };

    for (let later = index + 1; later < candles.length; later += 1) {
      const candle = candles[later];
      if (gap.direction === 'bullish') {
        if (candle.low <= gap.bottom) gap.status = 'filled';
        else if (candle.low <= gap.top && gap.status === 'open') gap.status = 'touched';
      } else if (candle.high >= gap.top) gap.status = 'filled';
      else if (candle.high >= gap.bottom && gap.status === 'open') gap.status = 'touched';
      if (gap.status === 'filled') break;
    }
    gaps.push(gap);
  }
  return gaps.slice(-4).reverse();
}

function detectOrderBlocks(candles: Candle[], gaps: FairValueGap[]): OrderBlock[] {
  const blocks: OrderBlock[] = [];
  for (const gap of gaps) {
    const from = Math.max(0, gap.index - 4);
    for (let index = gap.index - 1; index >= from; index -= 1) {
      const candle = candles[index];
      const opposite = gap.direction === 'bullish' ? candle.close < candle.open : candle.close > candle.open;
      if (!opposite) continue;

      let mitigated = false;
      for (let later = gap.index + 1; later < candles.length; later += 1) {
        const current = candles[later];
        if (gap.direction === 'bullish' && current.low < candle.low) mitigated = true;
        if (gap.direction === 'bearish' && current.high > candle.high) mitigated = true;
        if (mitigated) break;
      }

      blocks.push({
        index,
        time: candle.time,
        direction: gap.direction,
        top: candle.high,
        bottom: candle.low,
        mitigated,
      });
      break;
    }
  }
  return blocks.slice(0, 3);
}

/**
 * A small, deterministic read of local swing breaks, three-candle gaps and the
 * last opposite candle before a gap. This is not an ICT signal service: every
 * event is derived only from the candles passed in.
 */
export function analyzeSmc(candles: Candle[]): SmcAnalysis {
  if (candles.length < 10) return { trend: 'neutral', breaks: [], gaps: [], orderBlocks: [] };
  const structure = detectBreaks(candles);
  const gaps = detectGaps(candles);
  return { ...structure, gaps, orderBlocks: detectOrderBlocks(candles, gaps) };
}
