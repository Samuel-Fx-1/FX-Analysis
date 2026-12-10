import { isKvConfigured, kvGet, kvSet, type KvEnv } from './kv.js';
import { isTelegramConfigured, sendTelegramMessage, type TelegramEnv } from './telegram.js';
import { handleQuotesRequest } from './quotes.js';
import type { ApiResult } from './quotes.js';

const STORE_KEY = 'profx:alerts:v1';

export interface ServerAlert {
  id: string;
  chatId: string;
  symbol: string;
  condition: 'above' | 'below';
  price: number;
  createdAt: string;
}

export type AlertsEnv = KvEnv & TelegramEnv & { TWELVE_DATA_API_KEY?: string };

export function isAlertsConfigured(env: AlertsEnv): boolean {
  return isKvConfigured(env) && isTelegramConfigured(env);
}

export async function loadAllAlerts(
  env: AlertsEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<ServerAlert[]> {
  if (!isKvConfigured(env)) return [];
  const list = await kvGet<ServerAlert[]>(STORE_KEY, env, fetchImpl);
  return Array.isArray(list) ? list : [];
}

async function saveAllAlerts(
  alerts: ServerAlert[],
  env: AlertsEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  if (!isKvConfigured(env)) return false;
  return kvSet(STORE_KEY, alerts, env, fetchImpl);
}

export function listAlertsByChat(alerts: ServerAlert[], chatId: string): ServerAlert[] {
  return alerts.filter((a) => a.chatId === chatId);
}

export async function addAlert(
  alert: ServerAlert,
  env: AlertsEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const all = await loadAllAlerts(env, fetchImpl);
  all.push(alert);
  return saveAllAlerts(all, env, fetchImpl);
}

export async function removeAlert(
  id: string,
  chatId: string,
  env: AlertsEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const all = await loadAllAlerts(env, fetchImpl);
  const next = all.filter((a) => !(a.id === id && a.chatId === chatId));
  if (next.length === all.length) return false;
  return saveAllAlerts(next, env, fetchImpl);
}

export interface CheckResult {
  checked: number;
  triggered: number;
  configured: boolean;
}

export async function runAlertsCheck(
  env: AlertsEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<CheckResult> {
  if (!isAlertsConfigured(env)) {
    return { checked: 0, triggered: 0, configured: false };
  }
  const all = await loadAllAlerts(env, fetchImpl);
  if (all.length === 0) return { checked: 0, triggered: 0, configured: true };

  const symbols = [...new Set(all.map((a) => a.symbol))];
  const result: ApiResult = await handleQuotesRequest(env.TWELVE_DATA_API_KEY, symbols.join(','));
  const quotes = (result.body as { quotes?: { symbol: string; price: number }[] })?.quotes ?? [];
  const priceMap = new Map(quotes.map((q) => [q.symbol, q.price]));

  const remaining: ServerAlert[] = [];
  let triggered = 0;
  for (const alert of all) {
    const price = priceMap.get(alert.symbol);
    const hit =
      price !== undefined &&
      (alert.condition === 'above' ? price >= alert.price : price <= alert.price);
    if (hit) {
      triggered += 1;
      const direction = alert.condition === 'above' ? 'above' : 'below';
      const message =
        `<b>ProFX alert triggered</b>\n${alert.symbol} is now ${direction} ${alert.price}.\nCurrent price: ${price}`;
      await sendTelegramMessage(alert.chatId, message, env, fetchImpl);
      // one-shot: do not keep triggered alerts
    } else {
      remaining.push(alert);
    }
  }
  await saveAllAlerts(remaining, env, fetchImpl);
  return { checked: all.length, triggered, configured: true };
}
