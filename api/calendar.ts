import { handleCalendarRequest } from '../src/server/calendar';

/** Vercel serverless function: GET /api/calendar */
interface ApiRequest {
  method?: string;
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

  const result = await handleCalendarRequest(process.env.TRADING_ECONOMICS_API_KEY);

  res.statusCode = result.status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', result.cacheable ? 'public, max-age=0, s-maxage=1800' : 'no-store');
  res.end(JSON.stringify(result.body));
}
