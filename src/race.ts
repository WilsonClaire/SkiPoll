import { CONFIG as C } from './config';
import type { Course } from './course';

export type GateResult = 'right' | 'wrong' | 'late' | 'missed';
export type RaceEvent =
  | { type: 'question'; gate: number }
  | { type: 'gate'; gate: number; result: GateResult }
  | { type: 'crash' }
  | { type: 'finish' };

export type RaceState = Pick<
  Race,
  'z' | 'x' | 'vx' | 'speed' | 'skiTime' | 'answerTime' | 'crashTimer' | 'asking' | 'finished' | 'questionLeft' | 'results'
>;

/**
 * The whole race with no drawing and no browser APIs, so it can be tested directly.
 * z runs downhill, x runs across the slope.
 */
export class Race {
  z = 0;
  x = 0;
  vx = 0;
  speed = 14;
  steer = 0;
  skiTime = 0;
  answerTime = 0;
  crashTimer = 0;
  asking = false;
  finished = false;
  questionLeft = 0;
  results: GateResult[] = [];

  constructor(readonly course: Course) {}

  get gateIndex() {
    return this.results.length;
  }
  get penalty() {
    return this.results.reduce((sum, r) => sum + (r === 'right' ? 0 : r === 'missed' ? C.missPenalty : C.wrongPenalty), 0);
  }
  get total() {
    return this.skiTime + this.answerTime + this.penalty;
  }

  answer(option: number): RaceEvent[] {
    if (!this.asking) return [];
    const right = option === this.course.gates[this.gateIndex]!.question.correct;
    return this.resolve(right ? 'right' : 'wrong');
  }

  step(dt: number): RaceEvent[] {
    if (this.finished) return [];
    const gate = this.course.gates[this.gateIndex];

    if (this.asking && gate) {
      this.answerTime += dt;
      this.questionLeft -= dt;
      this.z += C.slowMotionSpeed * dt;
      this.x += (gate.x - this.x) * Math.min(1, dt * 1.5);
      return this.questionLeft <= 0 ? this.resolve('late') : [];
    }

    const events: RaceEvent[] = [];
    this.skiTime += dt;
    this.crashTimer = Math.max(0, this.crashTimer - dt);

    this.vx += (this.steer * C.steerSpeed - this.vx) * Math.min(1, C.steerResponse * dt);
    this.x += this.vx * dt;
    const edge = C.pisteHalfWidth;
    if (Math.abs(this.x) > edge) {
      this.x = Math.sign(this.x) * edge;
      this.vx = 0;
    }

    // Hard turns and the deep snow at the edge both scrub speed.
    const inPowder = Math.abs(this.x) > edge - 0.4;
    const target = C.cruiseSpeed * (inPowder ? 0.6 : 1 - 0.1 * Math.abs(this.steer));
    const change = Math.sign(target - this.speed) * C.acceleration * dt;
    this.speed = Math.abs(target - this.speed) < Math.abs(change) ? target : this.speed + change;
    const before = this.z;
    this.z += this.speed * dt;

    if (!this.crashTimer) {
      const hit = this.course.obstacles.some((o) => o.z > before && o.z <= this.z && Math.abs(o.x - this.x) < C.obstacleHitRadius);
      if (hit) {
        this.speed = C.crashSpeed;
        this.crashTimer = 0.9;
        events.push({ type: 'crash' });
      }
    }

    if (gate && this.z >= gate.z - C.questionDistance) {
      if (this.z < gate.z && Math.abs(this.x - gate.x) < C.gateHalfWidth) {
        this.asking = true;
        this.questionLeft = C.answerSeconds;
        events.push({ type: 'question', gate: this.gateIndex });
      } else if (this.z >= gate.z) events.push(...this.resolve('missed'));
    }
    if (this.z >= this.course.finish) {
      this.finished = true;
      events.push({ type: 'finish' });
    }
    return events;
  }

  /** Time spent away from the page during a question still counts, up to the limit. */
  wait(seconds: number): RaceEvent[] {
    if (!this.asking) return [];
    const spent = Math.min(seconds, this.questionLeft);
    this.answerTime += spent;
    this.questionLeft -= spent;
    return this.questionLeft <= 0 ? this.resolve('late') : [];
  }

  snapshot(): RaceState {
    const { z, x, vx, speed, skiTime, answerTime, crashTimer, asking, finished, questionLeft, results } = this;
    return { z, x, vx, speed, skiTime, answerTime, crashTimer, asking, finished, questionLeft, results: [...results] };
  }

  static restore(course: Course, state: RaceState): Race {
    return Object.assign(new Race(course), state);
  }

  private resolve(result: GateResult): RaceEvent[] {
    const gate = this.gateIndex;
    this.results.push(result);
    if (this.asking) this.speed = result === 'right' ? C.boostSpeed : C.cruiseSpeed * 0.6;
    this.asking = false;
    return [{ type: 'gate', gate, result }];
  }
}
