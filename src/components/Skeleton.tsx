export function SkeletonLine({ width = 'w-full' }: { width?: string }) {
  return <div className={`h-3 rounded bg-bg-elevated/80 animate-pulse ${width}`} />;
}

export function SkeletonBlock({ height = 'h-28' }: { height?: string }) {
  return <div className={`w-full rounded-xl bg-bg-elevated/60 animate-pulse ${height}`} />;
}

/** Section-level loading state used while live candles are fetched. */
export function SectionSkeleton({ rows = 4, label }: { rows?: number; label: string }) {
  return (
    <div className="space-y-3" role="status" aria-label={`${label} loading`}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="bg-bg-elevated/40 rounded-lg p-3 border border-border-subtle space-y-2">
            <SkeletonLine width="w-2/3" />
            <SkeletonLine width="w-1/2" />
          </div>
        ))}
      </div>
      {Array.from({ length: rows }).map((_, index) => (
        <SkeletonLine key={index} width={index % 2 === 0 ? 'w-full' : 'w-5/6'} />
      ))}
      <span className="sr-only">Loading {label}…</span>
    </div>
  );
}
