export type AlertCondition = 'above' | 'below';

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: AlertCondition;
  price: number;
  createdAt: string;
}

export interface EvaluatedAlert extends PriceAlert {
  currentPrice: number | null;
  triggered: boolean;
}

const STORAGE_KEY = 'profx.alerts.v1';

export function loadAlerts(): PriceAlert[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((alert): alert is PriceAlert => {
      if (!alert || typeof alert !== 'object') return false;
      const candidate = alert as Partial<PriceAlert>;
      return (
        typeof candidate.id === 'string' &&
        typeof candidate.symbol === 'string' &&
        (candidate.condition === 'above' || candidate.condition === 'below') &&
        typeof candidate.price === 'number' &&
        typeof candidate.createdAt === 'string'
      );
    });
  } catch {
    return [];
  }
}

export function saveAlerts(alerts: PriceAlert[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
  } catch {
    // Storage may be blocked; alerts then last for this session only.
  }
}

export function evaluateAlerts(
  alerts: PriceAlert[],
  prices: Record<string, number | undefined>,
): EvaluatedAlert[] {
  return alerts.map((alert) => {
    const currentPrice = prices[alert.symbol] ?? null;
    const triggered =
      currentPrice !== null &&
      (alert.condition === 'above' ? currentPrice >= alert.price : currentPrice <= alert.price);
    return { ...alert, currentPrice, triggered };
  });
}
