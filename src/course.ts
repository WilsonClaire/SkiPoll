import { CONFIG as C } from './config';
import { dayNumber } from './history';
import { createRng } from './random';
import { pickQuestions, type GateQuestion, type Question } from './questions';

export interface Gate {
  z: number;
  x: number;
  question: GateQuestion;
}
export interface Obstacle {
  z: number;
  x: number;
  kind: 'tree' | 'rock';
}
export interface Course {
  gates: Gate[];
  obstacles: Obstacle[];
  finish: number;
}

/** Obstacles stay this far from the straight line between gates, so a clean run always exists. */
export const CLEAR_LINE = 3;

export function createCourse(day: string, bank: readonly Question[]): Course {
  const rng = createRng(`course:${day}`);
  const questions = pickQuestions(bank, C.gates, dayNumber(day), createRng(`questions:${day}`));
  let side = rng() < 0.5 ? -1 : 1;
  const gates = questions.map((question, i) => {
    side = -side;
    return { z: C.firstGateAt + i * C.gateSpacing, x: side * (1.5 + rng() * 4), question };
  });

  const obstacles: Obstacle[] = [];
  let from = { z: 0, x: 0 };
  for (const gate of gates) {
    for (let i = 0; i < 5; i++) {
      const t = 0.3 + (i / 5) * 0.55 + rng() * 0.05;
      const line = from.x + (gate.x - from.x) * t;
      const x = (rng() * 2 - 1) * (C.pisteHalfWidth - 0.5);
      if (Math.abs(x - line) < CLEAR_LINE) continue;
      obstacles.push({ z: from.z + (gate.z - from.z) * t, x, kind: rng() < 0.65 ? 'tree' : 'rock' });
    }
    from = gate;
  }
  return { gates, obstacles, finish: from.z + C.finishAfterLastGate };
}
