import { describe, expect, it } from 'vitest';
import { CONFIG as C } from '../src/config';
import { canBeSkied, createCourse } from '../src/course';
import { dateKey } from '../src/random';
import { Race } from '../src/race';
import { wordFor } from '../src/words';

const DT = 1 / 120;
const days = (n: number) => Array.from({ length: n }, (_, i) => dateKey(new Date(2027, 0, 1 + i)));
const courseFor = (day: string) => createCourse(day, wordFor(day));

describe('daily course', () => {
  it('is the same for everyone on a date and different the next day', () => {
    expect(courseFor('2027-01-05')).toEqual(courseFor('2027-01-05'));
    expect(courseFor('2027-01-05')).not.toEqual(courseFor('2027-01-06'));
  });
  it('uses the local calendar date', () => expect(dateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05'));

  it('offers every letter of the word, once each', () => {
    for (const day of days(365)) {
      const { word, gates } = courseFor(day);
      expect(gates).toHaveLength(C.gates);
      const left = Array.from(word);
      for (const { letter } of gates) {
        expect(left).toContain(letter);
        left.splice(left.indexOf(letter), 1);
      }
      expect(left).toEqual([]);
    }
  });

  it('can be skied perfectly on every day of a year, and always has obstacles', () => {
    const problems: string[] = [];
    for (const day of days(365)) {
      const course = courseFor(day);
      if (!course.obstacles.length || !canBeSkied(course)) problems.push(day);
    }
    expect(problems).toEqual([]);
  }, 30_000); // Skis 365 courses, which takes longer than the default limit.
});

describe('skiing', () => {
  it('gets faster on the way down', () => {
    const race = new Race({ ...courseFor('2027-01-05'), obstacles: [] });
    while (race.z < 60) race.step(DT);
    const early = race.speed;
    while (!race.finished) race.step(DT);
    expect(race.speed).toBeGreaterThan(early + 8);
  });
  it('gives letters only for gates the skier went through', () => {
    const course = { ...courseFor('2027-01-05'), obstacles: [] };
    const race = new Race(course);
    race.x = course.gates[0]!.x;
    while (race.got.length < 1) race.step(DT);
    race.x = -course.gates[1]!.x;
    while (race.got.length < 2) race.step(DT);
    expect(race.letters.slice(0, 3)).toEqual([course.gates[0]!.letter, null, null]);
  });
  it('closes a gate after two crashes, then starts counting again', () => {
    const base = courseFor('2027-01-05');
    const [first, second] = base.gates as [(typeof base.gates)[0], (typeof base.gates)[0]];
    const rock = (x: number, z: number) => ({ x, z, kind: 'rock' as const });
    const through = (hits: number[]) => {
      const race = new Race({ ...base, obstacles: [...hits.map((z) => rock(first.x, z)), rock(second.x, first.z + 40)] });
      race.x = first.x;
      while (race.got.length < 1) race.step(DT);
      race.x = second.x;
      while (race.got.length < 2) race.step(DT);
      return race.got;
    };
    expect(through([30])).toEqual([true, true]);
    expect(through([30, 70])).toEqual([false, true]);
  });
  it('slows down and loses steering in a crash', () => {
    const race = new Race({ ...courseFor('2027-01-05'), obstacles: [{ x: 0, z: 30, kind: 'tree' }] });
    while (!race.crashTimer) race.step(DT);
    const { x, speed } = race;
    race.steer = 1;
    for (let i = 0; i < 60; i++) race.step(DT);
    expect(speed).toBeLessThan(C.startSpeed * 0.6);
    expect(race.x).toBeCloseTo(x);
  });
});
