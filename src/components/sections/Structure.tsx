import { Layers } from 'lucide-react';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import type { Instrument } from '../../types/market';
import { formatAsOf, formatPrice } from '../../lib/market/format';
import { DeferredPriceChart } from '../charts/DeferredPriceChart';
import { Badge, BulletPoint, Divider, InfoGrid, SectionCard, SubSection } from '../ui';
import { SectionSkeleton } from '../Skeleton';

interface StructureProps {
  data: SymbolAnalysis;
  instrument: Instrument;
}

export function Structure({ data, instrument }: StructureProps) {
  const daily = data.analyses['1d'];
  const weekly = data.analyses['1w'];
  const primary = data.primary;
  const candles = data.states['1d'].series.candles;

  const levels = primary?.fibonacci
    ? [
        { price: primary.fibonacci.swingHigh.price, label: 'Swing high', color: '#ef4444' },
        { price: primary.fibonacci.swingLow.price, label: 'Swing low', color: '#10b981' },
        { price: primary.fibonacci.levels.find((level) => level.ratio === 0.618)?.price ?? primary.close, label: 'Fib 0.618', color: '#f59e0b' },
      ]
    : [];

  return (
    <SectionCard
      id="structure"
      number="02"
      title="Market Structure"
      subtitle={`Swing structure and trend filters for ${instrument.label}`}
      icon={<Layers size={18} />}
      accent="info"
    >
      {!primary ? (
        <SectionSkeleton label="market structure" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={primary.trend === 'bullish' ? 'bull' : primary.trend === 'bearish' ? 'bear' : 'neutral'}>
              4H {primary.trend}
            </Badge>
            {daily && (
              <Badge variant={daily.trend === 'bullish' ? 'bull' : daily.trend === 'bearish' ? 'bear' : 'neutral'}>
                Daily {daily.trend}
              </Badge>
            )}
            {weekly && (
              <Badge variant={weekly.trend === 'bullish' ? 'bull' : weekly.trend === 'bearish' ? 'bear' : 'neutral'}>
                Weekly {weekly.trend}
              </Badge>
            )}
            <span className="text-[10px] text-text-muted font-mono">
              Daily candles {formatAsOf(data.states['1d'].series.meta.asOf)}
            </span>
          </div>

          <InfoGrid
            items={[
              { label: 'Last swing high', value: primary.swings.highs[0] ? formatPrice(primary.swings.highs[0].price, instrument.precision) : '—', variant: 'bear' },
              { label: 'Last swing low', value: primary.swings.lows[0] ? formatPrice(primary.swings.lows[0].price, instrument.precision) : '—', variant: 'bull' },
              { label: 'Fib swing', value: primary.fibonacci ? `${formatPrice(primary.fibonacci.swingLow.price, instrument.precision)} → ${formatPrice(primary.fibonacci.swingHigh.price, instrument.precision)}` : '—', variant: 'gold' },
              { label: 'Daily EMA 50', value: daily?.ema.e50 ? formatPrice(daily.ema.e50, instrument.precision) : '—', variant: 'neutral' },
            ]}
          />

          <div className="bg-bg-elevated/30 rounded-lg p-3 border border-border-subtle">
            <DeferredPriceChart
              candles={candles}
              symbol={instrument.symbol}
              levels={levels}
              height={260}
              precision={instrument.precision}
              loading={data.states['1d'].status === 'loading'}
            />
            <div className="text-[10px] text-text-muted text-center mt-1.5">
              Daily candles · Fib 0.618 (gold), swing high (red) and swing low (green) as price lines
            </div>
          </div>

          <Divider />

          <SubSection title="Swing readings">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[...primary.swings.highs.map((swing) => ({ ...swing, kind: 'high' as const })), ...primary.swings.lows.map((swing) => ({ ...swing, kind: 'low' as const }))]
                .sort((a, b) => b.time - a.time)
                .slice(0, 6)
                .map((swing) => (
                  <div key={`${swing.kind}-${swing.time}`} className="bg-bg-elevated/40 rounded-lg p-2.5 border border-border-subtle">
                    <div className={`text-[10px] font-semibold ${swing.kind === 'high' ? 'text-bear' : 'text-bull'}`}>
                      Swing {swing.kind}
                    </div>
                    <div className="price-font text-xs text-text-primary">{formatPrice(swing.price, instrument.precision)}</div>
                    <div className="text-[9px] text-text-muted font-mono">
                      {new Date(swing.time * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC
                    </div>
                  </div>
                ))}
            </div>
            {primary.swings.highs.length === 0 && primary.swings.lows.length === 0 && (
              <BulletPoint>No confirmed swings in the current window.</BulletPoint>
            )}
          </SubSection>
        </>
      )}
    </SectionCard>
  );
}
