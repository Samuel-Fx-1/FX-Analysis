import { Scale } from 'lucide-react';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import type { Instrument } from '../../types/market';
import { formatPrice } from '../../lib/market/format';
import { SCENARIO_WEIGHTS as W } from '../../lib/analysis/engine';
import { Badge, BulletPoint, SectionCard, SubSection } from '../ui';
import { SectionSkeleton } from '../Skeleton';

const COLORS = ['#10b981', '#ef4444', '#f59e0b'];

export function Scenarios({ data, instrument }: { data: SymbolAnalysis; instrument: Instrument }) {
  const report = data.report;

  return (
    <SectionCard
      id="scenarios"
      number="08"
      title="Scenario Probabilities"
      subtitle="Derived from the rule score and ATR-based trade plan"
      icon={<Scale size={18} />}
      accent="info"
    >
      {!report ? (
        <SectionSkeleton label="scenarios" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={report.bias === 'bullish' ? 'bull' : report.bias === 'bearish' ? 'bear' : 'neutral'}>
              {report.bias.toUpperCase()}
            </Badge>
            <span className="text-[10px] text-text-muted">
              Score {report.score > 0 ? '+' : ''}
              {report.score}/100 · probabilities sum to 100%
            </span>
          </div>

          <div className="space-y-3">
            {report.scenarios.map((scenario, index) => (
              <div key={scenario.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-text-secondary">{scenario.label}</span>
                  <span className="font-bold price-font" style={{ color: COLORS[index % COLORS.length] }}>
                    {scenario.probability}%
                  </span>
                </div>
                <div className="h-2.5 bg-bg-elevated rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${scenario.probability}%`, backgroundColor: COLORS[index % COLORS.length] }}
                  />
                </div>
                <p className="text-[10px] text-text-secondary leading-snug">{scenario.condition}</p>
                <p className="text-[10px] text-text-muted leading-snug">Invalidation: {scenario.invalidation}</p>
              </div>
            ))}
          </div>

          <SubSection title="How the probabilities are produced">
            <BulletPoint>
              The continuation case starts at {W.continuationBase}% and moves {W.continuationPerPoint} points per rule-score
              point, clamped to {W.continuationMin}–{W.continuationMax}%.
            </BulletPoint>
            <BulletPoint>
              The counter-trend case starts at {W.counterBase}% and grows {W.counterPerPoint} points per absolute score
              point, clamped to {W.counterMin}–{W.counterMax}%; the range case is the remainder.
            </BulletPoint>
            <BulletPoint variant="warning">
              These are rule-derived weights, not statistical probabilities. They are not a forecast of returns.
            </BulletPoint>
          </SubSection>

          {report.plan && (
            <div className="bg-bg-elevated/30 rounded-lg p-3 border border-border-subtle text-[11px] text-text-secondary">
              Plan reference: entry {formatPrice(report.plan.entryLow, instrument.precision)}–
              {formatPrice(report.plan.entryHigh, instrument.precision)}, stop {formatPrice(report.plan.stop, instrument.precision)},
              targets {formatPrice(report.plan.target1, instrument.precision)} /{' '}
              {formatPrice(report.plan.target2, instrument.precision)}.
            </div>
          )}
        </>
      )}
    </SectionCard>
  );
}
