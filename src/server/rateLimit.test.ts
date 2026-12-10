import { describe, expect, it } from 'vitest';
import { createRateLimiter } from './rateLimit.js';

describe('createRateLimiter', () => {
  it('allows a fixed number per window and reports the retry delay', () => {
    let now = 1_000_000;
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000, now: () => now });

    expect(limiter.consume('a')).toMatchObject({ allowed: true, remaining: 1 });
    expect(limiter.consume('a')).toMatchObject({ allowed: true, remaining: 0 });

    const blocked = limiter.consume('a');
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfter).toBe(60);

    now += 60_000;
    expect(limiter.consume('a')).toMatchObject({ allowed: true, remaining: 1 });
  });

  it('keeps clients independent', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now: () => 5_000 });
    expect(limiter.consume('a').allowed).toBe(true);
    expect(limiter.consume('a').allowed).toBe(false);
    expect(limiter.consume('b').allowed).toBe(true);
  });

  it('drops expired buckets instead of growing without bound', () => {
    let now = 0;
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000, now: () => now, maxClients: 100 });
    for (let index = 0; index < 150; index += 1) {
      limiter.consume(`client-${index}`);
    }
    expect(limiter.size()).toBeLessThanOrEqual(100);
    now = 2_000;
    limiter.consume('later');
    expect(limiter.size()).toBeLessThanOrEqual(100);
  });
});
