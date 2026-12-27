import './style.css';
import { CONFIG as C } from './config';
import { createCourse } from './course';
import { DailyRuns, untilTomorrow, type Game } from './daily';
import { getStats, History } from './history';
import { dateKey } from './random';
import { Race, type RaceEvent } from './race';
import { Scene } from './scene';
import { shareText } from './share';
import { isWord, scoreGuess, WORD_LENGTH, wordFor, type Mark } from './words';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const STEP = 1 / 120;
const KEYBOARD = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const SAYS: Record<Mark, string> = { right: 'right place', near: 'in the word, wrong place', no: 'not in the word' };
/** Long enough to see the last guess marked before the result covers it. */
const REVEAL_MS = 1500;

const scene = new Scene($<HTMLCanvasElement>('slope'));
const runs = new DailyRuns(() => localStorage);
const past = new History(() => localStorage);
let day = dateKey(new Date());
let game = newGame();
let typed = '';
let mode: 'start' | 'countdown' | 'racing' | 'word' | 'reveal' | 'done' = 'start';
let countdown = 0;
let toastTimer = 0;

function newGame(): Game {
  return { race: new Race(createCourse(day, wordFor(day))), guesses: [] };
}
const word = () => game.race.course.word;
const collected = () => game.race.letters.filter((l) => l !== null);
const solved = () => game.guesses.at(-1) === word();
const over = () => solved() || game.guesses.length >= C.guesses;
const save = () => runs.save(day, game);

/** Shows whatever today's game is up to: the start, the word or the result. */
function open() {
  day = dateKey(new Date());
  const saved = runs.load(day);
  game = saved ?? newGame();
  typed = '';
  scene.reset();
  $('hud').hidden = $('word').hidden = $('done').hidden = $('start').hidden = true;
  if (game.race.finished) return over() ? finish() : openWord();
  mode = 'start';
  $('today').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const { streak } = getStats(past.all(), day);
  $('streak').textContent = streak ? `${streak}-day streak` : '';
  $('go').textContent = saved ? "Continue today's run" : "Start today's run";
  $('start').hidden = false;
}

function begin() {
  // Read the saved game again: it may have been started or finished in another tab.
  open();
  if (game.race.finished) return;
  save();
  held.clear();
  $('start').hidden = true;
  $('hud').hidden = false;
  showLetters();
  (document.activeElement as HTMLElement | null)?.blur();
  mode = 'countdown';
  countdown = 2.4;
}

function toast(text: string, tone: 'good' | 'bad') {
  $('toast').textContent = text;
  $('toast').className = `on ${tone}`;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => $('toast').classList.remove('on'), 1600);
}

function showLetters() {
  const { race } = game;
  $('hud').innerHTML = race.letters
    .map((letter, i) => {
      const state = letter ? 'near' : i < race.got.length || i === race.closedGate ? 'missed' : '';
      return `<li class="${state}" aria-label="${letter ?? (state ? 'missed' : 'not reached')}">${letter ?? (state ? '–' : '')}</li>`;
    })
    .join('');
}

function handle(events: RaceEvent[]) {
  for (const e of events) {
    if (e.type === 'crash') {
      const { hits, got, course } = game.race;
      const warn = hits === C.hitsToClose - 1 && got.length < course.gates.length;
      toast(e.closed ? 'Gate closed! No letter.' : warn ? 'Crash! One more closes the gate.' : 'Crash!', 'bad');
      showLetters();
    }
    if (e.type === 'gate') {
      showLetters();
      if (e.got) toast(`You got ${game.race.letters[e.gate]!.toUpperCase()}`, 'good');
      else if (game.race.closedGate !== e.gate) toast('Missed gate', 'bad');
    }
    if (e.type === 'finish') openWord();
  }
  if (events.length) save();
}

function openWord() {
  mode = 'word';
  $('hud').hidden = true;
  $('toast').classList.remove('on');
  const letters = collected().sort();
  $('have').textContent = letters.length
    ? `Today's word has ${letters.length === 1 ? 'this letter' : `these ${letters.length} letters`}`
    : 'No letters today. You can still find the word!';
  $('letters').innerHTML = letters.map((l) => `<li class="near">${l}</li>`).join('');
  $('word').hidden = false;
  showBoard();
}

