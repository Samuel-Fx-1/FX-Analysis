import { useEffect, useState } from 'react';
import { Calculator, Copy, Printer, Target } from 'lucide-react';
import { InstrumentPicker } from '../components/tools/InstrumentPicker';

import { useMarketData } from '../hooks/useMarketData';
import { formatPrice } from '../lib/market/format';
import { requireInstrument } from '../lib/market/instruments';

import { pipValuePerLot, positionSize } from '../lib/market/pips';
import { useWorkspace } from '../routes/workspace';

const STORAGE_KEY = 'profx.strategy.plan';

interface Plan {
  market: string;
  timeframe: string;
  biasRule: string;
  entryTrigger: string;
  stopLoss: string;
  target: string;
  riskPercent: number;
  checklist: string;
  notes: string;
  step: number;
}

const DEFAULT_PLAN: Plan = {
  market: 'EUR/USD',
  timeframe: '4h',
  biasRule: '',
  entryTrigger: '',
  stopLoss: '',
  target: '',
  riskPercent: 1,
  checklist: '',
  notes: '',
  step: 1,
};

const STEPS = [
  { n: 1, title: 'Choose market and timeframe', help: 'Pick one market and one timeframe you can follow consistently.' },
  { n: 2, title: 'Define your bias rule', help: 'How do you decide if the market is up, down or flat? (e.g. price above 20 EMA on 4H).' },
  { n: 3, title: 'Define your entry trigger', help: 'What exact event puts you in a trade? (e.g. break and retest of a level with confirmation).' },
  { n: 4, title: 'Set stop-loss and target (ATR-based)', help: 'Where is the trade wrong? Where is the realistic target? Use ATR and nearby structure.' },
  { n: 5, title: 'Set risk per trade', help: 'How much of the account can one trade lose? Keep it small and fixed.' },
  { n: 6, title: 'Test and journal', help: 'Write the rules, test on history, then log every trade and review.' },
];

