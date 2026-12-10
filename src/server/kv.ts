// Minimal Upstash Redis REST client. Uses only fetch so no SDK is needed and
// the dependency stays out of the browser bundle. All secrets come from env.
export interface KvEnv {
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
}

export function isKvConfigured(env: KvEnv): boolean {
  return !!env.UPSTASH_REDIS_REST_URL && !!env.UPSTASH_REDIS_REST_TOKEN;
}

async function command<T>(
  env: KvEnv,
  cmd: unknown[],
  fetchImpl: typeof fetch = fetch,
): Promise<T | null> {
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(cmd),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { result?: T; error?: string };
  if (data.error) return null;
  return data.result ?? null;
}

export async function kvGet<T>(
  key: string,
  env: KvEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<T | null> {
  const raw = await command<string | null>(env, ['GET', key], fetchImpl);
  if (raw === null || raw === undefined) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function kvSet(
  key: string,
  value: unknown,
  env: KvEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const result = await command<string>(env, ['SET', key, JSON.stringify(value)], fetchImpl);
  return result === 'OK';
}

export async function kvDel(
  key: string,
  env: KvEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const result = await command<number>(env, ['DEL', key], fetchImpl);
  return (result ?? 0) > 0;
}
