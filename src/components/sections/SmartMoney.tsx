import { useMemo } from 'react';
import { Crosshair } from 'lucide-react';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import { analyzeSmc } from '../../lib/indicators/smc';
import { formatAsOf, formatPrice } from '../../lib/market/format';
import type { Instrument } from '../../types/market';
import { Badge, BulletPoint, Divider, SectionCard, SubSection } from '../ui';
import { SectionSkeleton } from '../Skeleton';

function directionVariant(direction: 'bullish' | 'bearish'): 'bull' | 'bear' {
  return direction === 'bullish' ? 'bull' : 'bear';
}

export function SmartMoney({ data, instrument }: { data: SymbolAnalysis; instrument: Instrument }) {
  const analysis = data.primary;
  const candles = data.states['4h'].series.candles;
  const smc = useMemo(() => analyzeSmc(candles), [candles]);

  return (
    <SectionCard
      id="ict-smc"
      number="05"
      title="Liquidity, BOS & Order Blocks"
      subtitle="Swing breaks, fair value gaps and the last opposite candle before displacement on 4H"
      icon={<Crosshair size={18} />}
      accent="gold"
    >
      {!analysis ? (
        <SectionSkeleton label="ICT and SMC readings" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={smc.trend === 'bullish' ? 'bull' : smc.trend === 'bearish' ? 'bear' : 'neutral'}>
              Structure {smc.trend}
            </Badge>
            <span className="text-[10px] text-text-muted font-mono">
              4H · {candles.length} candles · {formatAsOf(data.states['4h'].series.meta.asOf)}
            </span>
          </div>

          <SubSection title="Swing breaks (BOS / CHOCH)">
            {smc.breaks.length > 0 ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {smc.breaks.map((event) => (
                  <div key={`${event.index}-${event.kind}`} className="rounded-lg border border-border-subtle bg-bg-elevated/40 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={directionVariant(event.direction)}>{event.kind} {event.direction}</Badge>
                      <span className="price-font text-xs text-text-primary">{formatPrice(event.price, instrument.precision)}</span>
                    </div>
                    <p className="mt-1.5 text-[10px] text-text-secondary">
                      Close beyond a confirmed swing {event.direction === 'bullish' ? 'high' : 'low'}.{' '}
                      {event.kind === 'CHOCH'
                        ? 'This is the first break against the prior leg, so it is labelled a change of character.'
                        : 'The prior leg was already in this direction, so it is labelled a break of structure.'}
                    </p>
                    <p className="mt-1 text-[9px] font-mono text-text-muted">{new Date(event.time * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC</p>
                  </div>
                ))}
              </div>
            ) : (
              <BulletPoint>No confirmed close beyond a swing in the current 4H window.</BulletPoint>
            )}
          </SubSection>

          <Divider />

          <SubSection title="Fair value gaps (three-candle imbalance)">
            {smc.gaps.length > 0 ? (
              <div className="space-y-2">
                {smc.gaps.map((gap) => (
                  <div key={`${gap.index}-${gap.direction}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-elevated/30 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={directionVariant(gap.direction)}>{gap.direction}</Badge>
                      <span className="text-[10px] text-text-muted">{gap.status}</span>
                    </div>
                    <span className="price-font text-xs text-text-primary">
                      {formatPrice(gap.bottom, instrument.precision)} – {formatPrice(gap.top, instrument.precision)}
                    </span>
                    <span className="text-[9px] font-mono text-text-muted">{new Date(gap.time * 1000).toISOString().slice(5, 16).replace('T', ' ')} UTC</span>
                  </div>
                ))}
              </div>
            ) : (
              <BulletPoint>No unfilled three-candle gap in the last 90 bars.</BulletPoint>
            )}
          </SubSection>

          <Divider />

          <SubSection title="Order blocks near the gaps">
            {smc.orderBlocks.length > 0 ? (
              <div className="grid gap-2 sm:grid-cols-3">
                {smc.orderBlocks.map((block) => (
                  <div key={`${block.index}-${block.direction}`} className="rounded-lg border border-border-subtle bg-bg-elevated/40 p-2.5">
                    <div className="flex items-center justify-between gap-1">
                      <Badge variant={directionVariant(block.direction)}>{block.direction}</Badge>
                      <span className="text-[9px] text-text-muted">{block.mitigated ? 'tested' : 'untested'}</span>
                    </div>
                    <div className="price-font mt-1.5 text-xs text-text-primary">
                      {formatPrice(block.bottom, instrument.precision)} – {formatPrice(block.top, instrument.precision)}
                    </div>
                    <p className="mt-1 text-[9px] text-text-secondary">Last opposite candle before the gap.</p>
                  </div>
                ))}
              </div>
            ) : (
              <BulletPoint>No order-block candidate was paired with a recent gap.</BulletPoint>
            )}
          </SubSection>

          <Divider />

          <div className="rounded-lg border border-gold/20 bg-gold/5 p-3">
            <h3 className="text-xs font-bold text-gold">How to read this</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-text-secondary">
              Every row is calculated from the same stored 4H candles as the rest of the analysis. A BOS or CHOCH only
              describes where price closed relative to a confirmed fractal swing; a gap is a three-candle range with no
              overlap. None of these labels predict the next move, and an untested zone is not an entry instruction.
            </p>
          </div>
        </>
      )}
    </SectionCard>
  );
}
