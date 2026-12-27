import { CONFIG as C } from './config';

export interface DayResult {
  day: string;
  solved: boolean;
  guesses: number;
  letters: number;
}
export interface Stats {
  streak: number;
  played: number;
  solved: number;
  /** Average letters collected per run. */
  letters: number;
  /** How many games were solved in 1, 2, 3... guesses. */
  spread: number[];
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'skipoll:letters:history';

/** Counts calendar days, so daylight saving changes cannot break a streak. */
export function dayNumber(day: string): number {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

/** Every finished game, one per day, kept in this browser. */
export class History {
  private memory: DayResult[] = [];
  constructor(private store: () => Store) {}

  all(): DayResult[] {
    try {
      const saved: unknown = JSON.parse(this.store().getItem(KEY) ?? 'null');
      if (Array.isArray(saved))
        this.memory = saved.filter(
          (r): r is DayResult =>
            /^\d{4}-\d\d-\d\d$/.test(r?.day) && typeof r.solved === 'boolean' && Number.isInteger(r.guesses) && Number.isInteger(r.letters),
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

/** Finishing keeps a streak alive, solved or not. It ends once a full day is missed. */
export function getStats(results: readonly DayResult[], today: string): Stats {
  const days = new Set(results.map((r) => dayNumber(r.day)));
  let day = dayNumber(today);
  if (!days.has(day)) day--;
  let streak = 0;
  while (days.has(day - streak)) streak++;
  const solved = results.filter((r) => r.solved);
  return {
    streak,
    played: results.length,
    solved: solved.length,
    letters: results.length ? results.reduce((sum, r) => sum + r.letters, 0) / results.length : 0,
    spread: Array.from({ length: C.guesses }, (_, i) => solved.filter((r) => r.guesses === i + 1).length),
  };
}
