import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, NotebookPen, Star } from 'lucide-react';
import type { SymbolAnalysis } from '../../hooks/useSymbolAnalysis';
import { formatPrice } from '../../lib/market/format';
import type { Instrument } from '../../types/market';
import { Badge, BulletPoint, Divider, SectionCard, SubSection } from '../ui';
import { SectionSkeleton } from '../Skeleton';

export function Verdict({ data, instrument }: { data: SymbolAnalysis; instrument: Instrument }) {
  const report = data.report;
  const analysis = data.primary;
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  /**
   * jsPDF (~620 kB with html2canvas/dompurify) is fetched on demand so it never
   * delays first paint. A failed chunk load must not leave the button spinning.
   */
  async function handleExport() {
    if (!report || !analysis || exporting) return;
    setExporting(true);
    setExportError(null);
    try {
      const { exportAnalysisPdf } = await import('../../lib/pdf');
      exportAnalysisPdf({
        report,
        instrument,
        analysis,
        sourceLabel:
          report.mode === 'live'
            ? `Twelve Data (${data.states['4h'].series.meta.asOf})`
            : `Sample data (${data.states['4h'].series.meta.asOf})`,
      });
    } catch {
      setExportError('The PDF module could not be loaded. Check your connection and try again.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <SectionCard
      id="verdict"
      number="10"
      title="Verdict & Export"
      subtitle="Rule summary, audit trail and a portable PDF"
      icon={<Star size={18} />}
      accent="gold"
    >
      {!report || !analysis ? (
        <SectionSkeleton label="verdict" />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={report.bias === 'bullish' ? 'bull' : report.bias === 'bearish' ? 'bear' : 'neutral'}>
              {report.bias.toUpperCase()}
            </Badge>
            <Badge variant={report.mode === 'live' ? 'info' : 'gold'}>{report.mode === 'live' ? 'LIVE' : 'SAMPLE'}</Badge>
            <span className="text-[10px] text-text-muted font-mono">
              {instrument.label} · {formatPrice(report.close, instrument.precision)} · score {report.score > 0 ? '+' : ''}
              {report.score}
            </span>
          </div>

          <p className="text-sm text-text-secondary leading-relaxed">{report.summary}</p>

          <SubSection title="Rule checklist">
            <ul className="space-y-1.5">
              {report.contributions.map((item) => (
                <li key={item.key} className="flex items-start justify-between gap-3 text-[11px]">
                  <span className="text-text-secondary">{item.label}</span>
                  <span className={`font-mono shrink-0 ${item.points >= 0 ? 'text-bull' : 'text-bear'}`}>
                    {item.points > 0 ? '+' : ''}
                    {item.points.toFixed(1)}
                  </span>
                </li>
              ))}
            </ul>
          </SubSection>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleExport()}
              disabled={exporting}
              aria-busy={exporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold/15 text-gold text-xs font-semibold hover:bg-gold/25 disabled:cursor-wait disabled:opacity-60"
            >
              <Download size={13} /> {exporting ? 'Preparing PDF…' : 'Export analysis PDF'}
            </button>
            <span className="text-[10px] text-text-muted">
              The PDF contains only the computed values, rules and reasons shown on this page.
            </span>
            {exportError && (
              <p role="alert" className="basis-full text-[11px] text-bear">
                {exportError}
              </p>
            )}
          </div>

          <Divider />

          <div className="flex flex-col gap-2 rounded-lg border border-border-subtle bg-bg-elevated/30 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2">
              <NotebookPen size={15} className="mt-0.5 shrink-0 text-gold" />
              <p className="text-[11px] leading-relaxed text-text-secondary">
                Log this idea in the journal to track the R multiple later. Entries stay in this browser.
              </p>
            </div>
            <Link
              to="/journal"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-gold/15 px-3 py-1.5 text-[11px] font-semibold text-gold hover:bg-gold/25"
            >
              Open journal
            </Link>
          </div>

          <Divider />

          <div className="bg-bear/5 rounded-xl p-4 border border-bear/20">
            <h3 className="text-xs font-bold text-bear mb-1">Educational use only</h3>
            <p className="text-[11px] text-text-secondary leading-relaxed">
              This analysis is generated by deterministic rules from market data and is not financial advice. It does not
              know your account, risk tolerance or objectives. Sample values are clearly labelled; live values depend on
              the upstream provider and may be delayed. Never risk more than you can afford to lose.
            </p>
          </div>

          <BulletPoint>
            Alerts, watchlist and journal are stored locally in your browser and are never included in the PDF.
          </BulletPoint>
        </>
      )}
    </SectionCard>
  );
}
