import { jsPDF } from 'jspdf';
import type { AnalysisReport } from './analysis/engine';
import type { TechnicalAnalysis } from '../types/indicators';
import type { Instrument } from '../types/market';
import { formatPrice } from './market/format';

export interface AnalysisPdfInput {
  report: AnalysisReport;
  instrument: Instrument;
  analysis: TechnicalAnalysis;
  sourceLabel: string;
}

function money(value: number | null, instrument: Instrument): string {
  return value === null ? '—' : formatPrice(value, instrument.precision);
}

/** Builds a text PDF containing only computed values and their reasons. */
export function exportAnalysisPdf({ report, instrument, analysis, sourceLabel }: AnalysisPdfInput): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 48;
  const width = doc.internal.pageSize.getWidth();
  let y = margin;

  const line = (text: string, size = 10, gap = 15) => {
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(text, width - margin * 2);
    if (y + lines.length * gap > doc.internal.pageSize.getHeight() - margin) {
      doc.addPage();
      y = margin;
    }
    doc.text(lines, margin, y);
    y += lines.length * gap;
  };

  doc.setFontSize(18);
  doc.text(`${report.label} — Rule-based analysis`, margin, y);
  y += 24;

  line(`Generated ${report.generatedAt} · Source: ${sourceLabel} · Mode: ${report.mode === 'live' ? 'Live data' : 'Sample data'}`, 9, 13);
  line(`Price ${money(report.close, instrument)} · Bias ${report.bias.toUpperCase()} · Score ${report.score}/100 · Confidence ${report.confidence}%`, 11);
  y += 6;

  line('Why this score', 13);
  for (const item of report.contributions) {
    line(`• ${item.label}: ${item.points > 0 ? '+' : ''}${item.points.toFixed(1)} / ${item.max} — ${item.reason}`, 9, 13);
  }
  y += 6;

  line('Trade plan (ATR + swing levels)', 13);
  if (report.plan) {
    const plan = report.plan;
    line(
      `${plan.direction.toUpperCase()} entry ${money(plan.entryLow, instrument)}–${money(plan.entryHigh, instrument)} · stop ${money(plan.stop, instrument)} (${plan.stopPips} ${instrument.pipLabel}s)`,
      10,
      14,
    );
    line(
      `Targets ${money(plan.target1, instrument)} (${plan.target1Pips} ${instrument.pipLabel}s, ${plan.riskReward1}R) and ${money(plan.target2, instrument)} (${plan.target2Pips} ${instrument.pipLabel}s, ${plan.riskReward2}R)`,
      10,
      14,
    );
  } else {
    line('No plan: ATR or candle history insufficient.', 10, 14);
  }
  y += 6;

  line('Scenario model scores (rule weights, not probabilities)', 13);
  for (const scenario of report.scenarios) {
    line(`${scenario.modelScore}/100 ${scenario.label} — ${scenario.condition} Invalidation: ${scenario.invalidation}`, 9, 13);
  }
  y += 6;

  line('Indicators', 13);
  line(
    `EMA 9/21/50/200: ${money(analysis.ema.e9, instrument)} / ${money(analysis.ema.e21, instrument)} / ${money(analysis.ema.e50, instrument)} / ${money(analysis.ema.e200, instrument)}`,
    9,
    13,
  );
  line(
    `RSI ${analysis.rsi14 === null ? '—' : analysis.rsi14.toFixed(1)} · ATR ${money(analysis.atr14, instrument)} · BB ${money(analysis.bollinger.lower, instrument)}–${money(analysis.bollinger.upper, instrument)}`,
    9,
    13,
  );
  line(
    `Fib swing ${analysis.fibonacci ? `${money(analysis.fibonacci.swingLow.price, instrument)} → ${money(analysis.fibonacci.swingHigh.price, instrument)}` : '—'}`,
    9,
    13,
  );
  y += 10;

  line('Educational analysis only — not financial advice. Past performance does not guarantee future results.', 8, 12);

  doc.save(`${report.symbol.replace('/', '-')}-analysis-${new Date().toISOString().slice(0, 10)}.pdf`);
}
