import { isAlertsConfigured, addAlert, removeAlert, listAlertsByChat, loadAllAlerts } from './alertsDelivery.js';
import { sendTelegramMessage, isTelegramConfigured } from './telegram.js';
import type { AlertsEnv, ServerAlert } from './alertsDelivery.js';
import type { ApiResult } from './quotes.js';

function notConfigured(): ApiResult {
  return {
    status: 503,
    body: {
      error: {
        code: 'not_configured',
        message:
          'Telegram alerts are not configured. Set UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN and TELEGRAM_BOT_TOKEN on the server.',
      },
    },
  };
}

export async function handleAlertsRequest(
  method: string,
  params: URLSearchParams,
  env: AlertsEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<ApiResult> {
  if (!isAlertsConfigured(env)) return notConfigured();

  const chatId = params.get('chatId')?.trim() ?? '';

  if (method === 'GET') {
    if (!chatId) {
      return { status: 400, body: { error: { code: 'missing_chat_id', message: 'chatId query param is required.' } } };
    }
    if (params.get('test') === '1') {
      if (!isTelegramConfigured(env)) {
        return { status: 503, body: { error: { code: 'not_configured', message: 'Telegram is not configured.' } } };
      }
      const ok = await sendTelegramMessage(chatId, 'ProFX test message: Telegram delivery is working.', env, fetchImpl);
      return ok
        ? { status: 200, body: { ok: true } }
        : { status: 502, body: { error: { code: 'delivery_failed', message: 'Telegram rejected the message. Check the chat ID.' } } };
    }
    const all = await loadAllAlerts(env, fetchImpl);
    return { status: 200, body: { alerts: listAlertsByChat(all, chatId) } };
  }

  if (method === 'POST') {
    const symbol = params.get('symbol')?.trim() ?? '';
    const condition = params.get('condition') === 'below' ? 'below' : 'above';
    const price = Number.parseFloat(params.get('price') ?? '');
    if (!chatId) {
      return { status: 400, body: { error: { code: 'missing_chat_id', message: 'chatId query param is required.' } } };
    }
    if (!symbol || !Number.isFinite(price) || price <= 0) {
      return { status: 400, body: { error: { code: 'invalid_alert', message: 'symbol, condition and price are required.' } } };
    }
    const alert: ServerAlert = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      chatId,
      symbol,
      condition,
      price,
      createdAt: new Date().toISOString(),
    };
    const ok = await addAlert(alert, env, fetchImpl);
    if (!ok) {
      return { status: 500, body: { error: { code: 'storage_error', message: 'Could not store alert.' } } };
    }
    return { status: 201, body: { alert } };
  }

  if (method === 'DELETE') {
    const id = params.get('id')?.trim() ?? '';
    if (!chatId || !id) {
      return { status: 400, body: { error: { code: 'missing_params', message: 'chatId and id are required.' } } };
    }
    const ok = await removeAlert(id, chatId, env, fetchImpl);
    if (!ok) {
      return { status: 404, body: { error: { code: 'not_found', message: 'Alert not found.' } } };
    }
    return { status: 200, body: { ok: true } };
  }

  return {
    status: 405,
    body: { error: { code: 'method_not_allowed', message: 'Use GET, POST or DELETE.' } },
  };
}
