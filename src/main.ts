import './style.css';
import csv from '../questions.csv?raw';
import { CONFIG as C } from './config';
import { createCourse } from './course';
import { DailyRuns, untilTomorrow } from './daily';
import { getStats, History } from './history';
import { loadQuestions } from './questions';
import { dateKey } from './random';
import { Race, type GateResult, type RaceEvent } from './race';
import { Scene } from './scene';
import { formatTime, shareText } from './share';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const STEP = 1 / 120;
/** Ignore taps this soon after a question appears: they were meant for steering. */
const TAP_GUARD_MS = 250;

const { questions, problems } = loadQuestions(csv);
if (problems.length) console.warn('questions.csv:\n' + problems.join('\n'));

const scene = new Scene($<HTMLCanvasElement>('slope'));
const runs = new DailyRuns(() => localStorage);
const past = new History(() => localStorage);
const LEVELS = ['', 'easy', 'medium', 'hard'];
let day = dateKey(new Date());
let race = runs.load(day) ?? new Race(createCourse(day, questions));
let mode: 'start' | 'countdown' | 'racing' | 'done' = 'start';
let countdown = 0;
let askedAt = 0;
let toastTimer = 0;

$('p-wrong').textContent = String(C.wrongPenalty);
$('p-miss').textContent = String(C.missPenalty);

/** Shows today's result if the run is used up, or else the start screen. */
function open() {
  day = dateKey(new Date());
  const saved = runs.load(day);
  race = saved ?? new Race(createCourse(day, questions));
  scene.reset();
  if (race.finished) return finish();
  mode = 'start';
  $('today').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const { streak } = getStats(past.all(), day);
  $('streak').textContent = streak ? `${streak}-day streak` : '';
  $('go').textContent = saved ? "Continue today's run" : "Start today's run";
  $('done').hidden = $('hud').hidden = true;
  $('start').hidden = false;
}

function begin() {
  // Read the saved run again: it may have been started or finished in another tab.
  open();
  if (race.finished) return;
  runs.save(day, race);
  held.clear();
  $('start').hidden = $('done').hidden = true;
  $('share').hidden = true;
  $('copy').textContent = 'Copy result';
  $('hud').hidden = false;
  $('marks').innerHTML = race.course.gates.map((_, i) => `<li class="${race.results[i] ?? ''}"></li>`).join('');
  $('penalty').textContent = race.penalty ? `+${race.penalty}s` : '';
  $('clock').textContent = formatTime(race.total);
  (document.activeElement as HTMLElement | null)?.blur();
  mode = 'countdown';
  countdown = 2.4;
}

function toast(text: string, tone: 'good' | 'bad') {
  $('toast').textContent = text;
  $('toast').className = `on ${tone}`;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => $('toast').classList.remove('on'), 2200);
}

function showQuestion() {
  const { question } = race.course.gates[race.gateIndex]!;
  // Runs saved before difficulty existed have none.
  $('topic').textContent = [question.category, LEVELS[question.difficulty]].filter(Boolean).join(', ');
  $('question').textContent = question.text;
  $('options').replaceChildren(
    ...question.options.map((text, i) => {
      const button = document.createElement('button');
      const key = document.createElement('kbd');
      key.textContent = String(i + 1);
      button.append(key, text);
      button.onclick = () => choose(i);
      return button;
    }),
  );
  askedAt = performance.now();
  $('toast').classList.remove('on');
  $('ask').hidden = false;
}

function choose(option: number) {
  if (mode === 'racing' && race.asking && performance.now() - askedAt > TAP_GUARD_MS) handle(race.answer(option));
}

const NAMES: Record<GateResult, string> = { right: 'Right', wrong: 'Wrong', late: 'Out of time', missed: 'Missed gate' };

function handle(events: RaceEvent[]) {
  if (events.length) runs.save(day, race);
  for (const e of events) {
    if (e.type === 'question') showQuestion();
    if (e.type === 'crash') toast('Crash! You lost speed.', 'bad');
    if (e.type === 'gate') {
      $('ask').hidden = true;
      $('marks').children[e.gate]!.className = e.result;
      const { question } = race.course.gates[e.gate]!;
      if (e.result === 'right') toast('Right! Speed boost.', 'good');
      else if (e.result === 'missed') toast(`Missed gate: +${C.missPenalty}s`, 'bad');
      else toast(`${NAMES[e.result]}: +${C.wrongPenalty}s. It's ${question.options[question.correct]}.`, 'bad');
      $('penalty').textContent = race.penalty ? `+${race.penalty}s` : '';
    }
    if (e.type === 'finish') finish();
  }
}

