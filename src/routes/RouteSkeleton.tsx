import { SkeletonBlock, SkeletonLine } from '../components/Skeleton';

/** Shown while a lazy route chunk is fetched. Mirrors the page column. */
export function RouteSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading page">
      <div className="space-y-2">
        <SkeletonLine width="w-24" />
        <SkeletonBlock height="h-8" />
        <SkeletonLine width="w-2/3" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <SkeletonBlock key={index} height="h-24" />
        ))}
      </div>
      <SkeletonBlock height="h-64" />
      <span className="sr-only">Loading page…</span>
    </div>
  );
}
