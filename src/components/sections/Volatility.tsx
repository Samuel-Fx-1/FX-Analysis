import { Zap } from 'lucide-react';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import type { Instrument } from '../../types/market';
import { formatPrice } from '../../lib/market/format';
import { Badge, BulletPoint, InfoGrid, SectionCard, SubSection } from '../ui';
import { SectionSkeleton } from '../Skeleton';

export function Volatility({ data, instrument }: { data: SymbolAnalysis; instrument: Instrument }) {
  const analysis = data.primary;
  const candles = data.states['4h'].series.candles;

  if (!analysis) {
    return (
      <SectionCard id="volatility" number="06" title="Volatility & Ranges" subtitle="ATR, bands and compression" icon={<Zap size={18} />} accent="bear">
        <SectionSkeleton label="volatility" />
      </SectionCard>
    );
  }

  const recent = candles.slice(-14);
  const rangeHigh = recent.length > 0 ? Math.max(...recent.map((candle) => candle.high)) : null;
  const rangeLow = recent.length > 0 ? Math.min(...recent.map((candle) => candle.low)) : null;
  const squeeze =
    analysis.bollinger.upper !== null &&
    analysis.bollinger.lower !== null &&
    analysis.keltner.upper !== null &&
    analysis.keltner.lower !== null &&
    analysis.bollinger.upper < analysis.keltner.upper &&
    analysis.bollinger.lower > analysis.keltner.lower;

  const keltnerPosition =
    analysis.keltner.upper === null || analysis.keltner.lower === null
      ? 'n/a'
      : analysis.close > analysis.keltner.upper
        ? 'Above channel'
        : analysis.close < analysis.keltner.lower
          ? 'Below channel'
          : 'Inside channel';

  return (
    <SectionCard
      id="volatility"
      number="06"
      title="Volatility & Ranges"
      subtitle="ATR, Bollinger and Keltner computed from 4H candles"
      icon={<Zap size={18} />}
      accent="bear"
    >
      <InfoGrid
        items={[
          {
            label: 'ATR 14 (4H)',
            value: analysis.atr14 === null ? '—' : `${(analysis.atr14 / instrument.pipSize).toFixed(1)} ${instrument.pipLabel}s`,
            variant: 'neutral',
          },
          { label: 'BB width', value: analysis.bollinger.bandwidth === null ? '—' : `${analysis.bollinger.bandwidth.toFixed(2)}%`, variant: 'gold' },
          { label: 'BB %B', value: analysis.bollinger.percentB === null ? '—' : analysis.bollinger.percentB.toFixed(2), variant: 'neutral' },
          { label: 'Keltner', value: keltnerPosition, variant: 'neutral' },
          { label: 'Squeeze', value: squeeze ? 'Active' : 'None', variant: squeeze ? 'gold' : 'neutral' },
          {
            label: '14-bar range',
            value:
              rangeHigh === null || rangeLow === null
                ? '—'
                : `${((rangeHigh - rangeLow) / instrument.pipSize).toFixed(1)} ${instrument.pipLabel}s`,
            variant: 'info',
          },
        ]}
      />

      <SubSection title="Band snapshot">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Upper band', value: analysis.bollinger.upper },
            { label: 'Middle band', value: analysis.bollinger.middle },
            { label: 'Lower band', value: analysis.bollinger.lower },
            { label: 'Close', value: analysis.close },
          ].map((item) => (
            <div key={item.label} className="bg-bg-elevated/40 rounded-lg p-2.5 border border-border-subtle">
              <div className="text-[10px] uppercase tracking-wider text-text-muted">{item.label}</div>
              <div className="price-font text-xs font-semibold text-text-primary">
                {item.value === null ? '—' : formatPrice(item.value, instrument.precision)}
              </div>
            </div>
          ))}
        </div>
        <BulletPoint variant={squeeze ? 'warning' : 'default'}>
          {squeeze
            ? 'Bollinger bands sit inside the Keltner channel — volatility compression is active.'
            : 'Bands are not compressed inside Keltner; no squeeze signal on this timeframe.'}
        </BulletPoint>
        <BulletPoint>
          Bandwidth is the band spread as a percentage of the middle band; %B is the close position between the bands
          (0 = lower band, 1 = upper band).
        </BulletPoint>
      </SubSection>

      <div className="flex items-center gap-2">
        <Badge variant="gold">{squeeze ? 'SQUEEZE' : 'NORMAL RANGE'}</Badge>
        <span className="text-[10px] text-text-muted">
          Measured on {candles.length} candles ({data.states['4h'].isLive ? 'live' : 'sample'}).
        </span>
      </div>
    </SectionCard>
  );
}
