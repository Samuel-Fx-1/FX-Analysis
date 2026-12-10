export type TradeDirection = 'long' | 'short';

export interface JournalEntry {
  id: string;
  symbol: string;
  direction: TradeDirection;
  entry: number;
  stop: number;
  target: number;
  exit?: number;
  lots: number;
  openedAt: string;
  closedAt?: string;
  notes: string;
}

const STORAGE_KEY = 'profx.journal.v1';

export function loadJournal(): JournalEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isJournalEntry);
  } catch {
    return [];
  }
}

function isJournalEntry(value: unknown): value is JournalEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<JournalEntry>;
  return (
    typeof entry.id === 'string' &&
    typeof entry.symbol === 'string' &&
    (entry.direction === 'long' || entry.direction === 'short') &&
    typeof entry.entry === 'number' &&
    typeof entry.stop === 'number' &&
    typeof entry.target === 'number' &&
    typeof entry.openedAt === 'string'
  );
}

export function saveJournal(entries: JournalEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Storage may be blocked; the journal simply stays session-only.
  }
}

/** Realised R multiple, or null while the trade is still open. */
export function rMultiple(entry: JournalEntry): number | null {
  if (entry.exit === undefined || entry.exit === null) return null;
  const risk = Math.abs(entry.entry - entry.stop);
  if (!(risk > 0)) return null;

  const reward = entry.direction === 'long' ? entry.exit - entry.entry : entry.entry - entry.exit;
  return reward / risk;
}

export interface JournalStats {
  total: number;
  open: number;
  closed: number;
  wins: number;
  losses: number;
  winRate: number | null;
  totalR: number;
  avgR: number | null;
  bestR: number | null;
  worstR: number | null;
  avgWin: number | null;
  avgLoss: number | null;
}

export function journalStats(entries: JournalEntry[]): JournalStats {
  const results = entries
    .map((entry) => rMultiple(entry))
    .filter((value): value is number => value !== null);

  const winResults = results.filter((value) => value > 0);
  const lossResults = results.filter((value) => value < 0);
  const wins = winResults.length;
  const losses = lossResults.length;
  const totalR = results.reduce((sum, value) => sum + value, 0);

  return {
    total: entries.length,
    open: entries.length - results.length,
    closed: results.length,
    wins,
    losses,
    winRate: results.length === 0 ? null : (wins / results.length) * 100,
    totalR,
    avgR: results.length === 0 ? null : totalR / results.length,
    bestR: results.length === 0 ? null : Math.max(...results),
    worstR: results.length === 0 ? null : Math.min(...results),
    avgWin: wins === 0 ? null : winResults.reduce((sum, value) => sum + value, 0) / wins,
    avgLoss: losses === 0 ? null : Math.abs(lossResults.reduce((sum, value) => sum + value, 0) / losses),
  };
}

/**
 * Expected R per closed trade from the sample's average win and average loss.
 * It is descriptive of this journal only; it is not a forward forecast.
 */
export function expectancyR(stats: JournalStats): number | null {
  if (stats.closed === 0 || stats.winRate === null) return null;
  const winRate = stats.winRate / 100;
  const averageWin = stats.avgWin ?? 0;
  const averageLoss = stats.avgLoss ?? 0;
  return winRate * averageWin - (1 - winRate) * averageLoss;
}
