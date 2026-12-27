import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONFIG as C } from '../src/config';
import { CLEAR_LINE, createCourse, type Course } from '../src/course';
import { loadQuestions } from '../src/questions';
import { dateKey } from '../src/random';
import { Race } from '../src/race';
import { formatTime, shareText } from '../src/share';

const bank = loadQuestions(readFileSync('questions.csv', 'utf8')).questions;
const DT = 1 / 120;

/** Follows the line between gates and takes `think` seconds over each answer. */
function ski(course: Course, opts: { think?: number; pick?: 'right' | 'wrong'; steer?: boolean } = {}) {
  const { think = 2, pick = 'right', steer = true } = opts;
  const race = new Race(course);
  let elapsed = 0;
  let crashes = 0;
  let asked = 0;
  while (!race.finished && elapsed < 600) {
    const gate = course.gates[race.gateIndex];
    if (race.asking) {
      if (C.answerSeconds - race.questionLeft >= think)
        race.answer((gate!.question.correct + (pick === 'right' ? 0 : 1)) % 3);
    } else if (steer && gate) {
      const from = course.gates[race.gateIndex - 1] ?? { z: 0, x: 0 };
      const t = Math.min(1, (race.z + 4 - from.z) / (gate.z - from.z));
      race.steer = Math.max(-1, Math.min(1, from.x + (gate.x - from.x) * t - race.x));
    }
    for (const e of race.step(DT)) {
      if (e.type === 'crash') crashes++;
      if (e.type === 'question') asked++;
    }
    elapsed += DT;
  }
  return { race, elapsed, crashes, asked };
}

describe('daily course', () => {
  it('is identical for the same date and different the next day', () => {
    expect(createCourse('2026-12-27', bank)).toEqual(createCourse('2026-12-27', bank));
    expect(createCourse('2026-12-27', bank)).not.toEqual(createCourse('2026-12-28', bank));
  });
  it('uses the local calendar date', () => expect(dateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05'));

  it('can be skied cleanly on every day of a year', () => {
    for (let i = 0; i < 365; i++) {
      const { race, crashes, asked } = ski(createCourse(dateKey(new Date(2027, 0, 1 + i)), bank));
      expect(asked).toBe(C.gates);
      expect(crashes).toBe(0);
      expect(race.penalty).toBe(0);
    }
    expect(CLEAR_LINE).toBeGreaterThan(C.obstacleHitRadius);
  });
});

describe('timing', () => {
  const course = createCourse('2026-12-27', bank);
  it('keeps the clock running through questions and sums everything', () => {
    const { race, elapsed } = ski(course);
    expect(race.answerTime).toBeGreaterThan(C.gates * 2 - 0.1);
    expect(race.total).toBeCloseTo(elapsed, 1);
    expect(race.total).toBeGreaterThan(40);
    expect(race.total).toBeLessThan(90);
  });
  it('charges for wrong, late and missed gates', () => {
    expect(ski(course, { pick: 'wrong' }).race.penalty).toBe(C.gates * C.wrongPenalty);
    expect(ski(course, { think: 99 }).race.results).toEqual(Array(C.gates).fill('late'));
    const { race } = ski(course, { steer: false });
    expect(race.results).toContain('missed');
  });
  it('makes guessing better than skipping a gate', () => expect(C.missPenalty).toBeGreaterThan(C.wrongPenalty));
});

describe('sharing', () => {
  it('formats times', () => {
    expect(formatTime(65.04)).toBe('1:05.0');
    expect(formatTime(59.96)).toBe('1:00.0');
  });
  it('gives nothing away', () =>
    expect(shareText('2026-12-27', 62.4, ['right', 'wrong', 'missed'])).toBe(
      'Trivia Slalom 2026-12-27\n⛷️ 1:02.4 · 1/3 right\n🟩🟥⬜',
    ));
});