function money(value: number): string {
  return '$' + value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function StrategyPage() {
  const { lastPair, rememberPair } = useWorkspace();
  const [plan, setPlan] = useState<Plan>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...DEFAULT_PLAN, ...JSON.parse(raw) };
    } catch { /* ignore */ }
    return { ...DEFAULT_PLAN, market: lastPair };
  });

  // calculators
  const [calcSymbol, setCalcSymbol] = useState(plan.market || lastPair);
  const [balance, setBalance] = useState(10000);
  const [riskPercent, setRiskPercent] = useState(plan.riskPercent || 1);
  const [stopPips, setStopPips] = useState(20);
  const [entry, setEntry] = useState('');
  const [exit, setExit] = useState('');
  const [lots, setLots] = useState(1);
  const [direction, setDirection] = useState<'long' | 'short'>('long');
  const [rrStop, setRrStop] = useState(20);
  const [rrTarget, setRrTarget] = useState(40);

  const { snapshot } = useMarketData();
  const instrument = requireInstrument(calcSymbol);
  const quote = snapshot.quotes.find((q) => q.symbol === calcSymbol);
  const price = quote?.price ?? null;
  const pipValue = price === null ? null : pipValuePerLot(instrument, price, snapshot.quotes);
  const sizing = pipValue === null ? null : positionSize({ balance, riskPercent, stopPips, pipValue, lotStep: 0.01, contractSize: instrument.contractSize });

  const entryN = Number.parseFloat(entry);
  const exitN = Number.parseFloat(exit);
  const hasPrices = Number.isFinite(entryN) && Number.isFinite(exitN) && entryN > 0 && exitN > 0;
  const pips = hasPrices ? ((exitN - entryN) / instrument.pipSize) * (direction === 'long' ? 1 : -1) : null;
  const pnl = pips !== null && pipValue !== null ? pips * pipValue * lots : null;

  useEffect(() => { document.title = 'Strategy · ProFX Analysis'; }, []);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(plan)); } catch { /* ignore */ }
  }, [plan]);

  function update<K extends keyof Plan>(key: K, value: Plan[K]) {
    setPlan((p) => ({ ...p, [key]: value }));
  }

  function changeInstrument(next: string) {
    setCalcSymbol(next);
    rememberPair(next);
    update('market', next);
  }

  function copyPlan() {
    const text = [
      `My Trading Plan`,
      `Market: ${plan.market}  Timeframe: ${plan.timeframe}`,
      `Bias rule: ${plan.biasRule}`,
      `Entry trigger: ${plan.entryTrigger}`,
      `Stop-loss: ${plan.stopLoss}`,
      `Target: ${plan.target}`,
      `Risk per trade: ${plan.riskPercent}%`,
      `Checklist: ${plan.checklist}`,
      `Notes: ${plan.notes}`,
    ].join('\n');
    navigator.clipboard?.writeText(text);
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Strategy</p>
        <h1 className="text-2xl font-bold text-text-primary">Build your own trading plan</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          A guided 6-step builder. Write your rules, size your risk, then test and journal. Saved in your browser.
          Example values are illustrative only, not recommendations.
        </p>
      </header>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-5" aria-label="Strategy steps">
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n}>
              <button
                type="button"
                onClick={() => update('step', s.n)}
                className={`w-full rounded-xl border p-3 text-left transition ${plan.step === s.n ? 'border-gold bg-gold/10' : 'border-border-subtle bg-bg-elevated/30 hover:border-gold/40'}`}
                aria-current={plan.step === s.n}
              >
                <div className="flex items-center gap-2">
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${plan.step === s.n ? 'bg-gold text-black' : 'bg-bg-card text-text-muted'}`}>{s.n}</span>
                  <span className="text-xs font-semibold text-text-primary">{s.title}</span>
                </div>
                <p className="mt-1 text-[10px] text-text-secondary">{s.help}</p>
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-bg-elevated">
          <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${(plan.step / 6) * 100}%` }} />
        </div>
        <p className="mt-1 text-[10px] text-text-muted">Step {plan.step} of 6</p>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-border-subtle bg-bg-card/60 p-5">
          <h2 className="text-sm font-bold text-text-primary">Your plan</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
              Market
              <InstrumentPicker value={calcSymbol} onChange={changeInstrument} />
            </div>
            <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
              Timeframe
              <select value={plan.timeframe} onChange={(e) => update('timeframe', e.target.value)} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none">
                <option value="15m">15m</option>
                <option value="1h">1h</option>
                <option value="4h">4h</option>
                <option value="1d">1d</option>
              </select>
            </label>
          </div>
          <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
            Bias rule
            <textarea value={plan.biasRule} onChange={(e) => update('biasRule', e.target.value)} rows={2} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" />
          </label>
          <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
            Entry trigger
            <textarea value={plan.entryTrigger} onChange={(e) => update('entryTrigger', e.target.value)} rows={2} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" />
          </label>
          <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
            Stop-loss (rule)
            <input value={plan.stopLoss} onChange={(e) => update('stopLoss', e.target.value)} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" placeholder="e.g. below last swing low / 1.5x ATR" />
          </label>
          <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
            Target (rule)
            <input value={plan.target} onChange={(e) => update('target', e.target.value)} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" placeholder="e.g. next resistance / 2x ATR" />
          </label>
          <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
            Risk per trade (%)
            <input type="number" min={0} max={100} step={0.1} value={plan.riskPercent} onChange={(e) => update('riskPercent', Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" />
          </label>
          <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
            Pre-trade checklist
            <textarea value={plan.checklist} onChange={(e) => update('checklist', e.target.value)} rows={3} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" placeholder="One item per line" />
          </label>
          <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
            Notes / journal
            <textarea value={plan.notes} onChange={(e) => update('notes', e.target.value)} rows={3} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" />
          </label>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" onClick={copyPlan} className="inline-flex items-center gap-1 rounded-lg bg-gold/15 px-3 py-1.5 text-[11px] font-semibold text-gold hover:bg-gold/25">
              <Copy size={12} /> Copy plan
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-3 py-1.5 text-[11px] font-semibold text-text-secondary hover:border-gold/40 hover:text-gold">
              <Printer size={12} /> Print
            </button>
          </div>
        </div>

        <div className="space-y-5">
          {/* Position size calculator */}
          <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-5" aria-label="Position size calculator">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-text-primary"><Calculator size={14} className="text-gold" /> Position size</h2>
            <div className="space-y-3">
              <InstrumentPicker value={calcSymbol} onChange={changeInstrument} />
              <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
                Account balance (USD)
                <input type="number" min={0} step={100} value={balance} onChange={(e) => setBalance(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" />
              </label>
              <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
                Risk %
                <input type="number" min={0} max={100} step={0.1} value={riskPercent} onChange={(e) => setRiskPercent(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" />
              </label>
              <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
                Stop distance (pips)
                <input type="number" min={0} step={0.1} value={stopPips} onChange={(e) => setStopPips(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" />
              </label>
            </div>
            <div className="mt-4 rounded-xl border border-gold/20 bg-gold/5 p-4">
              {sizing ? (
                <>
                  <div className="text-[10px] uppercase tracking-wider text-text-muted">Position size</div>
                  <div className="price-font mt-1 text-3xl font-bold text-gold">{sizing.lots.toFixed(2)} <span className="text-base">lots</span></div>
                  <p className="mt-1 text-[11px] text-text-secondary">{sizing.units.toLocaleString()} units · {money(sizing.riskAmount)} at risk · {money(sizing.perPip)}/pip</p>
                </>
              ) : (
                <p className="text-[11px] text-text-muted">{price === null ? 'Waiting for quote…' : 'Cannot compute (missing conversion quote).'}</p>
              )}
            </div>
            <p className="mt-2 text-[10px] text-text-muted">Formula: (balance × risk%) ÷ (stop pips × USD pip value per lot), rounded down to 0.01 lot. Results are for education.</p>
          </section>

          {/* Pip value / P/L calculator */}
          <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-5" aria-label="Pip value and P/L">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-text-primary"><Target size={14} className="text-gold" /> Pip value &amp; P/L</h2>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
                  Lots
                  <input type="number" min={0} step={0.01} value={lots} onChange={(e) => setLots(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" />
                </label>
                <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
                  Direction
                  <select value={direction} onChange={(e) => setDirection(e.target.value as 'long' | 'short')} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none">
                    <option value="long">Long</option>
                    <option value="short">Short</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
                  Entry
                  <input type="number" step="any" value={entry} onChange={(e) => setEntry(e.target.value)} placeholder={price === null ? '—' : formatPrice(price, instrument.precision)} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" />
                </label>
                <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
                  Exit
                  <input type="number" step="any" value={exit} onChange={(e) => setExit(e.target.value)} placeholder={price === null ? '—' : formatPrice(price, instrument.precision)} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" />
                </label>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-border-subtle bg-bg-elevated/30 p-4">
              {pipValue !== null ? (
                <>
                  <div className="text-[10px] uppercase tracking-wider text-text-muted">Pip value per lot</div>
                  <div className="price-font mt-1 text-2xl font-bold text-text-primary">{money(pipValue)}</div>
                  {pips !== null && pnl !== null ? (
                    <div className={`price-font mt-2 text-lg font-bold ${pnl >= 0 ? 'text-bull' : 'text-bear'}`}>
                      {pips >= 0 ? '+' : ''}{pips.toFixed(1)} pips · {money(pnl)}
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] text-text-muted">Enter entry and exit to see P/L.</p>
                  )}
                </>
              ) : (
                <p className="text-[11px] text-text-muted">Waiting for quote…</p>
              )}
            </div>
            <p className="mt-2 text-[10px] text-text-muted">Excludes spread, commission, swaps and slippage. For education only.</p>
          </section>

          <section className="rounded-2xl border border-border-subtle bg-bg-card/60 p-5" aria-label="Risk-reward calculator">
            <h2 className="mb-3 text-sm font-bold text-text-primary">Risk-reward</h2>
            <p className="mb-3 text-[11px] text-text-secondary">Compare your stop distance to your target distance. A common research target is 1:2 or better, but it depends on win rate.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
                Stop distance (pips)
                <input type="number" min={0} step={0.1} value={rrStop} onChange={(e) => setRrStop(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" />
              </label>
              <label className="block text-[10px] font-medium uppercase tracking-wider text-text-muted">
                Target distance (pips)
                <input type="number" min={0} step={0.1} value={rrTarget} onChange={(e) => setRrTarget(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs text-text-primary focus:border-gold focus:outline-none" />
              </label>
            </div>
            <div className="mt-3 rounded-xl border border-gold/20 bg-gold/5 p-4">
              {rrStop > 0 && rrTarget > 0 ? (
                <>
                  <div className="text-[10px] uppercase tracking-wider text-text-muted">Risk : Reward</div>
                  <div className="price-font mt-1 text-2xl font-bold text-gold">1 : {(rrTarget / rrStop).toFixed(2)}</div>
                  <p className="mt-1 text-[11px] text-text-secondary">Risk {rrStop} pips to make {rrTarget} pips.</p>
                </>
              ) : (
                <p className="text-[11px] text-text-muted">Enter both distances to see the ratio.</p>
              )}
            </div>
            <p className="mt-2 text-[10px] text-text-muted">For education only. Record both in your journal.</p>
          </section>
        </div>
      </section>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/40 p-4">
        <p className="text-[10px] text-text-secondary">
          ProFX is education and research only, not financial advice. Trading carries a high risk of loss. Only risk money you can afford to lose.
        </p>
      </section>
    </div>
  );
}