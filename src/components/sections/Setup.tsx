import { Link } from 'react-router-dom';
import { Calculator, Target } from 'lucide-react';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import { formatPrice } from '../../lib/market/format';
import type { Instrument } from '../../types/market';
import { Badge, BulletPoint, Divider, InfoGrid, SectionCard, SubSection } from '../ui';
import { SectionSkeleton } from '../Skeleton';

export function Setup({ data, instrument }: { data: SymbolAnalysis; instrument: Instrument }) {
  const report = data.report;
  const plan = report?.plan ?? null;

  return (
    <SectionCard
      id="setup"
      number="09"
      title="Trade Setup & Risk"
      subtitle="ATR/swing levels and invalidation for the current rule plan"
      icon={<Target size={18} />}
      accent="bull"
    >
      {!report || !plan ? (
        <SectionSkeleton label="trade setup" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={plan.direction === 'long' ? 'bull' : 'bear'}>{plan.direction.toUpperCase()}</Badge>
            <span className="text-[10px] text-text-muted">
              Entry zone, stop and targets derived from ATR and the nearest swing levels on 4H candles.
            </span>
          </div>

          <InfoGrid
            items={[
              { label: 'Entry zone', value: `${formatPrice(plan.entryLow, instrument.precision)}–${formatPrice(plan.entryHigh, instrument.precision)}`, variant: 'gold' },
              { label: 'Stop', value: formatPrice(plan.stop, instrument.precision), variant: 'bear' },
              { label: 'Target 1 (1.5R)', value: formatPrice(plan.target1, instrument.precision), variant: 'bull' },
              { label: 'Target 2 (2.5R)', value: formatPrice(plan.target2, instrument.precision), variant: 'bull' },
              { label: 'Stop distance', value: `${plan.stopPips} ${instrument.pipLabel}s`, variant: 'neutral' },
              { label: 'TP1 distance', value: `${plan.target1Pips} ${instrument.pipLabel}s`, variant: 'neutral' },
              { label: 'TP2 distance', value: `${plan.target2Pips} ${instrument.pipLabel}s`, variant: 'neutral' },
              { label: 'Risk / reward', value: `1 : ${plan.riskReward1} / 1 : ${plan.riskReward2}`, variant: 'info' },
            ]}
          />

          <Divider />

          <SubSection title="Plan the risk">
            <div className="flex flex-col gap-2 rounded-lg border border-gold/20 bg-gold/5 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2">
                <Calculator size={15} className="mt-0.5 shrink-0 text-gold" />
                <p className="text-[11px] leading-relaxed text-text-secondary">
                  Position size, pip value and price alerts now live on their own pages, so this setup stays focused on
                  the trade levels.
                </p>
              </div>
              <Link
                to="/tools/position-size"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-gold/15 px-3 py-1.5 text-[11px] font-semibold text-gold hover:bg-gold/25"
              >
                Size this trade
              </Link>
            </div>
            <BulletPoint>
              Stop distance: {plan.stopPips} {instrument.pipLabel}s. The calculator can use this value directly.
            </BulletPoint>
            <BulletPoint variant="warning">
              Contract sizes in the calculator are configured assumptions (100,000 FX units, 100 oz gold, 1 index point);
              confirm them with your broker.
            </BulletPoint>
          </SubSection>
        </>
      )}
    </SectionCard>
  );
}
