import { Scale } from 'lucide-react';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import type { Instrument } from '../../types/market';
import { formatPrice } from '../../lib/market/format';
import { Badge, SectionCard } from '../ui';
import { MethodologyPanel } from '../panels/Methodology';
import { SectionSkeleton } from '../Skeleton';

const COLORS = ['#10b981', '#ef4444', '#f59e0b'];

export function Scenarios({ data, instrument }: { data: SymbolAnalysis; instrument: Instrument }) {
  const report = data.report;

  return (
    <SectionCard
      id="scenarios"
      number="08"
      title="Scenario Model Scores"
      subtitle="Rule-derived weights from the score and ATR plan — not backtested probabilities"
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
              {report.score}/100 · model scores total 100
            </span>
          </div>

          <div className="space-y-3">
            {report.scenarios.map((scenario, index) => (
              <div key={scenario.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-text-secondary">{scenario.label}</span>
                  <span className="font-bold price-font" style={{ color: COLORS[index % COLORS.length] }}>
                    {scenario.modelScore}/100
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`${scenario.label} model score`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={scenario.modelScore}
                  className="h-2.5 overflow-hidden rounded-full bg-bg-elevated"
                >
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${scenario.modelScore}%`, backgroundColor: COLORS[index % COLORS.length] }}
                  />
                </div>
                <p className="text-[10px] leading-snug text-text-secondary">{scenario.condition}</p>
                <p className="text-[10px] leading-snug text-text-muted">Invalidation: {scenario.invalidation}</p>
              </div>
            ))}
          </div>

          <p className="text-[10px] leading-snug text-text-muted">
            A model score is a rule-derived weight, not the chance of that scenario happening and not a forecast of
            returns.
          </p>

          {report.plan && (
            <div className="rounded-lg border border-border-subtle bg-bg-elevated/30 p-3 text-[11px] text-text-secondary">
              Plan reference: entry {formatPrice(report.plan.entryLow, instrument.precision)}–
              {formatPrice(report.plan.entryHigh, instrument.precision)}, stop {formatPrice(report.plan.stop, instrument.precision)},
              targets {formatPrice(report.plan.target1, instrument.precision)} /{' '}
              {formatPrice(report.plan.target2, instrument.precision)}.
            </div>
          )}

          <MethodologyPanel />
        </>
      )}
    </SectionCard>
  );
}
