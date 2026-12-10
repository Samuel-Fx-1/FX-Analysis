import { handleAlertsCheckRequest } from '../src/server/alertsCheck.js';

interface ApiRequest {
  method?: string;
  url?: string;
  headers?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = Array.isArray(req.headers?.authorization)
      ? req.headers?.authorization[0]
      : req.headers?.authorization;
    if (auth !== `Bearer ${secret}`) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: { code: 'unauthorized', message: 'Missing or invalid cron secret.' } }));
      return;
    }
  }
  const result = await handleAlertsCheckRequest(process.env);
  res.statusCode = result.status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(result.body));
}
