import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calculator, Info, ShieldAlert } from 'lucide-react';
import { Badge, BulletPoint, InfoGrid } from '../components/ui';
import { expectancyR, journalStats, loadJournal, rMultiple } from '../lib/journal';

export default function TrackRecordPage() {
  const [entries] = useState(() => loadJournal());
  const stats = useMemo(() => journalStats(entries), [entries]);
  const expectancy = expectancyR(stats);
  const closed = useMemo(
    () =>
      entries
        .filter((entry) => rMultiple(entry) !== null)
        .slice()
        .sort((a, b) => (a.closedAt ?? a.openedAt).localeCompare(b.closedAt ?? b.openedAt))
        .slice(-8)
        .reverse(),
    [entries],
  );

  useEffect(() => {
    document.title = 'Track record · ProFX Analysis';
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', 'How ProFX Analysis reports performance, why it publishes no verified public equity curve, and how local journal R multiples are calculated.');
  }, []);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Track record</p>
        <h1 className="text-2xl font-bold text-text-primary">No borrowed legitimacy</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          ProFX does not publish a verified public equity curve or claim a win rate for its rules. The only record on this
          page is the journal you create in this browser, and it is labelled as such.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Badge variant="gold">Local journal only</Badge>
          <Badge variant={stats.closed > 0 ? 'info' : 'neutral'}>{stats.closed} closed trade{stats.closed === 1 ? '' : 's'}</Badge>
          <Badge variant="neutral">Not audited</Badge>
        </div>
      </header>

      <div className="rounded-xl border border-gold/20 bg-gold/5 p-4">
        <div className="flex items-start gap-2">
          <ShieldAlert size={15} className="mt-0.5 shrink-0 text-gold" />
          <p className="text-[11px] leading-relaxed text-text-secondary">
            There is no public performance record because the project has not run a verifiable, broker-connected track.
            A handful of screenshots would not change that. The journal below is self-reported, editable and stored only
            on this device.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/50 p-5" aria-labelledby="local-stats-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="local-stats-heading" className="text-sm font-bold text-text-primary">This browser’s journal</h2>
            <p className="text-[11px] text-text-secondary">Computed from localStorage at page load. Nothing is uploaded.</p>
          </div>
          <Link to="/journal" className="text-[11px] font-semibold text-gold hover:underline">Open journal →</Link>
        </div>

        {stats.closed > 0 ? (
          <>
            <InfoGrid
              items={[
                { label: 'Closed trades', value: stats.closed.toString(), variant: 'neutral' },
                { label: 'Win rate', value: stats.winRate === null ? '—' : `${stats.winRate.toFixed(1)}%`, variant: 'info' },
                { label: 'Total R', value: `${stats.totalR >= 0 ? '+' : ''}${stats.totalR.toFixed(2)}R`, variant: stats.totalR >= 0 ? 'bull' : 'bear' },
                { label: 'Average R', value: stats.avgR === null ? '—' : `${stats.avgR.toFixed(2)}R`, variant: 'neutral' },
                { label: 'Average win', value: stats.avgWin === null ? '—' : `${stats.avgWin.toFixed(2)}R`, variant: 'bull' },
                { label: 'Average loss', value: stats.avgLoss === null ? '—' : `-${stats.avgLoss.toFixed(2)}R`, variant: 'bear' },
                { label: 'Expectancy', value: expectancy === null ? '—' : `${expectancy >= 0 ? '+' : ''}${expectancy.toFixed(2)}R`, variant: (expectancy ?? 0) >= 0 ? 'bull' : 'bear' },
                { label: 'Open trades', value: stats.open.toString(), variant: 'neutral' },
              ]}
            />

            {closed.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-[11px]">
                  <caption className="pb-2 text-left text-[10px] text-text-muted">Most recent closed journal entries</caption>
                  <thead>
                    <tr className="border-b border-border-subtle text-[9px] uppercase tracking-wider text-text-muted">
                      <th scope="col" className="py-2 pr-3">Closed</th>
                      <th scope="col" className="py-2 pr-3">Symbol</th>
                      <th scope="col" className="py-2 pr-3">Direction</th>
                      <th scope="col" className="py-2 text-right">R</th>
                    </tr>
                  </thead>
                  <tbody>
                    {closed.map((entry) => {
                      const value = rMultiple(entry) ?? 0;
                      return (
                        <tr key={entry.id} className="border-b border-border-subtle/50">
                          <td className="py-2 pr-3 font-mono text-text-muted">{entry.closedAt ?? entry.openedAt}</td>
                          <td className="py-2 pr-3 text-text-primary">{entry.symbol}</td>
                          <td className={entry.direction === 'long' ? 'py-2 pr-3 text-bull' : 'py-2 pr-3 text-bear'}>{entry.direction}</td>
                          <td className={`py-2 text-right font-mono ${value >= 0 ? 'text-bull' : 'text-bear'}`}>{value >= 0 ? '+' : ''}{value.toFixed(2)}R</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <p className="mt-4 text-[10px] leading-relaxed text-text-muted">
              A positive expectancy on {stats.closed} closed trade{stats.closed === 1 ? '' : 's'} is a description of those
              trades, not evidence of an edge. Small samples are dominated by a few outcomes.
            </p>
          </>
        ) : (
          <div className="rounded-lg border border-border-subtle bg-bg-elevated/20 p-4">
            <p className="text-[11px] leading-relaxed text-text-secondary">
              No closed trades are stored in this browser yet. The journal computes R from the entry, stop and exit you
              enter; it does not import trades from a broker.
            </p>
            <Link to="/journal" className="mt-2 inline-block text-[11px] font-semibold text-gold hover:underline">Log a trade →</Link>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/50 p-5" aria-labelledby="method-heading">
        <h2 id="method-heading" className="flex items-center gap-2 text-sm font-bold text-text-primary">
          <Calculator size={15} className="text-gold" /> How this is calculated
        </h2>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-gold">1. R multiple</h3>
            <p className="text-[11px] leading-relaxed text-text-secondary">
              Risk = |entry − stop|. For a long, reward = exit − entry; for a short, reward = entry − exit. R = reward ÷
              risk. A trade with no exit is open and excluded from every statistic. A trade closed at breakeven counts as
              closed but is neither a win nor a loss.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-gold">2. Win rate</h3>
            <p className="text-[11px] leading-relaxed text-text-secondary">
              Wins ÷ closed trades × 100. Breakeven trades stay in the denominator, so they lower the win rate even though
              they do not create a loss. The journal does not exclude scratches to flatter the number.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-gold">3. Total and average R</h3>
            <p className="text-[11px] leading-relaxed text-text-secondary">
              Total R is the sum of every closed R. Average R divides that sum by the number of closed trades. R is not
              dollars: a 1R loss is the amount risked on that trade, whatever the position size.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-gold">4. Expectancy</h3>
            <p className="text-[11px] leading-relaxed text-text-secondary">
              Expectancy = win rate × average win − loss rate × average loss. It is descriptive of the sample, not an
              annualised return and not a forecast. The page reports the sample size beside it for a reason.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <BulletPoint variant="warning">
            There is no slippage, commission, swap or position-size adjustment in the journal. R measures price
            behaviour, not the dollar P/L on your account.
          </BulletPoint>
          <BulletPoint>
            Editable local storage is not an audit trail. Anyone can add, edit or delete a row; a screenshot of this page
            cannot verify anything.
          </BulletPoint>
        </div>
      </section>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/40 p-4">
        <h2 className="flex items-center gap-2 text-xs font-bold text-text-primary">
          <Info size={13} className="text-gold" /> Why no equity curve?
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-text-secondary">
          An equity curve needs a defined starting capital, position sizing, costs and a complete trade history. This
          journal does not capture those. Drawing one from R values would imply a portfolio that was never traded, so the
          page shows the distribution instead.
        </p>
        <Link to="/disclaimer" className="mt-2 inline-block text-[11px] font-semibold text-gold hover:underline">Risk disclaimer →</Link>
      </section>
    </div>
  );
}