const tile = (letter: string, mark?: Mark) =>
  `<i class="${mark ?? (letter ? 'typed' : '')}"${mark ? ` role="img" aria-label="${letter}, ${SAYS[mark]}"` : ''}>${letter}</i>`;
const guessRow = (guess: string) => scoreGuess(guess, word()).map((mark, i) => tile(guess[i]!, mark)).join('');

function showBoard(fresh = false) {
  const { guesses } = game;
  $('board').innerHTML = Array.from({ length: C.guesses }, (_, row) => {
    const guess = guesses[row];
    if (guess) return `<div class="${fresh && row === guesses.length - 1 ? 'fresh' : ''}">${guessRow(guess)}</div>`;
    const text = row === guesses.length ? typed : '';
    return `<div>${Array.from({ length: WORD_LENGTH }, (_, i) => tile(text[i] ?? '')).join('')}</div>`;
  }).join('');
  showKeys();
}

/** Collected letters start out marked, because the player already knows they are in the word. */
function showKeys() {
  const best = new Map<string, Mark>(collected().map((l) => [l, 'near']));
  for (const guess of game.guesses)
    scoreGuess(guess, word()).forEach((mark, i) => {
      const letter = guess[i]!;
      if (mark === 'right' || !best.has(letter) || (mark === 'near' && best.get(letter) === 'no')) best.set(letter, mark);
    });
  const key = (k: string, label = k) => {
    const mark = best.get(k);
    return `<button data-key="${k}" class="${mark ?? ''}" aria-label="${mark ? `${k}, ${SAYS[mark]}` : k}">${label}</button>`;
  };
  $('keys').innerHTML = KEYBOARD.map((row, i) => {
    const keys = Array.from(row, (k) => key(k)).join('');
    return `<div>${i === 2 ? key('enter', 'Enter') + keys + key('backspace', 'Del') : keys}</div>`;
  }).join('');
}

function type(key: string) {
  if (mode !== 'word') return;
  if (key === 'enter') return guess();
  if (key === 'backspace') typed = typed.slice(0, -1);
  else if (typed.length < WORD_LENGTH) typed += key;
  showBoard();
}

function guess() {
  // Another tab may have used some guesses.
  const saved = runs.load(day);
  if (saved && saved.guesses.length > game.guesses.length) return open();
  const problem =
    typed.length < WORD_LENGTH ? 'Needs eight letters' : !isWord(typed) ? 'Not in the word list' : game.guesses.includes(typed) ? 'Already tried' : '';
  if (problem) {
    toast(problem, 'bad');
    const row = $('board').children[game.guesses.length]!;
    row.classList.remove('shake');
    void (row as HTMLElement).offsetWidth; // Restarts the animation.
    row.classList.add('shake');
    return;
  }
  game.guesses.push(typed);
  typed = '';
  save();
  showBoard(true);
  if (!over()) return;
  mode = 'reveal';
  setTimeout(finish, REVEAL_MS);
}

function finish() {
  mode = 'done';
  $('hud').hidden = $('start').hidden = $('word').hidden = true;
  $('toast').classList.remove('on');
  const letters = collected().length;
  const count = game.guesses.length;
  past.add({ day, solved: solved(), guesses: count, letters });
  $('verdict').textContent = solved() ? 'You found the word' : 'Out of guesses. The word was';
  $('answer').textContent = word();
  $('score').innerHTML =
    `<span><b>${solved() ? count : 'X'}/${C.guesses}</b> guesses</span><span><b>${letters}/${C.gates}</b> letters collected</span>`;
  $('final').innerHTML = game.guesses.map((g) => `<div>${guessRow(g)}</div>`).join('');
  $('copy').textContent = 'Copy result';
  $('share').hidden = true;
  showNext();
  showStats();
  $('done').hidden = false;
  $('done').scrollTop = 0;
}

/** After midnight the result stays up, so it can still be copied, beside a way to the new course. */
function showNext() {
  const now = new Date();
  const isNewDay = dateKey(now) !== day;
  $('next').hidden = isNewDay;
  $('fresh').hidden = !isNewDay;
  $('next').textContent = `Next course in ${untilTomorrow(now)}`;
}

