import type { Course } from './course';
import { Race, type RaceState } from './race';

/** Today's game: the ski run, then the guesses made at the finish line. */
export interface Game {
  race: Race;
  guesses: string[];
}
/** The course is saved too, so later changes to the game cannot alter a run in progress. */
interface Saved {
  day: string;
  course: Course;
  state: RaceState;
  guesses: string[];
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const KEY = 'skipoll:letters:run';

/** One game per day, per browser. */
export class DailyRuns {
  /** Keeps the limit for this visit even where the browser blocks storage. */
  private memory: string | null = null;
  constructor(private store: () => Store) {}

  save(day: string, { race, guesses }: Game) {
    const saved: Saved = { day, course: race.course, state: race.snapshot(), guesses };
    this.memory = JSON.stringify(saved);
    try {
      this.store().setItem(KEY, this.memory);
    } catch {
      /* storage is blocked or full */
    }
  }

  load(day: string): Game | null {
    let raw = this.memory;
    try {
      raw = this.store().getItem(KEY) ?? raw;
    } catch {
      /* storage is blocked */
    }
    try {
      const saved = JSON.parse(raw ?? 'null') as Saved | null;
      if (saved?.day !== day) return null;
      return { race: Race.restore(saved.course, saved.state), guesses: saved.guesses };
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
