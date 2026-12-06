import { useEffect, useState } from 'react';
import { Target } from 'lucide-react';
import { useMarketData } from '../../hooks/useMarketData';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import { pipValuePerLot, positionSize } from '../../lib/market/pips';
import { formatPrice } from '../../lib/market/format';
import type { Instrument } from '../../types/market';
import { Badge, BulletPoint, Divider, InfoGrid, SectionCard, SubSection } from '../ui';
import { AlertsPanel } from '../panels/AlertsPanel';
import { SectionSkeleton } from '../Skeleton';

export function Setup({ data, instrument }: { data: SymbolAnalysis; instrument: Instrument }) {
  const report = data.report;
  const plan = report?.plan ?? null;
  const { snapshot } = useMarketData();

  const [balance, setBalance] = useState(10000);
  const [riskPercent, setRiskPercent] = useState(1);
  const [stopPips, setStopPips] = useState(20);

  const planStopPips = plan?.stopPips ?? null;

  useEffect(() => {
    if (planStopPips !== null) setStopPips(planStopPips);
  }, [planStopPips]);

  const price = report?.close ?? null;
  const pipValue = price === null ? null : pipValuePerLot(instrument, price, snapshot.quotes);
  const sizing =
    pipValue === null
      ? null
      : positionSize({ balance, riskPercent, stopPips, pipValue, lotStep: 0.01 });

  return (
    <SectionCard
      id="setup"
      number="09"
      title="Trade Setup & Risk"
      subtitle="ATR/swing levels, position size and price alerts"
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

          <SubSection title="Position size & pip calculator">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="text-[10px] text-text-muted">
                Account balance (USD)
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={balance}
                  onChange={(event) => setBalance(Number(event.target.value))}
                  className="block mt-1 w-full bg-bg-card border border-border-subtle rounded px-2 py-1.5 text-xs text-text-primary price-font"
                />
              </label>
              <label className="text-[10px] text-text-muted">
                Risk (%)
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={riskPercent}
                  onChange={(event) => setRiskPercent(Number(event.target.value))}
                  className="block mt-1 w-full bg-bg-card border border-border-subtle rounded px-2 py-1.5 text-xs text-text-primary price-font"
                />
              </label>
              <label className="text-[10px] text-text-muted">
                Stop ({instrument.pipLabel}s)
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={stopPips}
                  onChange={(event) => setStopPips(Number(event.target.value))}
                  className="block mt-1 w-full bg-bg-card border border-border-subtle rounded px-2 py-1.5 text-xs text-text-primary price-font"
                />
              </label>
            </div>

            {sizing ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Risk amount', value: `$${sizing.riskAmount.toFixed(2)}` },
                  { label: 'Lots', value: sizing.lots.toFixed(2) },
                  { label: 'Units', value: sizing.units.toLocaleString() },
                  { label: 'Per pip', value: `$${sizing.perPip.toFixed(2)}` },
                ].map((item) => (
                  <div key={item.label} className="bg-bg-elevated/40 rounded-lg p-2.5 border border-border-subtle">
                    <div className="text-[10px] uppercase tracking-wider text-text-muted">{item.label}</div>
                    <div className="price-font text-sm font-semibold text-text-primary">{item.value}</div>
                  </div>
                ))}
              </div>
            ) : (
              <BulletPoint variant="warning">
                Pip value needs a USD conversion rate for {instrument.quote || 'this instrument'}, which is not in the
                current quote set.
              </BulletPoint>
            )}

            <BulletPoint>
              Pip value: {instrument.pipSize} {instrument.pipLabel} × {instrument.contractSize.toLocaleString()} units
              {pipValue === null ? '' : ` = $${pipValue.toFixed(2)} per lot`} (quote currency converted at the latest
              available rate). Lot size is rounded down to 0.01.
            </BulletPoint>
            <BulletPoint variant="warning">
              Contract sizes are configured (100,000 FX units, 100 oz gold, 1 index point); confirm them with your broker.
            </BulletPoint>
          </SubSection>

          <Divider />

          <AlertsPanel instrument={instrument} price={price} />
        </>
      )}
    </SectionCard>
  );
}
