import { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import type { Instrument } from '../../types/market';
import type { Timeframe } from '../../types/candle';
import { formatAsOf, formatPrice } from '../../lib/market/format';
import { DEFAULT_TIMEFRAME, timeframeLabel } from '../../lib/market/timeframes';
import { technicalAnalysisConfig, tradingViewSymbol } from '../../lib/market/tradingview';
import { MACDChart, RSIGauge } from '../charts/Indicators';
import { DeferredPriceChart } from '../charts/DeferredPriceChart';
import { TimeframeSwitcher } from '../charts/TimeframeSwitcher';
import { TradingViewWidget } from '../tradingview/TradingViewWidget';
import { Badge, BulletPoint, Divider, InfoGrid, SectionCard, SubSection } from '../ui';
import { SectionSkeleton } from '../Skeleton';

interface TechnicalAnalysisProps {
  data: SymbolAnalysis;
  instrument: Instrument;
}

export function TechnicalAnalysis({ data, instrument }: TechnicalAnalysisProps) {
  const [timeframe, setTimeframe] = useState<Timeframe>(DEFAULT_TIMEFRAME);
  const state = data.states[timeframe];
  const analysis = data.analyses[timeframe];
  const label = timeframeLabel(timeframe);

  const bollinger = useMemo(
    () =>
      analysis
        ? { upper: analysis.bollinger.series.upper, lower: analysis.bollinger.series.lower }
        : undefined,
    [analysis],
  );

  const price = (value: number | null) => (value === null ? '—' : formatPrice(value, instrument.precision));

  const tvConfig = useMemo(() => technicalAnalysisConfig(tradingViewSymbol(instrument)), [instrument]);

  return (
    <SectionCard
      id="technical"
      number="04"
      title="Technical Analysis"
      subtitle={`${instrument.label} indicators computed from ${state.series.candles.length} ${label} candles`}
      icon={<Activity size={18} />}
      accent="cyan"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TimeframeSwitcher value={timeframe} onChange={setTimeframe} />
        <div className="flex items-center gap-2 text-[10px] text-text-muted">
          <Badge variant={state.isLive ? 'bull' : 'gold'}>{state.isLive ? 'LIVE' : 'SAMPLE ANALYSIS'}</Badge>
          <span>{formatAsOf(state.series.meta.asOf)}</span>
        </div>
      </div>

      <div className="rounded-xl border border-border-subtle bg-bg-card/40 p-2">
        <div className="px-1 pb-2">
          <h4 className="text-xs font-bold text-text-primary">TradingView Technical Rating</h4>
          <p className="text-[10px] text-text-muted">
            Buy/sell rating for {instrument.label} from TradingView&apos;s own oscillators and moving averages.
          </p>
        </div>
        <TradingViewWidget
          widgetType="technical-analysis"
          config={tvConfig}
          label={`${instrument.label} technical rating`}
          height={360}
          className="rounded-lg"
        />
      </div>

      <Divider />

      <p className="text-[10px] text-text-muted">
        The indicators below are {state.isLive ? 'computed from the live candle series' : 'sample analysis computed from the demo candle series'} —
        independent of the TradingView rating above.
      </p>

      {!analysis ? (
        <SectionSkeleton label="technical analysis" />
      ) : (
        <>
          <DeferredPriceChart
            candles={state.series.candles}
            symbol={instrument.symbol}
            ema21={analysis.series.ema21}
            ema50={analysis.series.ema50}
            bollinger={bollinger}
            height={320}
            precision={instrument.precision}
            loading={state.status === 'loading'}
          />
          <p className="text-[10px] text-text-muted">
            EMA 21/50 and Bollinger (20,2) drawn from the same {label} candles used by every figure below.
            {state.status === 'error' && state.error ? ` · ${state.error}` : ''}
          </p>

          <Divider />

          <SubSection title="Moving Average Cluster">
            <InfoGrid
              items={[
                { label: `EMA 9 (${label})`, value: price(analysis.ema.e9), variant: 'neutral' },
                { label: `EMA 21 (${label})`, value: price(analysis.ema.e21), variant: 'neutral' },
                { label: `EMA 50 (${label})`, value: price(analysis.ema.e50), variant: 'gold' },
                { label: `EMA 100 (${label})`, value: price(analysis.ema.e100), variant: 'neutral' },
                { label: `EMA 200 (${label})`, value: price(analysis.ema.e200), variant: 'neutral' },
                { label: `SMA 50 (${label})`, value: price(analysis.sma.s50), variant: 'neutral' },
                { label: `SMA 200 (${label})`, value: price(analysis.sma.s200), variant: 'neutral' },
                { label: `Close (${label})`, value: price(analysis.close), variant: 'gold' },
              ]}
            />
            <BulletPoint variant={analysis.trend === 'bearish' ? 'bear' : analysis.trend === 'bullish' ? 'bull' : 'default'}>
              Trend filter: <strong>{analysis.trend}</strong> (close versus EMA 50 and EMA 50 versus EMA 200).
            </BulletPoint>
          </SubSection>

          <Divider />

          <SubSection title="Momentum">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-bg-elevated/50 rounded-xl p-4 border border-border-subtle text-center">
                <h4 className="text-xs font-bold text-text-primary mb-2">RSI (14) — {label}</h4>
                <RSIGauge value={analysis.rsi14 === null ? 50 : Math.round(analysis.rsi14)} />
                <p className="text-[10px] text-text-muted mt-2">
                  {analysis.rsi14 === null ? 'Not available.' : `RSI ${analysis.rsi14.toFixed(1)}`}
                </p>
              </div>

              <div className="bg-bg-elevated/50 rounded-xl p-4 border border-border-subtle text-center">
                <h4 className="text-xs font-bold text-text-primary mb-2">Stochastic (14,3,3)</h4>
                <div className="flex justify-center gap-6 my-2">
                  <div>
                    <div className="text-2xl font-bold price-font text-bull">
                      {analysis.stochastic.k === null ? '—' : analysis.stochastic.k.toFixed(1)}
                    </div>
                    <div className="text-[10px] text-text-muted">%K</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold price-font text-gold">
                      {analysis.stochastic.d === null ? '—' : analysis.stochastic.d.toFixed(1)}
                    </div>
                    <div className="text-[10px] text-text-muted">%D</div>
                  </div>
                </div>
                <p className="text-[10px] text-text-muted">
                  {analysis.stochastic.k !== null && analysis.stochastic.d !== null
                    ? `%K ${analysis.stochastic.k > analysis.stochastic.d ? 'above' : 'below'} %D`
                    : 'Not available.'}
                </p>
              </div>

              <div className="bg-bg-elevated/50 rounded-xl p-4 border border-border-subtle">
                <h4 className="text-xs font-bold text-text-primary mb-1">MACD (12,26,9)</h4>
                <MACDChart
                  macd={analysis.macd.series.macd.map((point) => point.value)}
                  signal={analysis.macd.series.signal.map((point) => point.value)}
                  height={100}
                />
                <p className="text-[10px] text-text-muted mt-1 font-mono">
                  {analysis.macd.macd === null
                    ? 'Not available.'
                    : `${analysis.macd.macd.toFixed(5)} / signal ${analysis.macd.signal?.toFixed(5)} / hist ${analysis.macd.histogram?.toFixed(5)}`}
                </p>
              </div>
            </div>
          </SubSection>
        </>
      )}
    </SectionCard>
  );
}
