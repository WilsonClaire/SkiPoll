import type { Course } from './course';
import { Race, type RaceState } from './race';

/** One run per day, per browser. The course is saved too, so later question edits cannot change a run. */
export interface DailyRun {
  day: string;
  course: Course;
  state: RaceState;
  savedAt: number;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
// Uses the working title, so results saved before the rename still load.
const KEY = 'trivia-slalom:run';

export class DailyRuns {
  /** Keeps the limit for this visit even where the browser blocks storage. */
  private memory: string | null = null;
  constructor(private store: () => Store) {}

  save(day: string, race: Race, now = Date.now()) {
    const run: DailyRun = { day, course: race.course, state: race.snapshot(), savedAt: now };
    this.memory = JSON.stringify(run);
    try {
      this.store().setItem(KEY, this.memory);
    } catch {
      /* storage is blocked or full */
    }
  }

  /** Today's run, finished or not. Reading time counts even if the page was closed during a question. */
  load(day: string, now = Date.now()): Race | null {
    let raw = this.memory;
    try {
      raw = this.store().getItem(KEY) ?? raw;
    } catch {
      /* storage is blocked */
    }
    try {
      const run = JSON.parse(raw ?? 'null') as DailyRun | null;
      if (run?.day !== day) return null;
      const race = Race.restore(run.course, run.state);
      if (race.asking) race.wait(Math.max(0, now - run.savedAt) / 1000);
      return race;
    } catch {
      return null;
    }
  }

  clear() {
    this.memory = null;
    try {
      this.store().removeItem(KEY);
    } catch {
      /* storage is blocked */
    }
  }
}

/** Time until local midnight, when the next course opens. */
export function untilTomorrow(now: Date): string {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const minutes = Math.ceil((next.getTime() - now.getTime()) / 60000);
  const h = Math.floor(minutes / 60);
  return h ? `${h}h ${minutes % 60}m` : `${minutes}m`;
}
