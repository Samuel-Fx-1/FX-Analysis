import { Calculator } from 'lucide-react';
import { SCENARIO_WEIGHTS as W } from '../../lib/analysis/engine';

/**
 * Plain-language audit trail for the rule score, the trade plan and the
 * scenario weights. Native <details> keeps it keyboard accessible without JS.
 */
export function MethodologyPanel() {
  return (
    <details className="group rounded-xl border border-border-subtle bg-bg-elevated/30">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-semibold text-text-secondary hover:text-text-primary [&::-webkit-details-marker]:hidden">
        <span className="inline-flex items-center gap-2">
          <Calculator size={14} className="text-gold" />
          How this is calculated
        </span>
        <span className="text-[10px] font-normal text-text-secondary group-open:hidden">Show</span>
        <span className="hidden text-[10px] font-normal text-text-secondary group-open:inline">Hide</span>
      </summary>

      <div className="space-y-3 border-t border-border-subtle px-4 py-3 text-[11px] leading-relaxed text-text-secondary">
        <div>
          <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">Inputs</h3>
          <p>
            Closed candles from the timeframe selector, either live from the configured provider or the labelled
            sample series. EMA, RSI, MACD, stochastic, ATR and swing detection are computed from that same series
            with fixed periods; no value is typed in by hand.
          </p>
        </div>

        <div>
          <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">Rule score</h3>
          <p>
            Seven rules (two trend filters, EMA stack, RSI, MACD, stochastic and market structure) each add or
            subtract points. The total is clamped to −100…+100. Bias is bullish at +20 or above, bearish at −20 or
            below, neutral in between. Confidence is the absolute score, not a chance of profit.
          </p>
        </div>

        <div>
          <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">Trade plan</h3>
          <p>
            The entry zone is the last close ± a fraction of ATR(14). The stop sits beyond the nearest swing and at
            least 1.4 ATR away; targets are 1.5R and 2.5R from the entry midpoint. Prices are rounded to the
            instrument's precision, so pip distances shown elsewhere are computed from the rounded prices.
          </p>
        </div>

        <div>
          <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">Scenario model scores</h3>
          <div className="rounded-lg bg-bg-primary/50 p-3 font-mono text-[10px] leading-relaxed text-text-secondary">
            <div>continuation = clamp({W.continuationBase} + {W.continuationPerPoint} × score, {W.continuationMin}–{W.continuationMax})</div>
            <div>counter = clamp({W.counterBase} + {W.counterPerPoint} × |score|, {W.counterMin}–{W.counterMax})</div>
            <div>range = 100 − continuation − counter</div>
          </div>
          <p className="mt-2">
            The two directional scores are capped at {W.directionalCeiling} combined, leaving the range case at
            least {100 - W.directionalCeiling} points. If no ATR plan exists, range takes 100.
          </p>
        </div>

        <div className="rounded-lg border border-warning/30 bg-warning/5 p-3">
          <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-warning">What this is not</h3>
          <p>
            These weights have not been backtested, so they are model scores rather than probabilities. A score of
            60 means the rule mix leans that way relative to the other cases; it does not mean the case happens 60%
            of the time. Nothing here is a forecast of returns.
          </p>
        </div>
      </div>
    </details>
  );
}
