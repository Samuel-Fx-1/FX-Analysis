import { useEffect, useMemo } from 'react';
import { CalendarDays, Landmark } from 'lucide-react';
import { TradingViewWidget } from '../components/tradingview/TradingViewWidget';
import { CENTRAL_BANK_RATES, CENTRAL_BANK_RATES_AS_OF } from '../data/centralBanks';
import { economicCalendarConfig, tradingViewCountries } from '../lib/market/tradingview';
import { requireInstrument } from '../lib/market/instruments';
import { Badge, BulletPoint } from '../components/ui';

export default function CalendarPage() {
  const eur = requireInstrument('EUR/USD');
  const config = useMemo(() => economicCalendarConfig(eur), [eur]);
  const countries = useMemo(() => tradingViewCountries(eur), [eur]);

  useEffect(() => {
    document.title = 'Calendar · ProFX Analysis';
  }, []);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Calendar</p>
        <h1 className="text-2xl font-bold text-text-primary">Economic calendar & central-bank rates</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          The calendar is the official TradingView widget. Policy rates are a hand-checked reference snapshot, clearly
          dated, with a link to each central bank.
        </p>
      </header>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/50 p-4 sm:p-5" aria-labelledby="calendar-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="calendar-heading" className="flex items-center gap-2 text-sm font-bold text-text-primary">
              <CalendarDays size={15} /> Economic calendar
            </h2>
            <p className="text-[11px] text-text-secondary">
              Filtered to {countries.map((country) => country.toUpperCase()).join(', ')} — the currencies behind EUR/USD.
            </p>
          </div>
          <Badge variant="gold">TradingView</Badge>
        </div>
        <TradingViewWidget
          widgetType="economic-calendar"
          config={config}
          label="Economic calendar"
          height={620}
          className="rounded-lg border border-border-subtle bg-bg-primary/40"
        />
        <p className="mt-2 text-[10px] text-text-muted">
          Event times use your device timezone ({Intl.DateTimeFormat().resolvedOptions().timeZone}). The widget is not
          filtered by impact; use the calendar controls to narrow it.
        </p>
      </section>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/50 p-4 sm:p-5" aria-labelledby="rates-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="rates-heading" className="flex items-center gap-2 text-sm font-bold text-text-primary">
              <Landmark size={15} /> Central-bank policy rates
            </h2>
            <p className="text-[11px] text-text-secondary">Reference snapshot — not a live feed.</p>
          </div>
          <Badge variant="neutral">As of {CENTRAL_BANK_RATES_AS_OF}</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-[11px]">
            <caption className="sr-only">Reference policy rates and most recent decision dates</caption>
            <thead>
              <tr className="border-b border-border-subtle text-[9px] uppercase tracking-wider text-text-muted">
                <th scope="col" className="py-2 pr-3">Central bank</th>
                <th scope="col" className="py-2 pr-3">Currency</th>
                <th scope="col" className="py-2 pr-3">Policy rate</th>
                <th scope="col" className="py-2 pr-3">Decision</th>
                <th scope="col" className="py-2">Official source</th>
              </tr>
            </thead>
            <tbody>
              {CENTRAL_BANK_RATES.map((bank) => (
                <tr key={bank.bank} className="border-b border-border-subtle/60">
                  <th scope="row" className="py-2 pr-3 font-semibold text-text-primary">{bank.bank}</th>
                  <td className="py-2 pr-3 font-mono text-text-secondary">{bank.currency}</td>
                  <td className="py-2 pr-3 font-mono text-gold">{bank.rate}</td>
                  <td className="py-2 pr-3 text-text-muted">{bank.decision}</td>
                  <td className="py-2">
                    <a href={bank.url} target="_blank" rel="noreferrer" className="text-info hover:underline">
                      Verify ↗
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 space-y-2">
          <BulletPoint variant="warning">
            Rates and decision dates are a fixed snapshot from {CENTRAL_BANK_RATES_AS_OF}. They are not updated by an API.
            Always confirm the current rate on the central bank page before using it.
          </BulletPoint>
          <BulletPoint>
            Policy rates are not a trading signal. The analysis engine does not read this table.
          </BulletPoint>
        </div>
      </section>
    </div>
  );
}