function showStats() {
  const stats = getStats(past.all(), day);
  const facts = [
    ['Day streak', stats.streak],
    ['Solved', `${stats.solved} of ${stats.played}`],
    ['Avg letters', stats.letters.toFixed(1)],
  ];
  $('stats').innerHTML = facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('');
  // One game is not a pattern yet.
  $('spread').hidden = stats.played < 2 || !stats.solved;
  const most = Math.max(1, ...stats.spread);
  $('spread').querySelector('ol')!.innerHTML = stats.spread
    .map((n, i) => {
      const now = solved() && game.guesses.length === i + 1;
      return `<li class="${now ? 'now' : ''}"><span>${i + 1}</span><div><i style="width:${(n / most) * 100}%"></i><span>${n}</span></div></li>`;
    })
    .join('');
}

async function copy() {
  const text = shareText({
    day,
    word: word(),
    guesses: game.guesses,
    letters: collected().length,
    streak: getStats(past.all(), day).streak,
    link: import.meta.env.VITE_SITE_URL,
  });
  try {
    await navigator.clipboard.writeText(text);
    $('copy').textContent = 'Copied';
  } catch {
    // Some browsers and embedded pages refuse clipboard access: offer the text instead.
    const box = $<HTMLTextAreaElement>('share');
    box.value = text;
    box.hidden = false;
    box.focus();
    box.select();
    $('copy').textContent = 'Select and copy below';
  }
}

$('go').onclick = begin;
$('copy').onclick = copy;
$('fresh').onclick = open;
$('keys').onclick = (e) => {
  const key = (e.target as HTMLElement).closest('button')?.dataset.key;
  if (key) type(key);
};

/** Active steering inputs, newest last, so sliding between keys feels right. */
const held = new Map<string | number, -1 | 1>();
const KEYS: Record<string, -1 | 1> = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
const press = (id: string | number, dir: -1 | 1) => {
  held.delete(id);
  held.set(id, dir);
};
addEventListener('keydown', (e) => {
  const dir = KEYS[e.code];
  if (dir && (mode === 'countdown' || mode === 'racing')) {
    e.preventDefault();
    if (!e.repeat) press(e.code, dir);
  }
  if (mode !== 'word' || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (/^([a-z]|enter|backspace)$/.test(key)) {
    // Stops Enter from also pressing whichever on-screen key was tapped last.
    e.preventDefault();
    if (key === 'backspace' || !e.repeat) type(key);
  }
});
addEventListener('keyup', (e) => held.delete(e.code));
addEventListener('blur', () => held.clear());
const slope = $('slope');
const side = (e: PointerEvent) => (e.clientX < innerWidth / 2 ? -1 : 1);
slope.addEventListener('pointerdown', (e) => {
  slope.setPointerCapture(e.pointerId);
  press(e.pointerId, side(e));
});
slope.addEventListener('pointermove', (e) => {
  if (held.has(e.pointerId) && held.get(e.pointerId) !== side(e)) press(e.pointerId, side(e));
});
for (const type of ['pointerup', 'pointercancel'] as const)
  slope.addEventListener(type, (e) => held.delete(e.pointerId));

let last = performance.now();
let spare = 0;
function frame(now: number) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (mode === 'countdown') {
    countdown -= dt;
    $('count').textContent = countdown > 0 ? String(Math.ceil(countdown / 0.8)) : '';
    if (countdown <= 0) {
      mode = 'racing';
      spare = 0;
    }
  }
  if (mode === 'racing') {
    game.race.steer = [...held.values()].at(-1) ?? 0;
    spare += dt;
    while (spare >= STEP && mode === 'racing') {
      spare -= STEP;
      handle(game.race.step(STEP));
    }
  }
  scene.draw(game.race, dt);
  requestAnimationFrame(frame);
}
open();
requestAnimationFrame(frame);

addEventListener('pagehide', () => mode === 'racing' && save());
setInterval(() => {
  if (mode === 'racing') save();
  else if (mode === 'done') showNext();
  else if (mode === 'start' && dateKey(new Date()) !== day) open();
}, 1000);

// The preview build, used for tuning, can be replayed. The public build never can.
if (import.meta.env.MODE === 'preview')
  for (const id of ['word', 'done']) {
    const again = document.createElement('button');
    again.textContent = 'Play again (preview only)';
    again.style.cssText = 'width:100%;margin-top:12px';
    again.onclick = () => (runs.clear(), open());
    $(id).firstElementChild!.append(again);
  }

// While developing, run resetToday() in the browser console to play again.
if (import.meta.env.DEV) Object.assign(window, { currentGame: () => game, resetToday: () => (runs.clear(), open()) });
