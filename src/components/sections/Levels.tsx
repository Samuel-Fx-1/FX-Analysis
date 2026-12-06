import { Crosshair } from 'lucide-react';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import type { Instrument } from '../../types/market';
import { formatPrice } from '../../lib/market/format';
import { Badge, BulletPoint, Divider, InfoGrid, SectionCard, SubSection } from '../ui';
import { SectionSkeleton } from '../Skeleton';

function distancePips(from: number, to: number, pipSize: number): string {
  return `${(Math.abs(to - from) / pipSize).toFixed(1)}`;
}

export function Levels({ data, instrument }: { data: SymbolAnalysis; instrument: Instrument }) {
  const analysis = data.primary;
  const fib = analysis?.fibonacci ?? null;
  const pivots = analysis?.pivots ?? null;
  const close = analysis?.close ?? 0;

  return (
    <SectionCard
      id="levels"
      number="05"
      title="Key Levels & Liquidity"
      subtitle="Fibonacci swing, floor pivots and confirmed swing points"
      icon={<Crosshair size={18} />}
      accent="gold"
    >
      {!analysis ? (
        <SectionSkeleton label="key levels" />
      ) : (
        <>
          {fib ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={fib.direction === 'up' ? 'bull' : 'bear'}>
                  {fib.direction === 'up' ? 'Swing up' : 'Swing down'}
                </Badge>
                <span className="text-[10px] text-text-muted font-mono">
                  {formatPrice(fib.swingLow.price, instrument.precision)} → {formatPrice(fib.swingHigh.price, instrument.precision)} ·{' '}
                  {(fib.range / instrument.pipSize).toFixed(1)} {instrument.pipLabel}s
                </span>
              </div>

              <InfoGrid
                items={fib.levels
                  .filter((level) => level.kind === 'retracement')
                  .map((level) => ({
                    label: `${level.label} retracement`,
                    value: `${formatPrice(level.price, instrument.precision)} (${distancePips(close, level.price, instrument.pipSize)})`,
                    variant: 'neutral' as const,
                  }))}
              />

              <BulletPoint variant="info">
                <strong className="text-info">Extensions:</strong>{' '}
                {fib.levels
                  .filter((level) => level.kind === 'extension')
                  .map((level) => `${level.label} at ${formatPrice(level.price, instrument.precision)}`)
                  .join(' · ')}
              </BulletPoint>
            </>
          ) : (
            <BulletPoint variant="warning">Not enough candles for a Fibonacci swing.</BulletPoint>
          )}

          <Divider />

          <SubSection title="Floor pivots (previous completed bar)">
            {pivots ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'R3', value: pivots.r3, tone: 'text-bear' },
                  { label: 'R2', value: pivots.r2, tone: 'text-bear' },
                  { label: 'R1', value: pivots.r1, tone: 'text-bear' },
                  { label: 'Pivot', value: pivots.pivot, tone: 'text-gold' },
                  { label: 'S1', value: pivots.s1, tone: 'text-bull' },
                  { label: 'S2', value: pivots.s2, tone: 'text-bull' },
                  { label: 'S3', value: pivots.s3, tone: 'text-bull' },
                ].map((level) => (
                  <div key={level.label} className="bg-bg-elevated/40 rounded-lg p-2.5 border border-border-subtle">
                    <div className="text-[10px] uppercase tracking-wider text-text-muted">{level.label}</div>
                    <div className={`price-font text-xs font-semibold ${level.tone}`}>
                      {formatPrice(level.value, instrument.precision)}
                    </div>
                    <div className="text-[9px] text-text-muted">{distancePips(close, level.value, instrument.pipSize)} {instrument.pipLabel}s</div>
                  </div>
                ))}
              </div>
            ) : (
              <BulletPoint variant="warning">Not enough candles for pivots.</BulletPoint>
            )}
          </SubSection>

          <Divider />

          <SubSection title="Recent swings">
            <div className="space-y-2">
              {[...analysis.swings.highs.map((swing) => ({ ...swing, kind: 'High' as const })), ...analysis.swings.lows.map((swing) => ({ ...swing, kind: 'Low' as const }))]
                .sort((a, b) => b.time - a.time)
                .map((swing) => (
                  <div key={`${swing.kind}-${swing.time}`} className="flex items-center justify-between text-xs bg-bg-elevated/30 rounded px-2.5 py-1.5">
                    <span className={swing.kind === 'High' ? 'text-bear' : 'text-bull'}>{swing.kind}</span>
                    <span className="price-font text-text-primary">{formatPrice(swing.price, instrument.precision)}</span>
                    <span className="price-font text-text-muted text-[10px]">
                      {distancePips(close, swing.price, instrument.pipSize)} {instrument.pipLabel}s
                    </span>
                    <span className="font-mono text-[10px] text-text-muted">
                      {new Date(swing.time * 1000).toISOString().slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                ))}
              {analysis.swings.highs.length === 0 && analysis.swings.lows.length === 0 && (
                <BulletPoint>No confirmed swings in this window.</BulletPoint>
              )}
            </div>
          </SubSection>
        </>
      )}
    </SectionCard>
  );
}
