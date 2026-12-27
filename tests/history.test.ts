import { expect, it } from 'vitest';
import { getStats, History, type DayResult } from '../src/history';

const game = (day: string, guesses = 3, solved = true, letters = 4): DayResult => ({ day, solved, guesses, letters });

it('counts a streak across month, year and daylight saving changes', () => {
  expect(getStats([game('2026-12-30'), game('2026-12-31'), game('2027-01-01')], '2027-01-01').streak).toBe(3);
  expect(getStats([game('2027-03-13'), game('2027-03-14'), game('2027-03-15')], '2027-03-15').streak).toBe(3);
});
it('keeps a streak alive until a full day is missed, solved or not', () => {
  const past = [game('2027-01-01'), game('2027-01-02', 6, false)];
  expect(getStats(past, '2027-01-03').streak).toBe(2);
  expect(getStats(past, '2027-01-04').streak).toBe(0);
  expect(getStats([], '2027-01-04')).toMatchObject({ streak: 0, played: 0, letters: 0 });
});
it('counts solved games by number of guesses', () => {
  const stats = getStats([game('2027-01-01', 2, true, 6), game('2027-01-02', 2, true, 3), game('2027-01-03', 6, false, 0)], '2027-01-03');
  expect(stats).toMatchObject({ played: 3, solved: 2, letters: 3, spread: [0, 2, 0, 0, 0, 0] });
});
it('survives a new visit, keeps the first result of a day and ignores damaged data', () => {
  let data: string | null = null;
  const open = () => new History(() => ({ getItem: () => data, setItem: (_k, v) => void (data = v) }));
  open().add(game('2027-01-01', 2));
  open().add(game('2027-01-01', 5));
  expect(open().all()).toEqual([game('2027-01-01', 2)]);
  data = '[null, {"day":"<b>","solved":true,"guesses":1,"letters":1}]';
  expect(open().all()).toEqual([]);
  data = '{broken';
  expect(open().all()).toEqual([]);
});
