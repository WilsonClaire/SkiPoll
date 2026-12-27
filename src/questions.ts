import { shuffle, type Rng } from './random';

export interface Question {
  category: string;
  text: string;
  answer: string;
  wrong: [string, string];
}

export interface GateQuestion {
  category: string;
  text: string;
  options: string[];
  correct: number;
}

const HEADER = ['category', 'question', 'answer', 'wrong1', 'wrong2'];
const MAX_QUESTION = 60;
const MAX_ANSWER = 20;

/** Reads CSV as spreadsheet apps export it: quoted cells, "" for a quote, any line ending. */
export function parseCsv(text: string): { line: number; cells: string[] }[] {
  const rows: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let start = 1;
  const endRow = () => {
    cells.push(cell.trim());
    if (cells.some(Boolean)) rows.push({ line: start, cells });
    cells = [];
    cell = '';
  };
  const src = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (c === '\n') line++;
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      cells.push(cell.trim());
      cell = '';
    } else if (c === '\n') {
      endRow();
      start = line;
    } else cell += c;
  }
  endRow();
  return rows;
}

/** Returns every usable question, plus a readable list of what is wrong with the rest. */
export function loadQuestions(csv: string): { questions: Question[]; problems: string[] } {
  const [header, ...rows] = parseCsv(csv);
  const problems: string[] = [];
  const questions: Question[] = [];
  const seen = new Set<string>();
  if (header?.cells.join() !== HEADER.join()) {
    return { questions, problems: [`Line 1: the header must be ${HEADER.join(',')}`] };
  }
  for (const { line, cells } of rows) {
    const [category = '', text = '', answer = '', wrong1 = '', wrong2 = ''] = cells;
    const options = [answer, wrong1, wrong2];
    const found: string[] = [];
    if (cells.length !== HEADER.length)
      found.push(`expected ${HEADER.length} columns, found ${cells.length} (put quotes around text that contains a comma)`);
    else if (cells.some((c) => !c)) found.push('has an empty cell');
    if (text.length > MAX_QUESTION) found.push(`question is over ${MAX_QUESTION} characters`);
    if (options.some((o) => o.length > MAX_ANSWER)) found.push(`an answer is over ${MAX_ANSWER} characters`);
    if (new Set(options.map((o) => o.toLowerCase())).size < 3) found.push('two answers are the same');
    if (seen.has(text.toLowerCase())) found.push('question appears twice');
    seen.add(text.toLowerCase());
    if (found.length) problems.push(...found.map((f) => `Line ${line}: ${f}`));
    else questions.push({ category, text, answer, wrong: [wrong1, wrong2] });
  }
  return { questions, problems };
}

/** Picks questions by going round the categories, so no topic takes over a run. */
export function pickQuestions(bank: readonly Question[], count: number, rng: Rng): GateQuestion[] {
  if (bank.length < count) throw new Error(`Need at least ${count} questions, found ${bank.length}`);
  const categories = shuffle([...new Set(bank.map((q) => q.category))].sort(), rng);
  const piles = categories.map((c) => shuffle(bank.filter((q) => q.category === c), rng));
  const picked: Question[] = [];
  for (let i = 0; picked.length < count; i++) {
    const q = piles[i % piles.length]!.pop();
    if (q) picked.push(q);
  }
  return picked.map((q) => {
    const options = shuffle([q.answer, ...q.wrong], rng);
    return { category: q.category, text: q.text, options, correct: options.indexOf(q.answer) };
  });
}
