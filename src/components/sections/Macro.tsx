import { useMemo } from 'react';
import { Globe } from 'lucide-react';
import { useCot } from '../../hooks/useCot';
import type { Instrument } from '../../types/market';
import {
  economicCalendarConfig,
  forexTableConfig,
  tradingViewCountries,
} from '../../lib/market/tradingview';
import { TradingViewWidget } from '../tradingview/TradingViewWidget';
import { Badge, BulletPoint, Divider, InfoGrid, SectionCard, SubSection } from '../ui';
import { SkeletonLine } from '../Skeleton';
import { SessionClock } from '../layout/SessionClock';

export function Macro({ instrument }: { instrument: Instrument }) {
  const { report, status, error } = useCot(instrument.symbol);
  const countries = tradingViewCountries(instrument);

  const calendarConfig = useMemo(() => economicCalendarConfig(instrument), [instrument]);
  const forexConfig = useMemo(() => forexTableConfig(instrument), [instrument]);

  return (
    <SectionCard
      id="macro"
      number="07"
      title="Macro, COT & Sessions"
      subtitle="CFTC positioning, session clock, TradingView economic calendar and forex heat map"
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
            <BulletPoint>
              Source: CFTC Legacy Futures Only report, served here from the{' '}
              {report.source === 'cftc-socrata' ? 'Socrata API' : 'weekly archive file'}. Published weekly
              (Tuesday positions, Friday release).
            </BulletPoint>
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
        <div className="flex flex-wrap items-center gap-2 text-[10px] text-text-muted">
          <Badge variant="gold">TradingView</Badge>
          <span>
            Filtered to {countries.map((country) => country.toUpperCase()).join(', ')} — the currencies of{' '}
            {instrument.label}.
          </span>
        </div>
        <TradingViewWidget
          widgetType="economic-calendar"
          config={calendarConfig}
          label={`${instrument.label} economic calendar`}
          height={520}
          className="rounded-lg border border-border-subtle bg-bg-card/40"
        />
        <p className="text-[10px] text-text-muted">
          Impact and event details come from the official TradingView Economic Calendar widget, not from local sample
          data.
        </p>
      </SubSection>

      <Divider />

      <SubSection title="Forex heat map / cross rates">
        <TradingViewWidget
          widgetType="forex-table"
          config={forexConfig}
          label={`${instrument.label} forex heat map`}
          height={360}
          className="rounded-lg border border-border-subtle bg-bg-card/40"
        />
        <p className="text-[10px] text-text-muted">
          Daily-change heat map for the currencies behind {instrument.label}. Hover a cell for the live cross rate.
        </p>
      </SubSection>
    </SectionCard>
  );
}
