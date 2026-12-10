import { describe, expect, it } from 'vitest';
import { clientIdFromHeaders, createApiRouter } from './api.js';

const CLIENT = '198.51.100.9';

function request(
  api: ReturnType<typeof createApiRouter>,
  path: string,
  query = '',
  clientId = CLIENT,
) {
  const url = new URL(`https://example.test${path}${query}`);
  return api.handle('GET', url.pathname, url.searchParams, clientId);
}

function errorCode(body: unknown): string {
  return (body as { error: { code: string } }).error.code;
}

describe('API router', () => {
  it('rejects symbols that are not on the whitelist', async () => {
    const api = createApiRouter({ apiKey: 'test-key', rateLimitPerMinute: 100 });
    const response = await request(api, '/api/quotes', '?symbols=EUR/USD,NOPE/USD');

    expect(response.status).toBe(400);
    expect(errorCode(response.body)).toBe('invalid_symbol');
    expect(JSON.stringify(response.body)).not.toContain('NOPE/USD');
    expect(response.headers['Cache-Control']).toBe('no-store');
  });

  it('caps how many quote symbols one call may bill', async () => {
    const api = createApiRouter({ apiKey: 'test-key', rateLimitPerMinute: 100 });
    const symbols = [
      'EUR/USD', 'GBP/USD', 'USD/JPY', 'USD/CHF', 'USD/CAD',
      'AUD/USD', 'NZD/USD', 'XAU/USD', 'SPX500',
    ].join(',');
    const response = await request(api, '/api/quotes', `?symbols=${symbols}`);

    expect(response.status).toBe(400);
    expect(errorCode(response.body)).toBe('too_many_symbols');
  });

  it('rejects timeframes outside the whitelist', async () => {
    const api = createApiRouter({ apiKey: 'test-key', rateLimitPerMinute: 100 });
    const response = await request(api, '/api/candles', '?symbol=EUR/USD&timeframe=7m');

    expect(response.status).toBe(400);
    expect(errorCode(response.body)).toBe('invalid_timeframe');
  });

  it('returns JSON metadata and cache headers for a known route', async () => {
    const api = createApiRouter({ rateLimitPerMinute: 100 });
    const response = await request(api, '/api/quotes');

    expect(response.status).toBe(503);
    expect(errorCode(response.body)).toBe('not_configured');
    expect(response.headers['Content-Type']).toBe('application/json; charset=utf-8');
    expect(response.headers['X-RateLimit-Limit']).toBe('100');
    expect(response.headers['X-RateLimit-Remaining']).toBe('99');
    expect(response.headers['Cache-Control']).toBe('no-store');
  });

  it('returns 404 for unknown routes and 405 for writes', async () => {
    const api = createApiRouter({ rateLimitPerMinute: 100 });
    const missing = await request(api, '/api/secret');
    expect(missing.status).toBe(404);
    expect(errorCode(missing.body)).toBe('not_found');

    const params = new URLSearchParams('symbols=EUR/USD');
    const write = await api.handle('POST', '/api/quotes', params, CLIENT);
    expect(write.status).toBe(405);
    expect(write.headers.Allow).toBe('GET');
  });

  it('blocks a client after its window budget and tells it when to retry', async () => {
    let now = 1_000_000;
    const api = createApiRouter({ rateLimitPerMinute: 2, now: () => now });

    expect((await request(api, '/api/quotes')).status).toBe(503);
    expect((await request(api, '/api/quotes')).status).toBe(503);

    const blocked = await request(api, '/api/quotes');
    expect(blocked.status).toBe(429);
    expect(errorCode(blocked.body)).toBe('rate_limited');
    expect(Number(blocked.headers['Retry-After'])).toBeGreaterThan(0);
    expect(blocked.headers['Cache-Control']).toBe('no-store');

    const otherClient = await request(api, '/api/quotes', '', '203.0.113.5');
    expect(otherClient.status).toBe(503);

    now += 60_000;
    expect((await request(api, '/api/quotes')).status).toBe(503);
  });

  it('never echoes the provider key in an error payload', async () => {
    const secret = 'super-secret-key';
    const api = createApiRouter({
      apiKey: secret,
      rateLimitPerMinute: 100,
      fetchImpl: async () => {
        throw new Error(
          'GET https://api.twelvedata.com/time_series?symbol=GBP/USD&apikey=super-secret-key failed',
        );
      },
    });

    const response = await request(api, '/api/candles', '?symbol=GBP/USD&timeframe=4h');
    const payload = JSON.stringify(response.body);
    expect(response.status).toBe(502);
    expect(payload).not.toContain(secret);
    expect(payload).toContain('[redacted]');
  });
});

describe('clientIdFromHeaders', () => {
  it('uses the first forwarded address and falls back safely', () => {
    expect(clientIdFromHeaders({ 'x-forwarded-for': '1.2.3.4, 5.6.7.8' })).toBe('1.2.3.4');
    expect(clientIdFromHeaders({ 'x-real-ip': '9.9.9.9' })).toBe('9.9.9.9');
    expect(clientIdFromHeaders({})).toBe('anonymous');
    expect(clientIdFromHeaders({ 'x-forwarded-for': 'x'.repeat(80) })).toBe('anonymous');
  });
});
