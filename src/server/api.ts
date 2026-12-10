import { handleCandlesRequest } from './candles.js';
import { handleCotRequest } from './cot.js';
import { handleQuotesRequest } from './quotes.js';
import { createRateLimiter } from './rateLimit.js';

/** 60 requests per minute per client per route is generous for a dashboard. */
export const DEFAULT_RATE_LIMIT_PER_MINUTE = 60;

const ROUTES = new Set(['/quotes', '/candles', '/cot']);

export interface ApiResponse {
  status: number;
  body: unknown;
  headers: Record<string, string>;
}

export interface ApiRouterOptions {
  apiKey?: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
  rateLimitPerMinute?: number;
}

/** Reads the two deployment knobs once so every route agrees on the limit. */
export function createApiRouterFromEnv(
  env: { TWELVE_DATA_API_KEY?: string; API_RATE_LIMIT_PER_MINUTE?: string },
  overrides: Omit<ApiRouterOptions, 'apiKey'> = {},
): ApiRouter {
  const parsed = Number.parseInt(env.API_RATE_LIMIT_PER_MINUTE ?? '', 10);
  const rateLimitPerMinute = Number.isFinite(parsed)
    ? Math.min(300, Math.max(5, parsed))
    : DEFAULT_RATE_LIMIT_PER_MINUTE;
  return createApiRouter({
    ...overrides,
    apiKey: env.TWELVE_DATA_API_KEY,
    rateLimitPerMinute,
  });
}

export interface ApiRouter {
  handle(
    method: string,
    pathname: string,
    params: URLSearchParams,
    clientId: string,
  ): Promise<ApiResponse>;
}

/** Vercel and Vite both forward the connecting address in these headers. */
export function clientIdFromHeaders(
  headers: Record<string, string | string[] | undefined>,
): string {
  const forwarded = headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const candidate =
    first?.split(',')[0]?.trim() ||
    (Array.isArray(headers['x-real-ip']) ? headers['x-real-ip'][0] : headers['x-real-ip']) ||
    (Array.isArray(headers['cf-connecting-ip'])
      ? headers['cf-connecting-ip'][0]
      : headers['cf-connecting-ip']);
  return candidate && candidate.length <= 64 ? candidate : 'anonymous';
}

/**
 * Single entry point for every /api route. It owns method checks, the shared
 * rate limiter, response headers and provider whitelisting, so the Vite dev
 * middleware and the deployed functions cannot drift apart.
 */
export function createApiRouter(options: ApiRouterOptions = {}): ApiRouter {
  const apiKey = options.apiKey;
  const fetchImpl = options.fetchImpl ?? fetch;
  const limiter = createRateLimiter({
    limit: options.rateLimitPerMinute ?? DEFAULT_RATE_LIMIT_PER_MINUTE,
    windowMs: 60_000,
    now: options.now,
  });

  async function handle(
    method: string,
    pathname: string,
    params: URLSearchParams,
    clientId: string,
  ): Promise<ApiResponse> {
    const route = pathname.replace(/^\/api(?=\/|$)/, '') || '/';
    if (!ROUTES.has(route)) {
      return json(404, { error: { code: 'not_found', message: 'Unknown API route.' } });
    }

    if (method !== 'GET' && method !== 'HEAD') {
      return json(
        405,
        { error: { code: 'method_not_allowed', message: 'Use GET.' } },
        { Allow: 'GET' },
      );
    }

    const decision = limiter.consume(`${route}:${clientId}`);
    const limitHeaders = {
      'X-RateLimit-Limit': String(decision.limit),
      'X-RateLimit-Remaining': String(decision.remaining),
      'X-RateLimit-Reset': String(decision.resetAt),
    };

    if (!decision.allowed) {
      return json(
        429,
        {
          error: {
            code: 'rate_limited',
            message: `Too many requests. Try again in ${decision.retryAfter} seconds.`,
          },
        },
        { ...limitHeaders, 'Retry-After': String(decision.retryAfter) },
      );
    }

    const result =
      route === '/quotes'
        ? await handleQuotesRequest(apiKey, params.get('symbols'))
        : route === '/candles'
          ? await handleCandlesRequest(
              params.get('timeframe'),
              params.get('symbol'),
              apiKey,
              fetchImpl,
            )
          : await handleCotRequest(params.get('symbol'), fetchImpl);

    return json(result.status, result.body, limitHeaders, {
      maxAge: result.maxAge,
      staleWhileRevalidate: result.staleWhileRevalidate,
    });
  }

  return { handle };
}

interface NodeRequestLike {
  method?: string;
  url?: string;
  headers?: Record<string, string | string[] | undefined>;
}

interface NodeResponseLike {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
}

/** Adapter shared by the Vercel functions so none of them forget a header. */
export async function sendApiResponse(
  router: ApiRouter,
  req: NodeRequestLike,
  res: NodeResponseLike,
): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const response = await router.handle(
    req.method ?? 'GET',
    url.pathname,
    url.searchParams,
    clientIdFromHeaders(req.headers ?? {}),
  );

  res.statusCode = response.status;
  for (const [name, value] of Object.entries(response.headers)) {
    res.setHeader(name, value);
  }
  res.end(req.method === 'HEAD' ? undefined : JSON.stringify(response.body));
}

function json(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
  cache: { maxAge?: number; staleWhileRevalidate?: number } = {},
): ApiResponse {
  const swr =
    cache.staleWhileRevalidate && cache.staleWhileRevalidate > 0
      ? `, stale-while-revalidate=${cache.staleWhileRevalidate}`
      : '';
  const cacheControl =
    cache.maxAge && cache.maxAge > 0
      ? `public, max-age=0, s-maxage=${cache.maxAge}${swr}`
      : 'no-store';

  return {
    status,
    body,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  };
}
