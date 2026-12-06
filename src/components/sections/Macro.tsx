import { Globe } from 'lucide-react';
import { useCot } from '../../hooks/useCot';
import type { Instrument } from '../../types/market';
import { Badge, BulletPoint, Divider, InfoGrid, SectionCard, SubSection } from '../ui';
import { SkeletonLine } from '../Skeleton';
import { SessionClock } from '../layout/SessionClock';
import { CalendarPanel } from '../panels/CalendarPanel';

export function Macro({ instrument }: { instrument: Instrument }) {
  const { report, status, error } = useCot(instrument.symbol);

  return (
    <SectionCard
      id="macro"
      number="07"
      title="Macro, COT & Sessions"
      subtitle="CFTC positioning, real session clock and the economic calendar"
      icon={<Globe size={18} />}
      accent="purple"
    >
      <SubSection title="CFTC Commitments of Traders">
        {status === 'loading' ? (
          <div className="space-y-2">
            <SkeletonLine />
            <SkeletonLine width="w-2/3" />
          </div>
        ) : report ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={report.net >= 0 ? 'bull' : 'bear'}>Net {report.net.toLocaleString()} contracts</Badge>
              <span className="text-[10px] text-text-muted font-mono">Report {report.reportDate}</span>
              <span className="text-[10px] text-text-muted">{report.market}</span>
            </div>
            <InfoGrid
              items={[
                { label: 'Non-commercial long', value: report.long.toLocaleString(), variant: 'bull' },
                { label: 'Non-commercial short', value: report.short.toLocaleString(), variant: 'bear' },
                { label: 'Weekly net change', value: `${report.changeNet >= 0 ? '+' : ''}${report.changeNet.toLocaleString()}`, variant: report.changeNet >= 0 ? 'bull' : 'bear' },
                { label: 'Open interest', value: report.openInterest.toLocaleString(), variant: 'neutral' },
              ]}
            />
            <BulletPoint variant={report.changeNet >= 0 ? 'bull' : 'bear'}>
              Large speculators are net {report.net >= 0 ? 'long' : 'short'} {Math.abs(report.net).toLocaleString()} contracts;
              the weekly change is {report.changeNet >= 0 ? '+' : ''}
              {report.changeNet.toLocaleString()}.
            </BulletPoint>
            <BulletPoint>Source: CFTC Legacy Futures Only report, published weekly (Tuesday positions, Friday release).</BulletPoint>
          </>
        ) : (
          <BulletPoint variant="warning">
            {instrument.cotMarket
              ? `CFTC data unavailable${error ? `: ${error}` : '.'}`
              : `The CFTC does not publish a legacy COT market for ${instrument.symbol}.`}
          </BulletPoint>
        )}
      </SubSection>

      <Divider />

      <SubSection title="Session clock & kill zones">
        <SessionClock />
      </SubSection>

      <Divider />

      <SubSection title="Economic calendar">
        <CalendarPanel />
      </SubSection>
    </SectionCard>
  );
}
