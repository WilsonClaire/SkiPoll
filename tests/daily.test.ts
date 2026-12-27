import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONFIG as C } from '../src/config';
import { createCourse } from '../src/course';
import { DailyRuns, untilTomorrow } from '../src/daily';
import { loadQuestions } from '../src/questions';
import { Race } from '../src/race';

const bank = loadQuestions(readFileSync('questions.csv', 'utf8')).questions;
const newRace = () => new Race(createCourse('2026-12-27', bank));
function fakeStore() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}
function untilQuestion(race: Race) {
  while (!race.asking) {
    race.x = race.course.gates[0]!.x;
    race.step(1 / 120);
  }
  return race;
}

describe('one run per day', () => {
  it('remembers a finished run today and opens again tomorrow', () => {
    const store = fakeStore();
    const race = newRace();
    while (!race.finished) race.step(1 / 120);
    if (race.asking) race.wait(99);
    new DailyRuns(() => store).save('2026-12-27', race);
    const after = new DailyRuns(() => store);
    expect(after.load('2026-12-27')).toMatchObject({ finished: true, total: race.total });
    expect(after.load('2026-12-28')).toBeNull();
  });
  it('continues an interrupted run instead of restarting it', () => {
    const store = fakeStore();
    const race = newRace();
    for (let i = 0; i < 200; i++) race.step(1 / 120);
    new DailyRuns(() => store).save('2026-12-27', race);
    const back = new DailyRuns(() => store).load('2026-12-27')!;
    expect(back.snapshot()).toEqual(race.snapshot());
    expect(back.course).toEqual(race.course);
  });
  it('keeps the question clock running while the page is closed', () => {
    const store = fakeStore();
    const race = untilQuestion(newRace());
    const runs = new DailyRuns(() => store);
    runs.save('2026-12-27', race, 0);
    expect(runs.load('2026-12-27', 3000)!.questionLeft).toBeCloseTo(C.answerSeconds - 3);
    const late = runs.load('2026-12-27', 60000)!;
    expect(late.results).toEqual(['late']);
    expect(late.answerTime).toBeCloseTo(C.answerSeconds);
  });
  it('still limits this visit when storage is blocked', () => {
    const runs = new DailyRuns(() => {
      throw new Error('blocked');
    });
    runs.save('2026-12-27', newRace());
    expect(runs.load('2026-12-27')).not.toBeNull();
  });
});

it('counts down to local midnight', () => {
  expect(untilTomorrow(new Date(2026, 11, 27, 18, 30))).toBe('5h 30m');
  expect(untilTomorrow(new Date(2026, 11, 27, 23, 59, 30))).toBe('1m');
});
