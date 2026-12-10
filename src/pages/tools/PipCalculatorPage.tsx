import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Gauge } from 'lucide-react';
import { InstrumentPicker } from '../../components/tools/InstrumentPicker';
import { Badge, BulletPoint } from '../../components/ui';
import { useMarketData } from '../../hooks/useMarketData';
import { formatPrice } from '../../lib/market/format';
import { requireInstrument } from '../../lib/market/instruments';
import { pairSlug } from '../../lib/market/pairs';
import { pipValuePerLot } from '../../lib/market/pips';
import { useWorkspace } from '../../routes/workspace';

function money(value: number): string {
  return '$' + value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function PipCalculatorPage() {
  const { lastPair, rememberPair } = useWorkspace();
  const [symbol, setSymbol] = useState(lastPair);
  const [lots, setLots] = useState(1);
  const [entry, setEntry] = useState('');
  const [exit, setExit] = useState('');
  const [direction, setDirection] = useState<'long' | 'short'>('long');
  const { snapshot, isLive } = useMarketData();
  const instrument = requireInstrument(symbol);
  const quote = snapshot.quotes.find((item) => item.symbol === symbol);
  const price = quote?.price ?? null;
  const pipValue = price === null ? null : pipValuePerLot(instrument, price, snapshot.quotes);

  const entryNumber = Number.parseFloat(entry);
  const exitNumber = Number.parseFloat(exit);
  const hasPrices = Number.isFinite(entryNumber) && Number.isFinite(exitNumber) && entryNumber > 0 && exitNumber > 0;
  const pips = hasPrices ? ((exitNumber - entryNumber) / instrument.pipSize) * (direction === 'long' ? 1 : -1) : null;
  const pnl = pips !== null && pipValue !== null ? pips * pipValue * lots : null;

  useEffect(() => {
    document.title = 'Pip calculator · ProFX Analysis';
  }, []);

  useEffect(() => {
    setSymbol(lastPair);
  }, [lastPair]);

  function changeInstrument(next: string) {
    setSymbol(next);
    setEntry('');
    setExit('');
    rememberPair(next);
  }

  return (
    <div className="space-y-5">
      <Link to="/tools" className="inline-flex items-center gap-1 text-[11px] text-text-secondary hover:text-gold">
        <ArrowLeft size={12} /> All tools
      </Link>
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Pip calculator</p>
        <h1 className="text-2xl font-bold text-text-primary">Pip value and trade P/L</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          One pip is {instrument.pipSize} in {instrument.label} ({instrument.pipLabel}). The USD value uses the loaded
          conversion quotes and the configured contract size.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,420px)_1fr]">
        <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-5" aria-label="Pip calculator inputs">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-text-primary">
            <Gauge size={14} className="text-gold" /> Inputs
          </div>
          <div className="space-y-3">
            <InstrumentPicker value={symbol} onChange={changeInstrument} />
            <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
              Lots
              <input
                type="number"
                min={0}
                step={0.01}
                value={lots}
                onChange={(event) => setLots(Number(event.target.value))}
                className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary price-font focus:border-gold focus:outline-none"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
                Entry
                <input
                  type="number"
                  step="any"
                  value={entry}
                  onChange={(event) => setEntry(event.target.value)}
                  placeholder={price === null ? '—' : formatPrice(price, instrument.precision)}
                  className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary price-font focus:border-gold focus:outline-none"
                />
              </label>
              <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
                Exit
                <input
                  type="number"
                  step="any"
                  value={exit}
                  onChange={(event) => setExit(event.target.value)}
                  placeholder={price === null ? '—' : formatPrice(price, instrument.precision)}
                  className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary price-font focus:border-gold focus:outline-none"
                />
              </label>
            </div>
            <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
              Direction
              <select
                value={direction}
                onChange={(event) => setDirection(event.target.value as 'long' | 'short')}
                className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary focus:border-gold focus:outline-none"
              >
                <option value="long">Long (bought)</option>
                <option value="short">Short (sold)</option>
              </select>
            </label>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3 text-[10px] text-text-muted">
            <span>{price === null ? 'Waiting for quote' : `Price ${formatPrice(price, instrument.precision)}`}</span>
            <Badge variant={isLive ? 'info' : 'gold'}>{isLive ? 'Live' : 'Sample'}</Badge>
          </div>
        </section>

        <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-5" aria-live="polite" aria-label="Pip calculator result">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gold">Result</h2>
          {pipValue !== null ? (
            <>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border-subtle bg-bg-elevated/30 p-4">
                  <div className="text-[10px] uppercase tracking-wider text-text-muted">Pip value per lot</div>
                  <div className="price-font mt-1 text-2xl font-bold text-text-primary">{money(pipValue)}</div>
                </div>
                <div className="rounded-xl border border-border-subtle bg-bg-elevated/30 p-4">
                  <div className="text-[10px] uppercase tracking-wider text-text-muted">Pip value at {lots} lot{lots === 1 ? '' : 's'}</div>
                  <div className="price-font mt-1 text-2xl font-bold text-text-primary">{money(pipValue * lots)}</div>
                </div>
              </div>

              {pips !== null && pnl !== null ? (
                <div className="mt-3 rounded-xl border border-gold/20 bg-gold/5 p-4">
                  <div className="text-[10px] uppercase tracking-wider text-text-muted">Entry to exit</div>
                  <div className={`price-font mt-1 text-2xl font-bold ${pnl >= 0 ? 'text-bull' : 'text-bear'}`}>
                    {pips >= 0 ? '+' : ''}{pips.toFixed(1)} {instrument.pipLabel}s · {money(pnl)}
                  </div>
                  <p className="mt-1 text-[11px] text-text-secondary">
                    {direction === 'long' ? 'Long' : 'Short'} {lots} lot{lots === 1 ? '' : 's'} from {formatPrice(entryNumber, instrument.precision)} to {formatPrice(exitNumber, instrument.precision)}.
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-[11px] text-text-muted">
                  Enter both an entry and an exit to see the pip distance and P/L.
                </p>
              )}

              <p className="mt-4 text-[10px] leading-relaxed text-text-muted">
                P/L = signed pips × USD pip value per lot × lots. It excludes spread, commission, swaps and slippage, and
                assumes the quote-currency conversion stayed constant.
              </p>
            </>
          ) : (
            <BulletPoint variant="warning">
              The USD conversion rate for {instrument.quote || 'this instrument'} is not in the loaded quote set, so pip
              value cannot be computed.
            </BulletPoint>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to={`/analysis/${pairSlug(symbol)}/setup`}
              className="rounded-lg bg-gold/15 px-3 py-1.5 text-[11px] font-semibold text-gold hover:bg-gold/25"
            >
              Open {symbol} setup
            </Link>
            <Link
              to="/tools/position-size"
              className="rounded-lg border border-border-subtle px-3 py-1.5 text-[11px] font-semibold text-text-secondary hover:border-gold/40 hover:text-gold"
            >
              Position size
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
