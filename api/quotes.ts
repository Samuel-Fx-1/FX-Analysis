import { handleQuotesRequest } from '../src/server/quotes';

/**
 * Vercel serverless function: GET /api/quotes?symbols=EUR/USD,XAU/USD
 * The provider key lives in `process.env` and never leaves the server.
 */
interface ApiRequest {
  method?: string;
  url?: string;
}

interface ApiResponse {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: { code: 'method_not_allowed', message: 'Use GET.' } }));
    return;
  }

  const url = new URL(req.url ?? '/api/quotes', 'http://localhost');
  const result = await handleQuotesRequest(process.env.TWELVE_DATA_API_KEY, url.searchParams.get('symbols'));

  res.statusCode = result.status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader(
    'Cache-Control',
    result.cacheable ? 'public, max-age=0, s-maxage=55, stale-while-revalidate=30' : 'no-store',
  );
  res.end(JSON.stringify(result.body));
}
