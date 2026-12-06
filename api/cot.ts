import { handleCotRequest } from '../src/server/cot';

/** Vercel serverless function: GET /api/cot?symbol=EUR/USD */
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

  const url = new URL(req.url ?? '/api/cot', 'http://localhost');
  const result = await handleCotRequest(url.searchParams.get('symbol'));

  res.statusCode = result.status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', result.cacheable ? 'public, max-age=0, s-maxage=3600' : 'no-store');
  res.end(JSON.stringify(result.body));
}
