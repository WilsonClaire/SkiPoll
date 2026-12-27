import { CONFIG as C, slopeSpeed } from './config';
import type { Course } from './course';

export type RaceEvent = { type: 'gate'; gate: number; got: boolean } | { type: 'crash'; closed: boolean } | { type: 'finish' };
export type RaceState = Pick<Race, 'z' | 'x' | 'vx' | 'speed' | 'crashTimer' | 'finished' | 'got' | 'hits' | 'closedGate'>;

/**
 * The skiing with no drawing and no browser APIs, so it can be tested directly.
 * z runs downhill, x runs across the slope.
 */
export class Race {
  z = 0;
  x = 0;
  vx = 0;
  speed = 14;
  steer = 0;
  crashTimer = 0;
  finished = false;
  /** For each gate passed so far: did the skier get its letter? */
  got: boolean[] = [];
  /** Crashes since the last gate. */
  hits = 0;
  /** The latest gate closed by crashing, or -1. */
  closedGate = -1;

  constructor(readonly course: Course) {}

  /** The collected letters, with null for a gate missed or not reached yet. */
  get letters(): (string | null)[] {
    return this.course.gates.map((g, i) => (this.got[i] ? g.letter : null));
  }

  step(dt: number): RaceEvent[] {
    if (this.finished) return [];
    const events: RaceEvent[] = [];
    this.crashTimer = Math.max(0, this.crashTimer - dt);
    const steer = this.crashTimer ? 0 : this.steer;

    this.vx += (steer * C.steerSpeed - this.vx) * Math.min(1, C.steerResponse * dt);
    this.x += this.vx * dt;
    const edge = C.pisteHalfWidth;
    if (Math.abs(this.x) > edge) {
      this.x = Math.sign(this.x) * edge;
      this.vx = 0;
    }

    const target = slopeSpeed(this.z / this.course.finish);
    const change = Math.sign(target - this.speed) * C.acceleration * dt;
    this.speed = Math.abs(target - this.speed) < Math.abs(change) ? target : this.speed + change;
    const before = this.z;
    this.z += this.speed * dt;

    if (!this.crashTimer) {
      const hit = this.course.obstacles.some((o) => o.z > before && o.z <= this.z && Math.abs(o.x - this.x) < C.obstacleHitRadius);
      if (hit) {
        this.speed *= C.crashSpeed;
        this.crashTimer = C.crashSeconds;
        this.hits++;
        const closed = this.hits === C.hitsToClose && this.got.length < this.course.gates.length;
        if (closed) this.closedGate = this.got.length;
        events.push({ type: 'crash', closed });
      }
    }

    const gate = this.course.gates[this.got.length];
    if (gate && this.z >= gate.z) {
      const got = this.closedGate !== this.got.length && Math.abs(this.x - gate.x) < C.gateHalfWidth;
      events.push({ type: 'gate', gate: this.got.length, got });
      this.got.push(got);
      this.hits = 0;
    }
    if (this.z >= this.course.finish) {
      this.finished = true;
      events.push({ type: 'finish' });
    }
    return events;
  }

  snapshot(): RaceState {
    const { z, x, vx, speed, crashTimer, finished, got, hits, closedGate } = this;
    return { z, x, vx, speed, crashTimer, finished, got: [...got], hits, closedGate };
  }

  static restore(course: Course, state: RaceState): Race {
    return Object.assign(new Race(course), state);
  }
}
