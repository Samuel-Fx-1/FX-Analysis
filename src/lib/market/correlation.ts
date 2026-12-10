import type { Candle, CandleSeries } from '../../types/candle.js';

export interface CorrelationMatrix {
  symbols: string[];
  matrix: number[][];
  samples: number;
  asOf: string | null;
  live: boolean;
}

function closesByTime(series: CandleSeries): Map<number, number> {
  return new Map(series.candles.map((candle: Candle) => [candle.time, candle.close]));
}

function pearson(a: number[], b: number[]): number {
  if (a.length < 3 || a.length !== b.length) return 0;
  const meanA = a.reduce((sum, value) => sum + value, 0) / a.length;
  const meanB = b.reduce((sum, value) => sum + value, 0) / b.length;
  let covariance = 0;
  let varianceA = 0;
  let varianceB = 0;
  for (let index = 0; index < a.length; index += 1) {
    const da = a[index] - meanA;
    const db = b[index] - meanB;
    covariance += da * db;
    varianceA += da * da;
    varianceB += db * db;
  }
  const denominator = Math.sqrt(varianceA * varianceB);
  return denominator === 0 ? 0 : covariance / denominator;
}

function logReturns(values: number[]): number[] {
  const returns: number[] = [];
  for (let index = 1; index < values.length; index += 1) {
    if (values[index] > 0 && values[index - 1] > 0) {
      returns.push(Math.log(values[index] / values[index - 1]));
    }
  }
  return returns;
}

/**
 * Pearson correlation of log returns on the timestamps all series share.
 * Correlation describes the past window; it is not a forecast or a hedge ratio.
 */
export function correlationMatrix(series: CandleSeries[]): CorrelationMatrix {
  const symbols = series.map((item) => item.meta.symbol);
  if (series.length === 0) {
    return { symbols, matrix: [], samples: 0, asOf: null, live: false };
  }

  const maps = series.map(closesByTime);
  const commonTimes = [...maps[0].keys()]
    .filter((time) => maps.every((map) => map.has(time)))
    .sort((a, b) => a - b)
    .slice(-160);

  const returns = maps.map((map) => logReturns(commonTimes.map((time) => map.get(time) as number)));
  const matrix = symbols.map((_, row) => symbols.map((__, column) => (row === column ? 1 : pearson(returns[row], returns[column]))));
  const latest = series.reduce((best, item) => (item.meta.asOf > best ? item.meta.asOf : best), series[0].meta.asOf);

  return {
    symbols,
    matrix,
    samples: Math.max(0, commonTimes.length - 1),
    asOf: latest,
    live: series.every((item) => item.meta.mode === 'live'),
  };
}
