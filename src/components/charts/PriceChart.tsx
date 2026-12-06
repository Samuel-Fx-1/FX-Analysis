import { useEffect, useRef } from 'react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  LineSeries,
  LineStyle,
  createChart,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts';
import type { Candle } from '../../types/candle';
import type { IndicatorPoint } from '../../types/indicators';

export interface ChartLevel {
  price: number;
  label: string;
  color: string;
}

export interface PriceChartProps {
  candles: Candle[];
  /** Shown in the chart label and the accessible description. */
  symbol?: string;
  height?: number;
  precision?: number;
  ema21?: IndicatorPoint[];
  ema50?: IndicatorPoint[];
  bollinger?: {
    upper: IndicatorPoint[];
    lower: IndicatorPoint[];
  };
  levels?: ChartLevel[];
  loading?: boolean;
}

const EMPTY_LEVELS: ChartLevel[] = [];

function lineData(points: IndicatorPoint[]) {
  return points.map((point) => ({ time: point.time as UTCTimestamp, value: point.value }));
}

const UP_COLOR = '#10b981';
const DOWN_COLOR = '#ef4444';

export function PriceChart({
  candles,
  symbol = 'Price',
  height = 300,
  precision = 5,
  ema21,
  ema50,
  bollinger,
  levels = EMPTY_LEVELS,
  loading = false,
}: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const ema21Ref = useRef<ISeriesApi<'Line'> | null>(null);
  const ema50Ref = useRef<ISeriesApi<'Line'> | null>(null);
  const bbUpperRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbLowerRef = useRef<ISeriesApi<'Line'> | null>(null);
  const priceLinesRef = useRef<IPriceLine[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#94a3b8',
        fontSize: 10,
        fontFamily: "'JetBrains Mono', monospace",
      },
      grid: {
        vertLines: { color: 'rgba(30, 41, 59, 0.55)' },
        horzLines: { color: 'rgba(30, 41, 59, 0.55)' },
      },
      rightPriceScale: {
        borderColor: '#1e293b',
        scaleMargins: { top: 0.12, bottom: 0.12 },
      },
      timeScale: {
        borderColor: '#1e293b',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 4,
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#334155', labelBackgroundColor: '#1e293b' },
        horzLine: { color: '#334155', labelBackgroundColor: '#1e293b' },
      },
      handleScroll: { mouseWheel: false, pressedMouseMove: true },
      handleScale: { mouseWheel: true, pinch: true },
    });
    chartRef.current = chart;

    candlesRef.current = chart.addSeries(CandlestickSeries, {
      upColor: UP_COLOR,
      downColor: DOWN_COLOR,
      borderVisible: false,
      wickUpColor: UP_COLOR,
      wickDownColor: DOWN_COLOR,
    });

    ema21Ref.current = chart.addSeries(LineSeries, {
      color: '#3b82f6',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });
    ema50Ref.current = chart.addSeries(LineSeries, {
      color: '#f59e0b',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });
    bbUpperRef.current = chart.addSeries(LineSeries, {
      color: 'rgba(139, 92, 246, 0.55)',
      lineWidth: 1,
      lineStyle: LineStyle.Dotted,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });
    bbLowerRef.current = chart.addSeries(LineSeries, {
      color: 'rgba(139, 92, 246, 0.55)',
      lineWidth: 1,
      lineStyle: LineStyle.Dotted,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    return () => {
      priceLinesRef.current = [];
      chart.remove();
      chartRef.current = null;
      candlesRef.current = null;
      ema21Ref.current = null;
      ema50Ref.current = null;
      bbUpperRef.current = null;
      bbLowerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const series = candlesRef.current;
    if (!series) return;

    series.applyOptions({
      priceFormat: { type: 'price', precision, minMove: 10 ** -precision },
    });
  }, [precision]);

  useEffect(() => {
    const series = candlesRef.current;
    if (!series) return;

    series.setData(
      candles.map((candle) => ({
        time: candle.time as UTCTimestamp,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
      })),
    );
    if (candles.length > 0) chartRef.current?.timeScale().fitContent();
  }, [candles]);

  useEffect(() => {
    ema21Ref.current?.setData(lineData(ema21 ?? []));
  }, [ema21]);

  useEffect(() => {
    ema50Ref.current?.setData(lineData(ema50 ?? []));
  }, [ema50]);

  useEffect(() => {
    bbUpperRef.current?.setData(lineData(bollinger?.upper ?? []));
    bbLowerRef.current?.setData(lineData(bollinger?.lower ?? []));
  }, [bollinger]);

  useEffect(() => {
    const series = candlesRef.current;
    if (!series) return;

    for (const line of priceLinesRef.current) series.removePriceLine(line);
    priceLinesRef.current = levels.map((level) =>
      series.createPriceLine({
        price: level.price,
        color: level.color,
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: level.label,
      }),
    );
  }, [levels]);

  return (
    <div className="relative">
      <div
        ref={containerRef}
        style={{ height }}
        className="w-full rounded-lg overflow-hidden"
        role="img"
        aria-label={`${symbol} candlestick chart with ${candles.length} candles`}
      />
      <div className="absolute top-2 left-3 flex flex-wrap items-center gap-3 text-[9px] font-mono pointer-events-none">
        <span className="text-text-muted">{symbol}</span>
        {ema21 && ema21.length > 0 && (
          <span className="text-info">— EMA 21</span>
        )}
        {ema50 && ema50.length > 0 && (
          <span className="text-gold">— EMA 50</span>
        )}
        {bollinger && bollinger.upper.length > 0 && (
          <span className="text-purple">·· BB 20,2</span>
        )}
      </div>
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-bg-primary/40 rounded-lg">
          <span className="text-[10px] text-text-secondary animate-pulse">Loading candles…</span>
        </div>
      )}
    </div>
  );
}
