import { useEffect, useState } from 'react';
import { Bell, Send, Trash2 } from 'lucide-react';
import { formatPrice } from '../../lib/market/format';
import type { Instrument } from '../../types/market';

const CHAT_KEY = 'profx.telegramChatId.v1';

interface ServerAlert {
  id: string;
  symbol: string;
  condition: 'above' | 'below';
  price: number;
  createdAt: string;
}

export function TelegramAlertsPanel({ instrument, price }: { instrument: Instrument; price: number | null }) {
  const [chatId, setChatId] = useState(() => {
    try {
      return localStorage.getItem(CHAT_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [draftChat, setDraftChat] = useState(chatId);
  const [alerts, setAlerts] = useState<ServerAlert[]>([]);
  const [condition, setCondition] = useState<'above' | 'below'>('above');
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_KEY, chatId);
    } catch {
      // ignore
    }
  }, [chatId]);

  const configuredChat = chatId.trim();

  const loadAlerts = async () => {
    if (!configuredChat) {
      setAlerts([]);
      return;
    }
    try {
      const res = await fetch(`/api/alerts?chatId=${encodeURIComponent(configuredChat)}`);
      if (res.status === 503) {
        setConfigured(false);
        setAlerts([]);
        return;
      }
      setConfigured(true);
      if (res.ok) {
        const data = (await res.json()) as { alerts?: ServerAlert[] };
        setAlerts(data.alerts ?? []);
      }
    } catch {
      setConfigured(null);
    }
  };

  useEffect(() => {
    void loadAlerts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configuredChat]);

  const saveChat = () => {
    setChatId(draftChat.trim());
    setStatus(null);
  };

  const sendTest = async () => {
    if (!configuredChat) {
      setStatus('Enter a chat ID first.');
      return;
    }
    try {
      const res = await fetch(`/api/alerts?chatId=${encodeURIComponent(configuredChat)}&test=1`);
      if (res.ok) setStatus('Test message sent. Check Telegram.');
      else {
        const data = (await res.json()) as { error?: { message?: string } };
        setStatus(data.error?.message ?? 'Test failed.');
      }
    } catch {
      setStatus('Network error.');
    }
  };

  const addAlert = async () => {
    const parsed = Number.parseFloat(value);
    if (!configuredChat) {
      setStatus('Enter and save a chat ID first.');
      return;
    }
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    try {
      const url = `/api/alerts?chatId=${encodeURIComponent(configuredChat)}&symbol=${encodeURIComponent(instrument.symbol)}&condition=${condition}&price=${encodeURIComponent(String(parsed))}`;
      const res = await fetch(url, { method: 'POST' });
      if (res.ok) {
        setValue('');
        setStatus('Alert registered for Telegram delivery.');
        await loadAlerts();
      } else {
        const data = (await res.json()) as { error?: { message?: string } };
        setStatus(data.error?.message ?? 'Could not register alert.');
      }
    } catch {
      setStatus('Network error.');
    }
  };

  const removeAlert = async (id: string) => {
    if (!configuredChat) return;
    try {
      const res = await fetch(`/api/alerts?chatId=${encodeURIComponent(configuredChat)}&id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) await loadAlerts();
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold text-text-primary">
        <Bell size={13} className="text-gold" /> Telegram delivery (fires when tab is closed)
      </div>

      {configured === false && (
        <p className="text-[10px] text-text-muted">
          Server-side delivery is not configured. Set TELEGRAM_BOT_TOKEN, UPSTASH_REDIS_REST_URL and
          UPSTASH_REDIS_REST_TOKEN on the server to enable it. In-browser alerts still work.
        </p>
      )}

      <div className="space-y-2">
        <label className="text-[10px] text-text-muted">
          Your Telegram chat ID
          <div className="mt-0.5 flex gap-2">
            <input
              type="text"
              value={draftChat}
              onChange={(e) => setDraftChat(e.target.value)}
              placeholder="123456789"
              className="flex-1 bg-bg-card border border-border-subtle rounded px-2 py-1 text-[11px] text-text-primary"
            />
            <button
              type="button"
              onClick={saveChat}
              className="px-2.5 py-1.5 rounded bg-gold/15 text-gold text-[11px] font-semibold hover:bg-gold/25"
            >
              Save
            </button>
          </div>
        </label>
        <p className="text-[10px] text-text-muted">
          Get your chat ID from @userinfobot on Telegram. Create a bot with @BotFather and start a chat with it first.
        </p>
        <button
          type="button"
          onClick={sendTest}
          disabled={!configuredChat}
          className="px-2.5 py-1.5 rounded border border-border-subtle text-[11px] font-semibold text-text-secondary hover:text-gold disabled:opacity-50"
        >
          <Send size={11} className="inline mr-1" /> Send test message
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="text-[10px] text-text-muted">
          Condition
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value as 'above' | 'below')}
            className="block mt-0.5 bg-bg-card border border-border-subtle rounded px-2 py-1 text-[11px] text-text-primary"
          >
            <option value="above">Goes above</option>
            <option value="below">Goes below</option>
          </select>
        </label>
        <label className="text-[10px] text-text-muted">
          Price
          <input
            type="number"
            step="any"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={price === null ? '0.00000' : formatPrice(price, instrument.precision)}
            className="block mt-0.5 w-28 bg-bg-card border border-border-subtle rounded px-2 py-1 text-[11px] text-text-primary price-font"
          />
        </label>
        <button
          type="button"
          onClick={addAlert}
          disabled={!configuredChat}
          className="px-2.5 py-1.5 rounded bg-gold/15 text-gold text-[11px] font-semibold hover:bg-gold/25 disabled:opacity-50"
        >
          Register for Telegram
        </button>
      </div>

      {status && <p className="text-[10px] text-text-muted">{status}</p>}

      {alerts.length === 0 ? (
        <p className="text-[10px] text-text-muted">No Telegram alerts registered yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className="flex items-center gap-2 text-[11px] rounded px-2 py-1.5 border border-border-subtle bg-bg-elevated/30 text-text-secondary"
            >
              <span className="font-semibold">{alert.symbol}</span>
              <span>{alert.condition === 'above' ? '≥' : '≤'}</span>
              <span className="price-font">{formatPrice(alert.price, instrument.precision)}</span>
              <span className="text-[10px] text-text-muted flex-1">
                {new Date(alert.createdAt).toLocaleString()}
              </span>
              <button
                type="button"
                onClick={() => removeAlert(alert.id)}
                aria-label="Delete alert"
                className="p-1 text-text-muted hover:text-bear"
              >
                <Trash2 size={11} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