function finish() {
  mode = 'done';
  $('hud').hidden = $('start').hidden = true;
  showNext();
  $('toast').classList.remove('on');
  $('total').textContent = formatTime(race.total);
  const parts: [string, number, string][] = [
    ['Skiing', race.skiTime, ''],
    ['Answering', race.answerTime, ''],
    ['Penalties', race.penalty, 'pen'],
  ];
  $('split').innerHTML = parts
    .map(([name, s, cls]) => `<div class="${cls}"><span>${name}</span><i style="width:${(s / race.total) * 100}%"></i><span>${s.toFixed(1)}s</span></div>`)
    .join('');
  past.add({ day, total: race.total, right: race.results.filter((r) => r === 'right').length });
  showStats();
  $('review').replaceChildren(
    ...race.course.gates.map(({ question }, i) => {
      const row = document.createElement('li');
      const mark = document.createElement('i');
      const text = document.createElement('span');
      const answer = document.createElement('b');
      const result = race.results[i]!;
      mark.className = result;
      mark.title = NAMES[result];
      // A missed question stays hidden: the player never saw it.
      if (result === 'missed') text.textContent = 'Missed gate';
      else {
        answer.textContent = question.options[question.correct]!;
        text.append(`${question.text} `, answer);
      }
      row.append(mark, text);
      return row;
    }),
  );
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
  const { streak, best, average, recent } = getStats(past.all(), day);
  const facts = [
    ['Day streak', String(streak)],
    ['Best time', formatTime(best)],
    ['Average', formatTime(average)],
  ];
  $('stats').innerHTML = facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('');
  // One run is not a trend yet.
  $('recent').hidden = recent.length < 2;
  const slowest = Math.max(...recent.map((r) => r.total));
  $('recent').querySelector('ol')!.innerHTML = recent
    .map((r) => {
      const [y, m, d] = r.day.split('-').map(Number);
      const date = new Date(y!, m! - 1, d!);
      const label = `${date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}: ${formatTime(r.total)}, ${r.right} right`;
      return `<li class="${r.day === day ? 'now' : ''}" title="${label}">${formatTime(r.total).slice(0, -2)}<i style="height:${(r.total / slowest) * 60}px"></i>${m}/${d}</li>`;
    })
    .join('');
}

async function copy() {
  const text = shareText(day, race.total, race.results, getStats(past.all(), day).streak, import.meta.env.VITE_SITE_URL);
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

/** Active steering inputs, newest last, so sliding between keys feels right. */
const held = new Map<string | number, -1 | 1>();
const KEYS: Record<string, -1 | 1> = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
const press = (id: string | number, dir: -1 | 1) => {
  held.delete(id);
  held.set(id, dir);
};
addEventListener('keydown', (e) => {
  const dir = KEYS[e.code];
  if (dir && mode !== 'done') {
    e.preventDefault();
    if (!e.repeat) press(e.code, dir);
  }
  if (!e.repeat && ['1', '2', '3'].includes(e.key)) choose(Number(e.key) - 1);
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
  const elapsed = (now - last) / 1000;
  const dt = Math.min(0.25, elapsed);
  last = now;
  if (mode === 'countdown') {
    countdown -= dt;
    $('count').textContent = countdown > 0 ? String(Math.ceil(countdown / 0.8)) : '';
    if (countdown <= 0) {
      mode = 'racing';
      spare = 0;
      if (race.asking) showQuestion();
    }
  }
  if (mode === 'racing') {
    race.steer = [...held.values()].at(-1) ?? 0;
    spare += dt;
    // The browser stops drawing hidden tabs. Charge that time, so leaving to look up an answer never helps.
    if (elapsed > dt) handle(race.wait(elapsed - dt));
    while (spare >= STEP && mode === 'racing') {
      spare -= STEP;
      handle(race.step(STEP));
    }
    $('clock').textContent = formatTime(race.total);
    if (race.asking) ($('left').firstElementChild as HTMLElement).style.transform = `scaleX(${race.questionLeft / C.answerSeconds})`;
  }
  scene.draw(race, dt);
  requestAnimationFrame(frame);
}
open();
requestAnimationFrame(frame);

addEventListener('pagehide', () => mode === 'racing' && runs.save(day, race));
setInterval(() => {
  if (mode === 'racing') runs.save(day, race);
  else if (mode === 'done') showNext();
  else if (mode === 'start' && dateKey(new Date()) !== day) open();
}, 1000);

// While developing, run resetToday() in the browser console to play again.
if (import.meta.env.DEV) Object.assign(window, { currentRace: () => race, resetToday: () => (runs.clear(), open()) });
