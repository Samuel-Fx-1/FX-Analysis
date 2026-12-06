import { Eye } from 'lucide-react';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import type { Instrument } from '../../types/market';
import { formatAsOf, formatPrice } from '../../lib/market/format';
import { Badge, BulletPoint, Divider, InfoGrid, MeterBar, SectionCard, SubSection } from '../ui';
import { ScoreBreakdown } from '../panels/ScoreBreakdown';
import { SectionSkeleton } from '../Skeleton';

interface OverviewProps {
  data: SymbolAnalysis;
  instrument: Instrument;
}

export function Overview({ data, instrument }: OverviewProps) {
  const report = data.report;

  return (
    <SectionCard
      id="executive"
      number="01"
      title="Executive Summary"
      subtitle={`Rule-based read for ${instrument.label} · 4H timeframe`}
      icon={<Eye size={18} />}
      accent="gold"
    >
      {!report ? (
        <SectionSkeleton label="executive summary" />
      ) : (
        <>
          <div className="glass-card rounded-xl p-5 border-l-4 border-l-gold space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={report.bias === 'bullish' ? 'bull' : report.bias === 'bearish' ? 'bear' : 'neutral'}>
                {report.bias.toUpperCase()}
              </Badge>
              <Badge variant={report.mode === 'live' ? 'info' : 'gold'}>
                {report.mode === 'live' ? 'LIVE DATA' : 'SAMPLE DATA'}
              </Badge>
              <span className="text-[10px] text-text-muted font-mono">
                {instrument.symbol} {formatPrice(report.close, instrument.precision)} · {formatAsOf(report.generatedAt)}
              </span>
            </div>
            <p className="text-sm text-text-secondary leading-relaxed">{report.summary}</p>
          </div>

          <InfoGrid
            items={[
              { label: 'Bias', value: report.bias, variant: report.bias === 'bullish' ? 'bull' : report.bias === 'bearish' ? 'bear' : 'neutral' },
              { label: 'Rule score', value: `${report.score > 0 ? '+' : ''}${report.score} / 100`, variant: report.score >= 0 ? 'bull' : 'bear' },
              { label: 'Confidence', value: `${report.confidence}%`, variant: 'gold' },
              { label: 'ATR 14', value: data.primary?.atr14 ? `${formatPrice(data.primary.atr14, instrument.precision)}` : '—', variant: 'neutral' },
              { label: 'Pip size', value: `${instrument.pipSize} (${instrument.pipLabel})`, variant: 'neutral' },
              { label: 'Plan', value: report.plan ? report.plan.direction.toUpperCase() : 'None', variant: 'info' },
              { label: 'Stop', value: report.plan ? formatPrice(report.plan.stop, instrument.precision) : '—', variant: 'bear' },
              { label: 'Target 1', value: report.plan ? formatPrice(report.plan.target1, instrument.precision) : '—', variant: 'bull' },
            ]}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-bg-elevated/50 rounded-xl p-4 border border-border-subtle">
              <div className="text-[10px] uppercase tracking-wider text-text-muted mb-2">Confidence</div>
              <MeterBar value={report.confidence} label={`${report.confidence} / 100`} minLabel="Low" maxLabel="High" />
              <p className="text-[10px] text-text-muted mt-2">
                Confidence is the absolute rule score, not a probability of profit.
              </p>
            </div>
            <div className="bg-bg-elevated/50 rounded-xl p-4 border border-border-subtle">
              <div className="text-[10px] uppercase tracking-wider text-text-muted mb-2">Nearest levels</div>
              <div className="flex flex-wrap gap-1.5">
                {report.support.map((level) => (
                  <span key={`s-${level}`} className="price-font text-[10px] px-1.5 py-0.5 rounded border border-bull/30 text-bull">
                    S {formatPrice(level, instrument.precision)}
                  </span>
                ))}
                {report.resistance.map((level) => (
                  <span key={`r-${level}`} className="price-font text-[10px] px-1.5 py-0.5 rounded border border-bear/30 text-bear">
                    R {formatPrice(level, instrument.precision)}
                  </span>
                ))}
                {report.support.length === 0 && report.resistance.length === 0 && (
                  <span className="text-[10px] text-text-muted">Not enough levels computed.</span>
                )}
              </div>
            </div>
          </div>

          <Divider />

          <SubSection title="Why this score">
            <ScoreBreakdown contributions={report.contributions} />
          </SubSection>

          <Divider />

          <SubSection title="Data provenance">
            <BulletPoint variant={report.mode === 'live' ? 'bull' : 'warning'}>
              {report.mode === 'live'
                ? `Prices and indicators come from Twelve Data (${formatAsOf(data.states['4h'].series.meta.asOf)}), refreshed every 60 seconds.`
                : `Sample data: every figure above is computed from a fixed demo series dated ${formatAsOf(data.states['4h'].series.meta.asOf)}.`}
            </BulletPoint>
            <BulletPoint>
              Scores come from {report.contributions.length} rules worth up to 100 points; each rule and its arithmetic is listed above.
            </BulletPoint>
          </SubSection>
        </>
      )}
    </SectionCard>
  );
}
