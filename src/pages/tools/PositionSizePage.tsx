import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Calculator } from 'lucide-react';
import { InstrumentPicker } from '../../components/tools/InstrumentPicker';
import { Badge, BulletPoint } from '../../components/ui';
import { useMarketData } from '../../hooks/useMarketData';
import { formatPrice } from '../../lib/market/format';
import { requireInstrument } from '../../lib/market/instruments';
import { pairSlug } from '../../lib/market/pairs';
import { pipValuePerLot, positionSize } from '../../lib/market/pips';
import { useWorkspace } from '../../routes/workspace';

function money(value: number): string {
  return '$' + value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function PositionSizePage() {
  const { lastPair, rememberPair } = useWorkspace();
  const [symbol, setSymbol] = useState(lastPair);
  const [balance, setBalance] = useState(10000);
  const [riskPercent, setRiskPercent] = useState(1);
  const [stopPips, setStopPips] = useState(20);
  const { snapshot, isLive } = useMarketData();
  const instrument = requireInstrument(symbol);
  const quote = snapshot.quotes.find((item) => item.symbol === symbol);
  const price = quote?.price ?? null;
  const pipValue = price === null ? null : pipValuePerLot(instrument, price, snapshot.quotes);
  const sizing = pipValue === null
    ? null
    : positionSize({
        balance,
        riskPercent,
        stopPips,
        pipValue,
        lotStep: 0.01,
        contractSize: instrument.contractSize,
      });

  useEffect(() => {
    document.title = 'Position size calculator · ProFX Analysis';
  }, []);

  useEffect(() => {
    setSymbol(lastPair);
  }, [lastPair]);

  function changeInstrument(next: string) {
    setSymbol(next);
    rememberPair(next);
  }

  return (
    <div className="space-y-5">
      <Link to="/tools" className="inline-flex items-center gap-1 text-[11px] text-text-secondary hover:text-gold">
        <ArrowLeft size={12} /> All tools
      </Link>
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Position size</p>
        <h1 className="text-2xl font-bold text-text-primary">How many lots fits your risk?</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          Uses the instrument's pip size and contract size, then converts the quote currency to USD with the quotes on
          screen. Lots round down to 0.01.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,420px)_1fr]">
        <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-5" aria-label="Position size inputs">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-text-primary">
            <Calculator size={14} className="text-gold" /> Inputs
          </div>
          <div className="space-y-3">
            <InstrumentPicker value={symbol} onChange={changeInstrument} />
            <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
              Account balance (USD)
              <input
                type="number"
                min={0}
                step={100}
                value={balance}
                onChange={(event) => setBalance(Number(event.target.value))}
                className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary price-font focus:border-gold focus:outline-none"
              />
            </label>
            <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
              Risk (% of balance)
              <input
                type="number"
                min={0}
                max={100}
                step={0.1}
                value={riskPercent}
                onChange={(event) => setRiskPercent(Number(event.target.value))}
                className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary price-font focus:border-gold focus:outline-none"
              />
            </label>
            <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
              Stop distance ({instrument.pipLabel}s)
              <input
                type="number"
                min={0}
                step={0.1}
                value={stopPips}
                onChange={(event) => setStopPips(Number(event.target.value))}
                className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary price-font focus:border-gold focus:outline-none"
              />
            </label>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-[10px] text-text-muted">
            <span>{price === null ? 'Waiting for quote' : `Price ${formatPrice(price, instrument.precision)}`}</span>
            <Badge variant={isLive ? 'info' : 'gold'}>{isLive ? 'Live' : 'Sample'}</Badge>
          </div>
        </section>

        <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-5" aria-live="polite" aria-label="Position size result">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gold">Result</h2>
          {sizing ? (
            <>
              <div className="mt-4 rounded-xl border border-gold/20 bg-gold/5 p-4">
                <div className="text-[10px] uppercase tracking-wider text-text-muted">Position size</div>
                <div className="price-font mt-1 text-4xl font-bold text-gold">{sizing.lots.toFixed(2)} <span className="text-base font-semibold">lots</span></div>
                <p className="mt-1 text-[11px] text-text-secondary">
                  {sizing.units.toLocaleString()} units of {instrument.label} · {money(sizing.riskAmount)} at risk
                </p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {[
                  { label: 'Risk amount', value: money(sizing.riskAmount) },
                  { label: 'Value per pip', value: money(sizing.perPip) },
                  { label: 'Pip value / lot', value: money(pipValue as number) },
                  { label: 'Stop distance', value: `${stopPips} ${instrument.pipLabel}s` },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border border-border-subtle bg-bg-elevated/30 p-3">
                    <div className="text-[9px] uppercase tracking-wider text-text-muted">{item.label}</div>
                    <div className="price-font mt-0.5 text-sm font-semibold text-text-primary">{item.value}</div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[10px] leading-relaxed text-text-muted">
                Formula: (balance × risk%) ÷ (stop {instrument.pipLabel}s × USD pip value per lot), rounded down to the
                nearest 0.01 lot. Quote-currency conversion uses the latest loaded quote.
              </p>
            </>
          ) : (
            <div className="mt-4 space-y-2">
              <BulletPoint variant="warning">
                {price === null
                  ? `No quote is loaded for ${instrument.label} yet. The header refreshes quotes; try again in a moment.`
                  : `A USD conversion rate for ${instrument.quote || 'this instrument'} is not in the loaded quote set, so pip value cannot be computed.`}
              </BulletPoint>
              <BulletPoint>
                This is an arithmetic guardrail, not a recommendation. Check the contract specification with your broker.
              </BulletPoint>
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to={`/analysis/${pairSlug(symbol)}/setup`}
              className="rounded-lg bg-gold/15 px-3 py-1.5 text-[11px] font-semibold text-gold hover:bg-gold/25"
            >
              Open {symbol} setup
            </Link>
            <Link
              to={`/tools/pip-calculator`}
              className="rounded-lg border border-border-subtle px-3 py-1.5 text-[11px] font-semibold text-text-secondary hover:border-gold/40 hover:text-gold"
            >
              Pip calculator
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
