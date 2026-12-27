export interface DayResult {
  day: string;
  total: number;
  right: number;
}
export interface Stats {
  streak: number;
  runs: number;
  best: number;
  average: number;
  recent: DayResult[];
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
// Uses the working title, so results saved before the rename still load.
const KEY = 'trivia-slalom:history';

/** Counts calendar days, so daylight saving changes cannot break a streak. */
export function dayNumber(day: string): number {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

/** Every finished run, one per day, kept in this browser. */
export class History {
  private memory: DayResult[] = [];
  constructor(private store: () => Store) {}

  all(): DayResult[] {
    try {
      const saved: unknown = JSON.parse(this.store().getItem(KEY) ?? 'null');
      if (Array.isArray(saved))
        this.memory = saved.filter(
          (r): r is DayResult => /^\d{4}-\d\d-\d\d$/.test(r?.day) && Number.isFinite(r.total) && Number.isFinite(r.right),
        );
    } catch {
      /* storage is blocked or damaged: use what this visit knows */
    }
    return this.memory;
  }

  /** Safe to call more than once for the same day: the first result stands. */
  add(result: DayResult) {
    const all = this.all();
    if (all.some((r) => r.day === result.day)) return;
    this.memory = [...all, result].sort((a, b) => a.day.localeCompare(b.day));
    try {
      this.store().setItem(KEY, JSON.stringify(this.memory));
    } catch {
      /* storage is blocked or full */
    }
  }
}

/** A streak is alive if the last finished run was today or yesterday. */
export function getStats(results: readonly DayResult[], today: string): Stats {
  const days = new Set(results.map((r) => dayNumber(r.day)));
  let day = dayNumber(today);
  if (!days.has(day)) day--;
  let streak = 0;
  while (days.has(day - streak)) streak++;
  const totals = results.map((r) => r.total);
  return {
    streak,
    runs: results.length,
    best: totals.length ? Math.min(...totals) : 0,
    average: totals.length ? totals.reduce((a, b) => a + b, 0) / totals.length : 0,
    recent: results.slice(-7),
  };
}
