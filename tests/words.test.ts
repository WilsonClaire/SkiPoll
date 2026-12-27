import { describe, expect, it } from 'vitest';
import { shareText } from '../src/share';
import { ANSWERS, isWord, scoreGuess, WORD_LENGTH, wordFor } from '../src/words';

const marks = (guess: string, word: string) => scoreGuess(guess, word).map((m) => ({ right: 'R', near: 'o', no: '.' })[m]).join('');

describe('word lists', () => {
  it('has clean, unique eight-letter answers', () => {
    expect(ANSWERS.filter((w) => !/^[a-z]{8}$/.test(w))).toEqual([]);
    expect(new Set(ANSWERS).size).toBe(ANSWERS.length);
    expect(ANSWERS.length).toBeGreaterThan(365);
    expect(ANSWERS.every((w) => w.length === WORD_LENGTH && isWord(w))).toBe(true);
  });
  it('accepts real words and rejects nonsense', () => {
    expect(isWord('mountain')).toBe(true);
    expect(isWord('zzzzzzzz')).toBe(false);
  });
  it('gives the same word all day and a new one tomorrow', () => {
    expect(wordFor('2027-01-05')).toBe(wordFor('2027-01-05'));
    expect(wordFor('2027-01-05')).not.toBe(wordFor('2027-01-06'));
    expect(wordFor('2020-01-01')).toHaveLength(WORD_LENGTH);
  });
});

describe('scoreGuess', () => {
  it('marks places, wrong places and misses', () => {
    expect(marks('mountain', 'mountain')).toBe('RRRRRRRR');
    expect(marks('fountain', 'mountain')).toBe('.RRRRRRR');
    expect(marks('triangle', 'integral')).toBe('oooooooo');
  });
  it('does not promise more copies of a letter than the word has', () => {
    // One E in "backbone", placed last: the other two Es must not light up.
    expect(marks('eeeeeeee', 'backbone')).toBe('.......R');
    // "addition" has two Ds; the third is a miss.
    expect(marks('dddxxxxx', 'addition')).toBe('.RR.....');
    expect(marks('dxxxxxxd', 'addition')).toBe('o......o');
  });
});

describe('sharing', () => {
  it('shows guesses and letters without giving anything away', () => {
    const text = shareText({ day: '2027-01-01', word: 'mountain', guesses: ['fountain', 'mountain'], letters: 4, streak: 3, link: 'https://example.com/' });
    expect(text).toBe('SkiPoll 2027-01-01\n⛷️ 4/6 letters · 2/6 guesses · 3-day streak\n⬜🟩🟩🟩🟩🟩🟩🟩\n🟩🟩🟩🟩🟩🟩🟩🟩\nhttps://example.com/');
  });
  it('shows X when the word was not found', () => {
    expect(shareText({ day: '2027-01-01', word: 'mountain', guesses: Array(6).fill('fountain'), letters: 0 })).toContain('0/6 letters · X/6 guesses');
  });
});
