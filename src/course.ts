import { CONFIG as C, slopeSpeed } from './config';
import { createRng, shuffle, type Rng } from './random';
import { Race } from './race';

export interface Gate {
  z: number;
  x: number;
  letter: string;
}
export interface Obstacle {
  z: number;
  x: number;
  kind: 'tree' | 'rock';
}
export interface Course {
  word: string;
  gates: Gate[];
  obstacles: Obstacle[];
  finish: number;
}

/** Six of the word's eight letters are on offer, in a mixed order. */
export function createCourse(day: string, word: string): Course {
  const rng = createRng(`course:${day}`);
  const letters = shuffle(Array.from(word), rng).slice(0, C.gates);
  let side = rng() < 0.5 ? -1 : 1;
  const gates = letters.map((letter, i) => {
    side = -side;
    const x = side * (C.gateMinOffset + rng() * (C.gateMaxOffset - C.gateMinOffset));
    return { z: C.firstGateAt + i * C.gateSpacing, x, letter };
  });
  const finish = gates.at(-1)!.z + C.finishAfterLastGate;

  // Every course must be possible: throw away any layout
  // that a simulated skier cannot get down cleanly, collecting all six letters.
  for (let i = 0; i < 100; i++) {
    const course = { word, gates, obstacles: placeObstacles(gates, rng), finish };
    if (canBeSkied(course)) return course;
  }
  return { word, gates, obstacles: [], finish };
}

function placeObstacles(gates: readonly Gate[], rng: Rng): Obstacle[] {
  const edge = C.pisteHalfWidth - 0.5;
  const obstacles: Obstacle[] = [];
  const add = (z: number, x: number) =>
    obstacles.push({ z, x: Math.max(-edge, Math.min(edge, x)), kind: rng() < 0.6 ? 'tree' : 'rock' });
  let from = { z: 20, x: 0 };
  for (const gate of gates) {
    const at = (t: number) => ({ z: from.z + (gate.z - from.z) * t, x: from.x + (gate.x - from.x) * t });
    const inside = Math.sign(from.x - gate.x);
    // One on the direct line, two guarding the gate, one anywhere.
    const middle = at(0.42 + rng() * 0.16);
    add(middle.z, middle.x + (rng() - 0.5) * 2);
    add(gate.z - 10 - rng() * 5, gate.x + inside * (2 + rng()));
    add(gate.z - 5 - rng() * 4, gate.x - inside * (3 + rng()));
    add(at(0.2 + rng() * 0.1).z, (rng() * 2 - 1) * edge);
    from = gate;
  }
  return obstacles;
}

/** Skis the course under the real rules, with ordinary steering, and reports whether the run was perfect. */
export function canBeSkied(course: Course): boolean {
  const line = findLine(course);
  if (!line) return false;
  const race = new Race(course);
  while (!race.finished) {
    race.steer = Math.max(-1, Math.min(1, (line(race.z + race.speed / C.steerResponse) - race.x) * 1.6));
    if (race.step(1 / 120).some((e) => e.type === 'crash' || (e.type === 'gate' && !e.got))) return false;
  }
  return true;
}

const DZ = 2;
const DX = 0.25;

/**
 * Finds the smoothest way through every gate that touches nothing, using three quarters
 * of the skier's turning ability. Returns x for every DZ of slope, or null if there is none.
 */
function findLine(course: Course): ((z: number) => number) | null {
  const cols = Math.round((2 * C.pisteHalfWidth) / DX) + 1;
  const rows = Math.ceil(course.finish / DZ) + 1;
  const xOf = (j: number) => j * DX - C.pisteHalfWidth;
  const open = (i: number, j: number) => {
    const z = i * DZ;
    const x = xOf(j);
    if (course.obstacles.some((o) => Math.abs(o.z - z) <= DZ && Math.abs(o.x - x) < C.obstacleHitRadius + 0.35)) return false;
    return !course.gates.some((g) => Math.abs(g.z - z) <= DZ && Math.abs(g.x - x) > C.gateHalfWidth - 0.4);
  };
  let cost = Array.from({ length: cols }, (_, j) => (open(rows - 1, j) ? 0 : Infinity));
  const next: number[][] = [];
  for (let i = rows - 2; i >= 0; i--) {
    const reach = Math.floor((C.steerSpeed * 0.75 * DZ) / slopeSpeed((i * DZ) / course.finish) / DX);
    const best = new Array<number>(cols).fill(Infinity);
    const step = new Array<number>(cols).fill(-1);
    for (let j = 0; j < cols; j++) {
      if (!open(i, j)) continue;
      for (let k = Math.max(0, j - reach); k <= Math.min(cols - 1, j + reach); k++) {
        const c = cost[k]! + (k - j) ** 2;
        if (c < best[j]!) {
          best[j] = c;
          step[j] = k;
        }
      }
    }
    cost = best;
    next[i] = step;
  }
  let j = Math.round(C.pisteHalfWidth / DX);
  if (cost[j] === Infinity) return null;
  const line = [xOf(j)];
  for (let i = 0; i < rows - 1; i++) line.push(xOf((j = next[i]![j]!)));
  return (z) => {
    const i = Math.min(rows - 2, Math.max(0, Math.floor(z / DZ)));
    return line[i]! + (line[i + 1]! - line[i]!) * Math.min(1, Math.max(0, z / DZ - i));
  };
}
