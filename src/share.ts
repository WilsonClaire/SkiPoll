import { CONFIG as C } from './config';
import { scoreGuess, type Mark } from './words';

const SQUARE: Record<Mark, string> = { right: '🟩', near: '🟨', no: '⬜' };

export interface ShareInput {
  day: string;
  word: string;
  guesses: readonly string[];
  letters: number;
  streak?: number;
  link?: string;
}

/** Shows how the game went without giving away the word or any letter. */
export function shareText({ day, word, guesses, letters, streak = 0, link = '' }: ShareInput): string {
  const solved = guesses.at(-1) === word;
  return [
    `SkiPoll ${day}`,
    `⛷️ ${letters}/${C.gates} letters · ${solved ? guesses.length : 'X'}/${C.guesses} guesses${streak > 1 ? ` · ${streak}-day streak` : ''}`,
    ...guesses.map((g) => scoreGuess(g, word).map((m) => SQUARE[m]).join('')),
    link,
  ]
    .filter(Boolean)
    .join('\n');
}
