import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { dayNumber } from '../src/history';
import { loadQuestions, parseCsv, pickQuestions } from '../src/questions';
import { createRng } from '../src/random';

const file = readFileSync('questions.csv', 'utf8');
const head = 'category,question,answer,wrong1,wrong2,difficulty,status\n';

describe('questions.csv', () => {
  it('has no mistakes', () => expect(loadQuestions(file).problems).toEqual([]));
  it('has enough questions for a run', () =>
    expect(loadQuestions(file).questions.length).toBeGreaterThanOrEqual(CONFIG.gates));
});

describe('loadQuestions', () => {
  it('reads quoted commas, quotes and Windows line endings', () => {
    expect(parseCsv('a,"b, ""c"""\r\nd,e').map((r) => r.cells)).toEqual([['a', 'b, "c"'], ['d', 'e']]);
  });
  it.each([
    ['Math,What is 1 + 1?,2,3', 'expected 7 columns'],
    ['Math,What is 1 + 1?,2,,3,1,draft', 'empty cell'],
    ['Math,What is 1 + 1?,2,3,2,1,draft', 'two answers are the same'],
    [`Math,${'x'.repeat(61)},2,3,4,1,draft`, 'over 60'],
    ['Math,What is 1 + 1?,2,3,4,5,draft', 'difficulty must be'],
    ['Math,What is 1 + 1?,2,3,4,1,done', 'status must be'],
  ])('reports %s', (row, message) => {
    const { questions, problems } = loadQuestions(head + row);
    expect(questions).toHaveLength(0);
    expect(problems[0]).toContain('Line 2');
    expect(problems[0]).toContain(message);
  });
});

describe('pickQuestions', () => {
  const { questions } = loadQuestions(file);
  const pick = (day: number) => pickQuestions(questions, CONFIG.gates, day, createRng(`d${day}`));
  const start = dayNumber('2027-01-01');

  it('is unique, runs from easy to hard and marks the right option', () => {
    for (let i = 0; i < 365; i++) {
      const picked = pick(start + i);
      expect(new Set(picked.map((q) => q.text)).size).toBe(CONFIG.gates);
      const levels = picked.map((q) => q.difficulty);
      expect(levels).toEqual([...levels].sort());
      expect(levels[0]).toBe(1);
      expect(levels.at(-1)).toBeGreaterThan(1);
      for (const p of picked) expect(p.options[p.correct]).toBe(questions.find((q) => q.text === p.text)!.answer);
    }
  });

  it('never repeats a question within two weeks', () => {
    const last = new Map<string, number>();
    const tooSoon: string[] = [];
    for (let day = start; day < start + 365; day++)
      for (const { text, category } of pick(day)) {
        const gap = day - (last.get(text) ?? -Infinity);
        if (gap <= 14) tooSoon.push(`${category} needs more questions: "${text}" came back after ${gap} days`);
        last.set(text, day);
      }
    expect(tooSoon).toEqual([]);
    expect(last.size).toBe(questions.length);
  });

  it('works with other numbers of categories', () => {
    for (const n of [3, 5, 8]) {
      const some = questions.filter((q) => [...new Set(questions.map((x) => x.category))].indexOf(q.category) < n);
      expect(new Set(pickQuestions(some, 8, 20000, createRng('x')).map((q) => q.text)).size).toBe(8);
    }
  });
});
