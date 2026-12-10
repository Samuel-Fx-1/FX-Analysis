export interface TelegramEnv {
  TELEGRAM_BOT_TOKEN?: string;
}

export function isTelegramConfigured(env: TelegramEnv): boolean {
  return !!env.TELEGRAM_BOT_TOKEN;
}

export async function sendTelegramMessage(
  chatId: string,
  text: string,
  env: TelegramEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) return false;
  try {
    const response = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
    });
    if (!response.ok) return false;
    const data = (await response.json()) as { ok?: boolean };
    return data.ok === true;
  } catch {
    return false;
  }
}
