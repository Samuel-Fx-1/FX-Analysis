import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Badge, BulletPoint, InfoGrid } from '../../components/ui';

function money(value: number): string {
  return '$' + value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function PropFirmPage() {
  const [account, setAccount] = useState(100000);
  const [equity, setEquity] = useState(100000);
  const [targetPercent, setTargetPercent] = useState(10);
  const [maxLossPercent, setMaxLossPercent] = useState(6);
  const [dailyLossPercent, setDailyLossPercent] = useState(3);

  useEffect(() => {
    document.title = 'Prop-firm calculator · ProFX Analysis';
  }, []);

  const valid = account > 0 && equity > 0 && targetPercent > 0 && maxLossPercent > 0 && dailyLossPercent > 0;
  const targetEquity = account * (1 + targetPercent / 100);
  const maxLossFloor = account * (1 - maxLossPercent / 100);
  const dailyFloor = equity * (1 - dailyLossPercent / 100);
  const targetRemaining = Math.max(0, targetEquity - equity);
  const maxLossBuffer = equity - maxLossFloor;
  const dailyBuffer = equity - dailyFloor;
  const progress = Math.min(100, Math.max(0, ((equity - account) / (targetEquity - account)) * 100));
  const targetReached = equity >= targetEquity;
  const maxBreached = equity < maxLossFloor;
  const dailyBreached = equity < dailyFloor;
  const onePercent = account / 100;

  return (
    <div className="space-y-5">
      <Link to="/tools" className="inline-flex items-center gap-1 text-[11px] text-text-secondary hover:text-gold">
        <ArrowLeft size={12} /> All tools
      </Link>
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Prop-firm buffer</p>
        <h1 className="text-2xl font-bold text-text-primary">Target, max loss and daily buffer</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          A plain arithmetic check against your own challenge rules. Every firm defines the starting balance and daily
          reset differently, so the labels below say exactly which base each figure uses.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,420px)_1fr]">
        <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-5" aria-label="Prop-firm inputs">
          <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-text-primary">
            <ShieldCheck size={14} className="text-gold" /> Challenge inputs
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
              Starting balance
              <input
                type="number"
                min={0}
                step={1000}
                value={account}
                onChange={(event) => setAccount(Number(event.target.value))}
                className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary price-font focus:border-gold focus:outline-none"
              />
            </label>
            <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
              Current equity
              <input
                type="number"
                min={0}
                step={100}
                value={equity}
                onChange={(event) => setEquity(Number(event.target.value))}
                className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary price-font focus:border-gold focus:outline-none"
              />
            </label>
            <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
              Profit target (%)
              <input
                type="number"
                min={0}
                step={0.5}
                value={targetPercent}
                onChange={(event) => setTargetPercent(Number(event.target.value))}
                className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary price-font focus:border-gold focus:outline-none"
              />
            </label>
            <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
              Max loss (% of start)
              <input
                type="number"
                min={0}
                step={0.5}
                value={maxLossPercent}
                onChange={(event) => setMaxLossPercent(Number(event.target.value))}
                className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary price-font focus:border-gold focus:outline-none"
              />
            </label>
            <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
              Daily loss (% of equity)
              <input
                type="number"
                min={0}
                step={0.5}
                value={dailyLossPercent}
                onChange={(event) => setDailyLossPercent(Number(event.target.value))}
                className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs normal-case tracking-normal text-text-primary price-font focus:border-gold focus:outline-none"
              />
            </label>
            <div className="flex items-end">
              <div className="w-full rounded-lg border border-border-subtle bg-bg-elevated/30 p-2 text-[10px] text-text-muted">
                1% of start = <span className="price-font text-text-primary">{money(onePercent)}</span>
              </div>
            </div>
          </div>
          <p className="mt-4 border-t border-border-subtle pt-3 text-[10px] leading-relaxed text-text-muted">
            The daily floor here is calculated from current equity, not from yesterday's closing balance. If your firm
            resets daily loss from the prior day's balance, replace current equity with that balance before reading the
            daily buffer.
          </p>
        </section>

        <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-5" aria-live="polite" aria-label="Prop-firm result">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gold">Status</h2>
            <Badge variant={targetReached ? 'bull' : maxBreached || dailyBreached ? 'bear' : 'neutral'}>
              {targetReached ? 'Target reached' : maxBreached ? 'Max loss breached' : dailyBreached ? 'Daily loss breached' : 'In progress'}
            </Badge>
          </div>

          {valid ? (
            <>
              <div className="mt-4 rounded-xl border border-border-subtle bg-bg-elevated/30 p-4">
                <div className="flex items-center justify-between text-[10px] text-text-muted">
                  <span>Profit progress</span>
                  <span className="price-font">{progress.toFixed(1)}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-bg-primary">
                  <div className="h-full rounded-full bg-gold" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-2 text-[11px] text-text-secondary">
                  {targetReached ? 'Target equity reached on this arithmetic.' : `${money(targetRemaining)} to the ${money(targetEquity)} target.`}
                </p>
              </div>

              <div className="mt-3">
                <InfoGrid
                  items={[
                    { label: 'Profit target', value: money(targetEquity), variant: 'gold' },
                    { label: 'Max-loss floor', value: money(maxLossFloor), variant: maxBreached ? 'bear' : 'neutral' },
                    { label: 'Daily-loss floor', value: money(dailyFloor), variant: dailyBreached ? 'bear' : 'neutral' },
                    { label: 'Buffer to max loss', value: money(maxLossBuffer), variant: maxLossBuffer <= 0 ? 'bear' : 'bull' },
                    { label: 'Buffer to daily floor', value: money(dailyBuffer), variant: dailyBuffer <= 0 ? 'bear' : 'bull' },
                    { label: 'Target remaining', value: money(targetRemaining), variant: 'info' },
                  ]}
                />
              </div>

              <div className="mt-4 space-y-2">
                {(maxBreached || dailyBreached || targetReached) && (
                  <div className={`flex items-start gap-2 rounded-lg border p-3 text-[11px] ${targetReached ? 'border-bull/20 bg-bull/5 text-bull' : 'border-bear/20 bg-bear/5 text-bear'}`}>
                    {targetReached ? <CheckCircle2 size={14} className="mt-0.5 shrink-0" /> : <AlertTriangle size={14} className="mt-0.5 shrink-0" />}
                    <p>
                      {targetReached
                        ? 'The target is reached. Withdrawal rules and minimum trading days are set by your firm, not this calculator.'
                        : 'A limit is breached on these assumptions. Stop and check the firm dashboard before any further trade.'}
                    </p>
                  </div>
                )}
                <BulletPoint variant="warning">
                  Firms may use balance instead of equity, include or exclude open P/L, and reset the daily limit at a
                  different time. This page cannot enforce a challenge rule.
                </BulletPoint>
              </div>
            </>
          ) : (
            <BulletPoint variant="warning">
              Enter a positive starting balance, current equity and all three percentages to see the buffers.
            </BulletPoint>
          )}
        </section>
      </div>
    </div>
  );
}
