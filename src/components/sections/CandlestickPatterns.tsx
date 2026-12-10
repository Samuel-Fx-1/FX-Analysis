import { useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import { detectPatterns } from '../../lib/indicators/patterns';
import { formatAsOf } from '../../lib/market/format';
import type { Instrument } from '../../types/market';
import { Badge, BulletPoint, Divider, InfoGrid, SectionCard } from '../ui';
import { SectionSkeleton } from '../Skeleton';

export function CandlestickPatterns({ data }: { data: SymbolAnalysis; instrument: Instrument }) {
  const analysis = data.primary;
  const candles = data.states['4h'].series.candles;
  const patterns = useMemo(() => detectPatterns(candles), [candles]);

  return (
    <SectionCard
      id="patterns"
      number="06"
      title="Patterns & Volatility Context"
      subtitle="Recent candlestick formations read against ATR and Bollinger width"
      icon={<Sparkles size={18} />}
      accent="cyan"
    >
      {!analysis ? (
        <SectionSkeleton label="candlestick patterns" />
      ) : (
        <>
          <InfoGrid
            items={[
              { label: 'ATR 14 (4H)', value: analysis.atr14 === null ? '—' : `${(analysis.atr14 / analysis.close * 100).toFixed(2)}% of price`, variant: 'gold' },
              { label: 'Bollinger width', value: analysis.bollinger.bandwidth === null ? '—' : `${analysis.bollinger.bandwidth.toFixed(2)}%`, variant: 'neutral' },
              { label: 'RSI 14', value: analysis.rsi14 === null ? '—' : analysis.rsi14.toFixed(1), variant: (analysis.rsi14 ?? 50) >= 70 ? 'bear' : (analysis.rsi14 ?? 50) <= 30 ? 'bull' : 'neutral' },
              { label: 'Candle window', value: `${candles.length} × 4H`, variant: 'neutral' },
            ]}
          />

          <Divider />

          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gold">Recent formations</h3>
            <span className="text-[10px] text-text-muted font-mono">{formatAsOf(data.states['4h'].series.meta.asOf)}</span>
          </div>

          {patterns.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {patterns.map((pattern) => (
                <div key={`${pattern.index}-${pattern.label}`} className="rounded-lg border border-border-subtle bg-bg-elevated/40 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-text-primary">{pattern.label}</span>
                    <Badge variant={pattern.direction === 'bullish' ? 'bull' : pattern.direction === 'bearish' ? 'bear' : 'neutral'}>
                      {pattern.direction}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-text-secondary">{pattern.detail}</p>
                  <p className="mt-1.5 text-[9px] font-mono text-text-muted">
                    {new Date(pattern.time * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <BulletPoint>No qualifying formation in the last 45 candles.</BulletPoint>
          )}

          <BulletPoint variant="warning">
            Pattern names describe candle geometry only. They are not entry signals, and no win rate is implied. Use the
            structure and ATR plan tabs for context.
          </BulletPoint>
        </>
      )}
    </SectionCard>
  );
}
