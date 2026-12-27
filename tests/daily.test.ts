import { describe, expect, it } from 'vitest';
import { createCourse } from '../src/course';
import { DailyRuns, untilTomorrow } from '../src/daily';
import { Race } from '../src/race';

const DAY = '2027-01-05';
const newRace = () => new Race(createCourse(DAY, 'mountain'));
function fakeStore() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

describe('one game per day', () => {
  it('continues an interrupted run and its guesses, and opens again tomorrow', () => {
    const store = fakeStore();
    const race = newRace();
    for (let i = 0; i < 700; i++) race.step(1 / 120);
    new DailyRuns(() => store).save(DAY, { race, guesses: ['fountain'] });
    const back = new DailyRuns(() => store).load(DAY)!;
    expect(back.race.snapshot()).toEqual(race.snapshot());
    expect(back.race.course).toEqual(race.course);
    expect(back.guesses).toEqual(['fountain']);
    expect(new DailyRuns(() => store).load('2027-01-06')).toBeNull();
  });
  it('still limits this visit when storage is blocked', () => {
    const runs = new DailyRuns(() => {
      throw new Error('blocked');
    });
    runs.save(DAY, { race: newRace(), guesses: [] });
    expect(runs.load(DAY)).not.toBeNull();
  });
  it('ignores damaged data', () => {
    const store = fakeStore();
    store.setItem('skipoll:letters:run', '{broken');
    expect(new DailyRuns(() => store).load(DAY)).toBeNull();
  });
});

it('counts down to local midnight', () => {
  expect(untilTomorrow(new Date(2026, 11, 27, 18, 30))).toBe('5h 30m');
  expect(untilTomorrow(new Date(2026, 11, 27, 23, 59, 30))).toBe('1m');
});
