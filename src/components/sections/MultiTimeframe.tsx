import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { ANALYSIS_TIMEFRAMES, type SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import type { Instrument } from '../../types/market';
import type { Timeframe } from '../../types/candle';
import { formatPrice } from '../../lib/market/format';
import { timeframeLabel } from '../../lib/market/timeframes';
import { advancedChartConfig, tradingViewInterval, tradingViewSymbol } from '../../lib/market/tradingview';
import { TimeframeSwitcher } from '../charts/TimeframeSwitcher';
import { TradingViewWidget } from '../tradingview/TradingViewWidget';
import { Badge, BulletPoint, SectionCard, SubSection } from '../ui';
import { SectionSkeleton } from '../Skeleton';

function biasVariant(trend: string): 'bull' | 'bear' | 'neutral' {
  return trend === 'bullish' ? 'bull' : trend === 'bearish' ? 'bear' : 'neutral';
}

export function MultiTimeframe({ data, instrument }: { data: SymbolAnalysis; instrument: Instrument }) {
  const rows = ANALYSIS_TIMEFRAMES.map((timeframe) => ({ timeframe, analysis: data.analyses[timeframe] })).filter(
    (row) => row.analysis !== null,
  );

  const bullish = rows.filter((row) => row.analysis?.trend === 'bullish').length;
  const alignment = rows.length === 0 ? 0 : (bullish / rows.length) * 100;

  const [chartTimeframe, setChartTimeframe] = useState<Timeframe>('4h');
  const chartConfig = useMemo(
    () => advancedChartConfig(tradingViewSymbol(instrument), tradingViewInterval(chartTimeframe)),
    [instrument, chartTimeframe],
  );

  return (
    <SectionCard
      id="mtf"
      number="03"
      title="Multi-Timeframe Alignment"
      subtitle="Weekly → Daily → 4H → 1H → 15M, all computed from candles"
      icon={<BarChart3 size={18} />}
      accent="purple"
    >
      {rows.length === 0 ? (
        <SectionSkeleton label="multi-timeframe analysis" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-[10px] text-text-muted">
            <Badge variant={data.isLive ? 'bull' : 'gold'}>{data.isLive ? 'LIVE CANDLES' : 'SAMPLE ANALYSIS'}</Badge>
            <span>
              {data.isLive
                ? 'Indicators below are computed from the live candle series.'
                : 'Indicators below are sample analysis computed from the demo candle series.'}
            </span>
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-card/40 p-2">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2">
              <div>
                <h4 className="text-xs font-bold text-text-primary">TradingView Advanced Chart</h4>
                <p className="text-[10px] text-text-muted">
                  {instrument.label} · {timeframeLabel(chartTimeframe)} · official TradingView widget, updates in place
                </p>
              </div>
              <TimeframeSwitcher value={chartTimeframe} onChange={setChartTimeframe} />
            </div>
            <TradingViewWidget
              widgetType="advanced-chart"
              config={chartConfig}
              label={`${instrument.label} advanced chart`}
              height={380}
              className="rounded-lg"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border-subtle">
                  {['Timeframe', 'Trend', 'Close', 'RSI', 'MACD hist.', 'Stoch %K', 'EMA 50 vs 200'].map((header) => (
                    <th key={header} className="text-left py-2 px-2 text-text-muted font-semibold whitespace-nowrap">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ timeframe, analysis }) => {
                  if (!analysis) return null;
                  return (
                    <tr key={timeframe} className="border-b border-border-subtle/50">
                      <td className="py-2 px-2 font-semibold text-text-primary">{timeframeLabel(timeframe)}</td>
                      <td className="py-2 px-2">
                        <Badge variant={biasVariant(analysis.trend)}>{analysis.trend}</Badge>
                      </td>
                      <td className="py-2 px-2 price-font text-text-secondary">{formatPrice(analysis.close, instrument.precision)}</td>
                      <td className="py-2 px-2 price-font text-text-secondary">{analysis.rsi14 === null ? '—' : analysis.rsi14.toFixed(1)}</td>
                      <td className={`py-2 px-2 price-font ${(analysis.macd.histogram ?? 0) >= 0 ? 'text-bull' : 'text-bear'}`}>
                        {analysis.macd.histogram === null ? '—' : analysis.macd.histogram.toFixed(5)}
                      </td>
                      <td className="py-2 px-2 price-font text-text-secondary">{analysis.stochastic.k === null ? '—' : analysis.stochastic.k.toFixed(1)}</td>
                      <td className="py-2 px-2 price-font text-text-secondary">
                        {analysis.ema.e50 === null || analysis.ema.e200 === null
                          ? '—'
                          : analysis.ema.e50 > analysis.ema.e200
                            ? 'Bullish'
                            : 'Bearish'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <SubSection title="Alignment">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-2 bg-bg-elevated rounded-full overflow-hidden">
                <div className="h-full bg-gold rounded-full" style={{ width: `${alignment}%` }} />
              </div>
              <span className="text-xs font-bold text-gold price-font">{alignment.toFixed(0)}% bullish</span>
            </div>
            <BulletPoint variant={alignment >= 60 ? 'bull' : alignment <= 40 ? 'bear' : 'default'}>
              {rows.length} timeframes analysed: {rows.filter((row) => row.analysis?.trend === 'bullish').length} bullish,{' '}
              {rows.filter((row) => row.analysis?.trend === 'bearish').length} bearish,{' '}
              {rows.filter((row) => row.analysis?.trend === 'neutral').length} neutral.
            </BulletPoint>
            <BulletPoint>
              Alignment is descriptive; the trade score in section 01 weights the 4H and daily filters most.
            </BulletPoint>
          </SubSection>
        </>
      )}
    </SectionCard>
  );
}
