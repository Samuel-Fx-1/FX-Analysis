import type { ScoreContribution } from '../../lib/analysis/engine';

export function ScoreBreakdown({ contributions }: { contributions: ScoreContribution[] }) {
  return (
    <div className="space-y-2.5">
      {contributions.map((item) => {
        const positive = item.points >= 0;
        const width = Math.min(100, (Math.abs(item.points) / item.max) * 100);

        return (
          <div key={item.key} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium text-text-secondary">{item.label}</span>
              <span className={`font-mono font-semibold ${positive ? 'text-bull' : 'text-bear'}`}>
                {positive ? '+' : ''}
                {item.points.toFixed(1)} / {item.max}
              </span>
            </div>
            <div className="h-1.5 bg-bg-elevated rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${positive ? 'bg-bull' : 'bg-bear'}`}
                style={{ width: `${width}%` }}
              />
            </div>
            <p className="text-[10px] text-text-muted leading-snug">{item.reason}</p>
          </div>
        );
      })}
    </div>
  );
}
