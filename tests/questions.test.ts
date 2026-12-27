import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { loadQuestions, parseCsv, pickQuestions } from '../src/questions';
import { createRng } from '../src/random';

const file = readFileSync('questions.csv', 'utf8');
const head = 'category,question,answer,wrong1,wrong2\n';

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
    ['Math,What is 1 + 1?,2,3', 'expected 5 columns'],
    ['Math,What is 1 + 1?,2,,3', 'empty cell'],
    ['Math,What is 1 + 1?,2,3,2', 'two answers are the same'],
    [`Math,${'x'.repeat(61)},2,3,4`, 'over 60'],
  ])('reports %s', (row, message) => {
    const { questions, problems } = loadQuestions(head + row);
    expect(questions).toHaveLength(0);
    expect(problems[0]).toContain('Line 2');
    expect(problems[0]).toContain(message);
  });
});

describe('pickQuestions', () => {
  const { questions } = loadQuestions(file);
  it('is unique, mixed and marks the right option', () => {
    for (let i = 0; i < 100; i++) {
      const picked = pickQuestions(questions, 8, createRng(`d${i}`));
      expect(new Set(picked.map((q) => q.text)).size).toBe(8);
      expect(new Set(picked.map((q) => q.category)).size).toBeGreaterThanOrEqual(5);
      for (const p of picked)
        expect(p.options[p.correct]).toBe(questions.find((q) => q.text === p.text)!.answer);
    }
  });
});
