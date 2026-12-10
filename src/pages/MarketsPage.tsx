import { useEffect, useMemo } from 'react';
import { Activity, BarChart3, Globe2 } from 'lucide-react';
import { useCandles } from '../hooks/useCandles';
import { useMarketData } from '../hooks/useMarketData';
import { correlationMatrix } from '../lib/market/correlation';
import { formatAsOf } from '../lib/market/format';
import { requireInstrument } from '../lib/market/instruments';
import { currencyStrength } from '../lib/market/strength';
import { forexTableConfig } from '../lib/market/tradingview';
import { TradingViewWidget } from '../components/tradingview/TradingViewWidget';
import { Badge, BulletPoint } from '../components/ui';
import { SkeletonLine } from '../components/Skeleton';

const CORRELATION_SYMBOLS = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'XAU/USD'] as const;

function strengthTone(score: number): string {
  if (score > 0.05) return 'text-bull';
  if (score < -0.05) return 'text-bear';
  return 'text-text-secondary';
}

export default function MarketsPage() {
  const { snapshot, isLive } = useMarketData();
  const eur = useCandles(CORRELATION_SYMBOLS[0], '4h');
  const gbp = useCandles(CORRELATION_SYMBOLS[1], '4h');
  const jpy = useCandles(CORRELATION_SYMBOLS[2], '4h');
  const xau = useCandles(CORRELATION_SYMBOLS[3], '4h');

  useEffect(() => {
    document.title = 'Markets · ProFX Analysis';
  }, []);

  const strength = useMemo(() => currencyStrength(snapshot.quotes), [snapshot.quotes]);
  const maxStrength = Math.max(0.1, ...strength.map((item) => Math.abs(item.score)));

  const correlations = useMemo(
    () => correlationMatrix([eur.series, gbp.series, jpy.series, xau.series]),
    [eur.series, gbp.series, jpy.series, xau.series],
  );

  const forexConfig = useMemo(() => forexTableConfig(requireInstrument('EUR/USD')), []);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">Markets</p>
        <h1 className="text-2xl font-bold text-text-primary">Heat map, strength and correlations</h1>
        <p className="max-w-3xl text-sm text-text-secondary">
          The heat map is TradingView's official widget. Strength and correlation are computed here from the quotes and
          candles already loaded in your browser, with the window stated under each panel.
        </p>
      </header>

      <section className="rounded-2xl border border-border-subtle bg-bg-card/50 p-4 sm:p-5" aria-labelledby="heatmap-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="heatmap-heading" className="flex items-center gap-2 text-sm font-bold text-text-primary">
              <Globe2 size={15} /> Heat map & cross rates
            </h2>
            <p className="text-[11px] text-text-secondary">Seven-currency daily-change matrix. Hover a cell for the cross rate.</p>
          </div>
          <Badge variant="gold">TradingView</Badge>
        </div>
        <TradingViewWidget
          widgetType="forex-table"
          config={forexConfig}
          label="Forex heat map and cross rates"
          height={460}
          className="rounded-lg border border-border-subtle bg-bg-primary/40"
        />
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-border-subtle bg-bg-card/50 p-4 sm:p-5" aria-labelledby="strength-heading">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 id="strength-heading" className="flex items-center gap-2 text-sm font-bold text-text-primary">
                <BarChart3 size={15} /> Currency strength
              </h2>
              <p className="text-[11px] text-text-secondary">Average signed 1-day change of the loaded pairs.</p>
            </div>
            <span className={`text-[10px] ${isLive ? 'text-info' : 'text-gold'}`}>{isLive ? 'Live' : 'Sample'}</span>
          </div>

          {strength.length > 0 ? (
            <ul className="space-y-2.5">
              {strength.map((item) => {
                const width = Math.max(4, Math.round((Math.abs(item.score) / maxStrength) * 100));
                return (
                  <li key={item.currency}>
                    <div className="mb-1 flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-text-primary">{item.currency}</span>
                      <span className={`price-font ${strengthTone(item.score)}`}>
                        {item.score >= 0 ? '+' : ''}{item.score.toFixed(2)}% · {item.samples} pair{item.samples === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-bg-elevated">
                      <div
                        className={`h-full rounded-full ${item.score >= 0 ? 'bg-bull' : 'bg-bear'}`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="space-y-2"><SkeletonLine /><SkeletonLine width="w-2/3" /></div>
          )}

          <p className="mt-4 text-[10px] leading-relaxed text-text-muted">
            This is a relative read of the pairs in your watchlist, not a dollar index or a complete FX flow model. A
            currency with more loaded pairs has its average, not its sum, displayed.
          </p>
        </section>

        <section className="rounded-2xl border border-border-subtle bg-bg-card/50 p-4 sm:p-5" aria-labelledby="correlation-heading">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 id="correlation-heading" className="flex items-center gap-2 text-sm font-bold text-text-primary">
                <Activity size={15} /> Correlation matrix
              </h2>
              <p className="text-[11px] text-text-secondary">Pearson correlation of 4H log returns on shared timestamps.</p>
            </div>
            <Badge variant={correlations.live ? 'info' : 'gold'}>{correlations.live ? 'Live' : 'Sample'}</Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[10px]">
              <caption className="sr-only">Correlation of EUR/USD, GBP/USD, USD/JPY and XAU/USD over the common 4H window</caption>
              <thead>
                <tr>
                  <th scope="col" className="p-1.5 text-left text-text-muted">Pair</th>
                  {CORRELATION_SYMBOLS.map((symbol) => (
                    <th key={symbol} scope="col" className="p-1.5 text-right font-mono text-text-muted">{symbol.split('/')[0]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {correlations.matrix.map((row, rowIndex) => (
                  <tr key={CORRELATION_SYMBOLS[rowIndex]} className="border-t border-border-subtle">
                    <th scope="row" className="p-1.5 text-left font-mono text-text-secondary">{CORRELATION_SYMBOLS[rowIndex]}</th>
                    {row.map((value, columnIndex) => (
                      <td
                        key={CORRELATION_SYMBOLS[columnIndex]}
                        className={`p-1.5 text-right font-mono ${value >= 0.15 ? 'text-bull' : value <= -0.15 ? 'text-bear' : 'text-text-secondary'}`}
                        style={{ backgroundColor: value > 0 ? `rgba(16, 185, 129, ${Math.abs(value) * 0.16})` : value < 0 ? `rgba(239, 68, 68, ${Math.abs(value) * 0.16})` : undefined }}
                      >
                        {value.toFixed(2)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-[10px] text-text-muted">
            {correlations.samples} shared 4H returns · latest candle {correlations.asOf ? formatAsOf(correlations.asOf) : '—'}
          </p>
          <BulletPoint variant="warning">
            Correlation is unstable and can flip during stress. It does not remove risk.
          </BulletPoint>
        </section>
      </div>
    </div>
  );
}
