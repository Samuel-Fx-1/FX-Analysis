import { describe, expect, it } from 'vitest';
import { createApiRouter } from './api.js';
import { handleCotRequest, parseWeeklyCotReport, weeklyFileFor } from './cot.js';

const WEEKLY_HTML = [
  '<html><body><pre>',
  'BRITISH POUND - CHICAGO MERCANTILE EXCHANGE                        Code-096742',
  'FUTURES ONLY POSITIONS AS OF 12/01/26                         |',
  '--------------------------------------------------------------| NONREPORTABLE',
  '      NON-COMMERCIAL      |   COMMERCIAL    |      TOTAL      |   POSITIONS',
  '--------------------------|-----------------|-----------------|-----------------',
  '  LONG  | SHORT  |SPREADS |  LONG  | SHORT  |  LONG  | SHORT  |  LONG  | SHORT',
  '--------------------------------------------------------------------------------',
  '(CONTRACTS OF GBP 62,500)                            OPEN INTEREST:      200,123',
  'COMMITMENTS',
  '  50,100   60,200    5,300   40,400   30,500   95,800   96,000   10,000   10,000',
  '',
  'CHANGES FROM 11/24/26 (CHANGE IN OPEN INTEREST:    -1,250)',
  '   1,500   -2,500      300     -400     -200    1,400   -2,400     -100     -100',
  '',
  'PERCENT OF OPEN INTEREST FOR EACH CATEGORY OF TRADERS',
  '    25.0     30.1      2.6     20.2     15.2     47.9     48.0      5.0      5.0',
  '',
  'AUSTRALIAN DOLLAR - CHICAGO MERCANTILE EXCHANGE                      Code-232741',
  'FUTURES ONLY POSITIONS AS OF 12/01/26                         |',
  '(CONTRACTS OF AUD 100,000)                           OPEN INTEREST:      150,000',
  'COMMITMENTS',
  '  40,000   45,000    4,000   30,000   25,000   74,000   74,000   16,000   16,000',
  'CHANGES FROM 11/24/26 (CHANGE IN OPEN INTEREST:       500)',
  '     500     -300      100      -50      -50      550     -250        0        0',
  '</pre></body></html>',
].join('\n');

const GBP_MARKET = 'BRITISH POUND - CHICAGO MERCANTILE EXCHANGE';

describe('parseWeeklyCotReport', () => {
  it('reads the fixed-width futures-only block', () => {
    const report = parseWeeklyCotReport(WEEKLY_HTML, 'GBP/USD', GBP_MARKET);

    expect(report).toEqual({
      symbol: 'GBP/USD',
      market: GBP_MARKET,
      reportDate: '2026-12-01',
      long: 50_100,
      short: 60_200,
      net: -10_100,
      changeNet: 4_000,
      openInterest: 200_123,
      source: 'cftc-weekly',
    });
  });

  it('returns null when the market or block is missing', () => {
    expect(parseWeeklyCotReport(WEEKLY_HTML, 'XAU/USD', 'GOLD - COMMODITY EXCHANGE INC.')).toBeNull();
    expect(parseWeeklyCotReport('<html>empty</html>', 'GBP/USD', GBP_MARKET)).toBeNull();
  });

  it('maps each market to its exchange file', () => {
    expect(weeklyFileFor(GBP_MARKET)).toContain('deacmesf.htm');
    expect(weeklyFileFor('GOLD - COMMODITY EXCHANGE INC.')).toContain('deacmxsf.htm');
    expect(weeklyFileFor('CRUDE OIL - NEW YORK MERCANTILE EXCHANGE')).toBeNull();
  });
});

describe('handleCotRequest fallback', () => {
  it('falls back to the weekly file when Socrata is blocked', async () => {
    const calls: string[] = [];
    const fetchImpl = (async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (url.includes('publicreporting.cftc.gov')) {
        return { ok: false, status: 403 } as Response;
      }
      return { ok: true, status: 200, text: async () => WEEKLY_HTML } as Response;
    }) as typeof fetch;

    const result = await handleCotRequest('GBP/USD', fetchImpl);
    const report = result.body as { source: string; long: number };

    expect(result.status).toBe(200);
    expect(report.source).toBe('cftc-weekly');
    expect(report.long).toBe(50_100);
    expect(calls.some((url) => url.includes('cftc.gov/dea/futures/deacmesf.htm'))).toBe(true);
    expect(calls[0]).toContain('publicreporting.cftc.gov');
  });

  it('serves a cached report without fetching again', async () => {
    let calls = 0;
    const fetchImpl = (async (input: RequestInfo | URL) => {
      calls += 1;
      const url = String(input);
      if (url.includes('publicreporting.cftc.gov')) {
        return { ok: false, status: 403 } as Response;
      }
      return { ok: true, status: 200, text: async () => WEEKLY_HTML } as Response;
    }) as typeof fetch;

    await handleCotRequest('AUD/USD', fetchImpl);
    const second = await handleCotRequest('AUD/USD', fetchImpl);

    expect(second.status).toBe(200);
    expect(calls).toBe(2);
    expect(second.body).toMatchObject({ source: 'cftc-weekly' });
  });

  it('reports both failures without leaking internals', async () => {
    const fetchImpl = (async () => ({ ok: false, status: 503 }) as Response) as typeof fetch;
    const result = await handleCotRequest('USD/CHF', fetchImpl);
    const message = (result.body as { error: { message: string } }).error.message;

    expect(result.status).toBe(502);
    expect(message).toContain('Socrata');
    expect(message).toContain('Weekly file');
  });
});

describe('COT route', () => {
  it('is wired through the shared router', async () => {
    const fetchImpl = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('publicreporting.cftc.gov')) {
        return { ok: false, status: 403 } as Response;
      }
      return { ok: true, status: 200, text: async () => WEEKLY_HTML } as Response;
    }) as typeof fetch;
    const api = createApiRouter({ fetchImpl, rateLimitPerMinute: 100 });

    const url = new URL('https://example.test/api/cot?symbol=GBP/USD');
    const response = await api.handle('GET', url.pathname, url.searchParams, '198.51.100.9');

    expect(response.status).toBe(200);
    expect(response.headers['Cache-Control']).toContain('s-maxage=3600');
  });
});
