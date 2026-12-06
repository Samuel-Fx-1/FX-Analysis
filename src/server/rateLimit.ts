export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  /** Requests left in the current window. */
  remaining: number;
  /** Unix time (seconds) at which the window resets. */
  resetAt: number;
  /** Whole seconds a blocked client should wait. */
  retryAfter: number;
}

export interface RateLimiter {
  consume(clientId: string): RateLimitDecision;
  /** Exposed for tests and operational checks. */
  size(): number;
}

export interface RateLimiterOptions {
  limit: number;
  windowMs?: number;
  now?: () => number;
  /** Hard cap on tracked clients so a spoofed-IP flood cannot grow memory. */
  maxClients?: number;
}

/**
 * Fixed-window limiter held in module memory. Serverless instances do not
 * share memory, so this caps abuse per instance rather than globally; pair it
 * with the response cache and a platform-level rule when traffic grows.
 */
export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const limit = Math.max(1, Math.floor(options.limit));
  const windowMs = Math.max(1_000, options.windowMs ?? 60_000);
  const now = options.now ?? (() => Date.now());
  const maxClients = Math.max(100, options.maxClients ?? 5_000);
  const buckets = new Map<string, { count: number; resetAt: number }>();

  function prune(current: number) {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= current) buckets.delete(key);
    }
    while (buckets.size > maxClients) {
      const oldest = buckets.keys().next();
      if (oldest.done) break;
      buckets.delete(oldest.value);
    }
  }

  return {
    consume(clientId) {
      const current = now();
      let bucket = buckets.get(clientId);
      if (!bucket || bucket.resetAt <= current) {
        bucket = { count: 0, resetAt: current + windowMs };
        buckets.set(clientId, bucket);
      }

      bucket.count += 1;
      const allowed = bucket.count <= limit;
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - current) / 1000));

      if (buckets.size > maxClients) prune(current);

      return {
        allowed,
        limit,
        remaining: Math.max(0, limit - bucket.count),
        resetAt: Math.ceil(bucket.resetAt / 1000),
        retryAfter,
      };
    },
    size: () => buckets.size,
  };
}
