import { createApiRouterFromEnv, sendApiResponse } from '../src/server/api.js';

/**
 * Vercel serverless function: GET /api/candles
 * The provider key lives in process.env and is never returned to the client.
 */
const api = createApiRouterFromEnv(process.env);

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
  await sendApiResponse(api, req, res);
}
