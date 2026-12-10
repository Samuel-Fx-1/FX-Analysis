import { runAlertsCheck, type AlertsEnv } from './alertsDelivery.js';

export async function handleAlertsCheckRequest(
  env: AlertsEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<{ status: number; body: unknown }> {
  const result = await runAlertsCheck(env, fetchImpl);
  return { status: 200, body: result };
}
