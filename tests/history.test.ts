import { expect, it } from 'vitest';
import { getStats, History, type DayResult } from '../src/history';
import { shareText } from '../src/share';

const run = (day: string, total = 60): DayResult => ({ day, total, right: 5 });

it('counts a streak across month, year and daylight saving changes', () => {
  expect(getStats([run('2026-12-30'), run('2026-12-31'), run('2027-01-01')], '2027-01-01').streak).toBe(3);
  expect(getStats([run('2027-03-13'), run('2027-03-14'), run('2027-03-15')], '2027-03-15').streak).toBe(3);
});
it('keeps a streak alive until a full day is missed', () => {
  const past = [run('2027-01-01'), run('2027-01-02')];
  expect(getStats(past, '2027-01-03').streak).toBe(2);
  expect(getStats(past, '2027-01-04').streak).toBe(0);
  expect(getStats([...past, run('2027-01-04')], '2027-01-04').streak).toBe(1);
  expect(getStats([], '2027-01-04')).toMatchObject({ streak: 0, best: 0, average: 0 });
});
it('works out best, average and the last seven', () => {
  const past = Array.from({ length: 9 }, (_, i) => run(`2027-01-0${i + 1}`, 50 + i));
  const stats = getStats(past, '2027-01-09');
  expect(stats).toMatchObject({ best: 50, average: 54, runs: 9 });
  expect(stats.recent.map((r) => r.total)).toEqual([52, 53, 54, 55, 56, 57, 58]);
});
it('survives a new visit, keeps the first result of a day and ignores damaged data', () => {
  let data: string | null = null;
  const open = () => new History(() => ({ getItem: () => data, setItem: (_k, v) => void (data = v) }));
  open().add(run('2027-01-01', 50));
  open().add(run('2027-01-01', 40));
  expect(open().all()).toEqual([run('2027-01-01', 50)]);
  data = '[null, {"day":"<b>","total":1,"right":1}]';
  expect(open().all()).toEqual([]);
  data = '{broken';
  expect(open().all()).toEqual([]);
});
it('adds a link when there is one', () => {
  expect(shareText('2027-01-01', 60, ['right'], 0, 'https://example.com/').split('\n').at(-1)).toBe('https://example.com/');
});
it('shares a streak only once there is one', () => {
  expect(shareText('2027-01-01', 60, ['right'], 1)).not.toContain('streak');
  expect(shareText('2027-01-01', 60, ['right'], 4)).toContain('4-day streak');
});
