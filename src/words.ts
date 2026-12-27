import allowedText from './words/allowed.txt?raw';
import answersText from './words/answers.txt?raw';
import { dayNumber } from './history';

export const WORD_LENGTH = 8;
const FIRST_DAY = dayNumber('2026-12-27');

const lines = (text: string) => text.split(/\r?\n/).map((w) => w.trim()).filter(Boolean);
export const ANSWERS = lines(answersText);
const allowed = new Set([...lines(allowedText), ...ANSWERS]);

export const isWord = (word: string) => allowed.has(word);

/** Follows the order of answers.txt, so adding words at the end never changes a day already planned. */
export function wordFor(day: string): string {
  const n = ANSWERS.length;
  return ANSWERS[(((dayNumber(day) - FIRST_DAY) % n) + n) % n]!;
}

/** right: correct place. near: in the word, elsewhere. no: not in the word, or already accounted for. */
export type Mark = 'right' | 'near' | 'no';

export function scoreGuess(guess: string, word: string): Mark[] {
  const marks: Mark[] = Array.from(guess, (c, i) => (c === word[i] ? 'right' : 'no'));
  const left = Array.from(word).filter((_, i) => marks[i] !== 'right');
  Array.from(guess).forEach((c, i) => {
    const at = left.indexOf(c);
    if (marks[i] === 'right' || at < 0) return;
    marks[i] = 'near';
    left.splice(at, 1);
  });
  return marks;
}
