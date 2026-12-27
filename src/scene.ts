import { CONFIG as C } from './config';
import { createRng } from './random';
import type { Race } from './race';

const CAMERA_BACK = 7;
const CAMERA_HEIGHT = 3.4;
const VIEW = 150;
/** Above this speed the skier tucks and speed lines appear. */
const FAST = C.startSpeed + 4;
const GREY = '#7d7494';

const SKY = ['#8f7ccf', '#ff9e8a', '#ffd6a8'] as const;
const SNOW_FAR = '#ffd9cb';
const SNOW_NEAR = '#fff8f3';
const SHADOW = '#b9a5dd';
const INK = '#231a4b';
const RED = '#e5263c';
const BLUE = '#2457d6';

type Point = { x: number; y: number; s: number };
type Flake = { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number };
type Ctx = CanvasRenderingContext2D;

function sprite(w: number, h: number, paint: (g: Ctx) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d')!);
  return c;
}

/** Light comes from the low sun on the left, so right-hand sides are in shade. */
const treeSprite = () =>
  sprite(240, 340, (g) => {
    g.fillStyle = '#5b3347';
    g.fillRect(108, 290, 24, 46);
    for (const [top, bottom, half] of [[150, 300, 108], [82, 218, 84], [14, 134, 58]] as const) {
      const tier = new Path2D(
        `M120 ${top} Q${120 + half * 0.4} ${bottom - 45} ${120 + half} ${bottom - 8} Q120 ${bottom + 20} ${120 - half} ${bottom - 8} Q${120 - half * 0.4} ${bottom - 45} 120 ${top}Z`,
      );
      g.fillStyle = '#23606b';
      g.fill(tier);
      g.save();
      g.clip(tier);
      g.fillStyle = '#173f55';
      g.fillRect(126, top, half, bottom);
      g.fillStyle = '#fff3ea';
      g.beginPath();
      g.moveTo(120, top - 4);
      g.quadraticCurveTo(120 - half * 0.3, bottom - 62, 120 - half, bottom - 6);
      g.quadraticCurveTo(120 - half * 0.45, bottom - 34, 120 - half * 0.2, bottom - 50);
      g.quadraticCurveTo(122, bottom - 74, 120 + half * 0.35, bottom - 52);
      g.quadraticCurveTo(128, top + 40, 120, top - 4);
      g.fill();
      g.restore();
    }
  });

const rockSprite = () =>
  sprite(200, 130, (g) => {
    const rock = new Path2D('M8 126 Q14 66 58 44 Q96 8 138 38 Q188 62 194 126Z');
    g.fillStyle = '#7d6a9c';
    g.fill(rock);
    g.save();
    g.clip(rock);
    g.fillStyle = '#54427c';
    g.fill(new Path2D('M112 20 Q126 80 104 130 H200 V20Z'));
    g.fillStyle = '#fff6ef';
    g.fill(new Path2D('M20 80 Q50 34 96 14 Q150 20 180 66 Q142 50 122 66 Q92 44 72 70 Q44 62 20 80Z'));
    g.restore();
  });

/** Draws the slope from behind the skier. It only reads the race and never changes it. */
export class Scene {
  private g: Ctx;
  private w = 0;
  private h = 0;
  private f = 1;
  private horizon = 0;
  private camX = 0;
  private camZ = 0;
  private flakes: Flake[] = [];
  private trail: { x: number; z: number }[] = [];
  private tree = treeSprite();
  private rock = rockSprite();
  private forest: { x: number; z: number; size: number }[] = [];
  private calm = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d')!;
    const rng = createRng('forest');
    for (let z = 0; z < 160; z += 5)
      for (const side of [-1, 1])
        for (const lane of [0, 1])
          this.forest.push({ x: side * (13 + lane * 7 + rng() * 6), z: z + rng() * 4, size: 5 + rng() * 3.5 });
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }

  reset() {
    this.trail = [];
    this.flakes = [];
    this.camX = 0;
  }

  private resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.canvas.width = this.w * ratio;
    this.canvas.height = this.h * ratio;
    this.g.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.f = Math.min(this.h * 0.95, this.w * 0.85);
    this.horizon = this.h * 0.36;
  }

  private project(x: number, y: number, z: number): Point {
    const s = this.f / (z - this.camZ);
    return { x: this.w / 2 + (x - this.camX) * s, y: this.horizon + (CAMERA_HEIGHT - y) * s, s };
  }

  draw(race: Race, dt: number) {
    this.camX += (race.x * 0.8 - this.camX) * Math.min(1, dt * 5);
    this.camZ = race.z - CAMERA_BACK;
    this.updateSnow(race, dt);

    this.sky();
    this.ground();
    this.objects(race);
    if (race.speed > FAST && race.z > 0 && !race.finished && !this.calm.matches) this.speedLines(race);
  }

  private sky() {
    const { g, w, horizon } = this;
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    SKY.forEach((c, i) => sky.addColorStop(i / 2, c));
    g.fillStyle = sky;
    g.fillRect(0, 0, w, horizon + 2);

    const sun = { x: w * 0.2, y: horizon * 0.72, r: horizon * 0.15 };
    g.fillStyle = '#fff0cf55';
    g.beginPath();
    g.arc(sun.x, sun.y, sun.r * 1.7, 0, 7);
    g.fill();
    g.fillStyle = '#fff3d6';
    g.beginPath();
    g.arc(sun.x, sun.y, sun.r, 0, 7);
    g.fill();

    this.range(0.6, 0.5, ['#d98fb0', '#b273b0', '#ffd9c4'], 11);
    this.range(1, 0.72, ['#9a6bb8', '#6e4a9e', '#ffeadd'], 4);

    g.fillStyle = '#3f3a78';
    g.beginPath();
    g.moveTo(0, horizon + 2);
    const shift = this.camX * 3;
    for (let x = -20; x <= w + 20; x += 10) {
      const k = Math.round((x + shift) / 10);
      g.lineTo(k * 10 - shift, horizon - 5 - ((k * 7919) % 11));
      g.lineTo(k * 10 - shift + 5, horizon - 2);
    }
    g.lineTo(w, horizon + 2);
    g.fill();
  }

  /** One ridge of peaks: lit face, shaded face and a snow cap on each. */
  private range(depth: number, height: number, [lit, shade, cap]: [string, string, string], seed: number) {
    const { g, w, horizon } = this;
    const span = Math.max(220, w * 0.3) * (depth + 0.2);
    const count = Math.ceil(w / span) + 3;
    for (let i = -1; i < count; i++) {
      const tall = horizon * height * (0.62 + 0.38 * Math.abs(Math.sin(i * 2.3 + seed)));
      const x = i * span - this.camX * 2 * depth + (seed * 13) % span - span * 0.5;
      const top = horizon - tall;
      const half = span * 0.85;
      const face = new Path2D(`M${x} ${top} L${x + half} ${horizon + 1} H${x - half}Z`);
      g.fillStyle = lit;
      g.fill(face);
      g.fillStyle = shade;
      g.fill(new Path2D(`M${x} ${top} L${x + half} ${horizon + 1} H${x + half * 0.1} L${x + half * 0.16} ${top + tall * 0.6} L${x - half * 0.04} ${top + tall * 0.3}Z`));
      const c = 0.34;
      const y = top + tall * c;
      g.fillStyle = cap;
      g.fill(new Path2D(`M${x} ${top} L${x + half * c} ${y} L${x + half * 0.17} ${y - tall * 0.07} L${x + half * 0.05} ${y + tall * 0.07} L${x - half * 0.12} ${y - tall * 0.05} L${x - half * c} ${y}Z`));
    }
  }

  private ground() {
    const { g, w, h, horizon } = this;
    const snow = g.createLinearGradient(0, horizon, 0, h);
    snow.addColorStop(0, SNOW_FAR);
    snow.addColorStop(0.5, SNOW_NEAR);
    g.fillStyle = snow;
    g.fillRect(0, horizon, w, h - horizon);

    // Rolling shade bands give the slope speed; the grooming lines give it direction.
    g.fillStyle = SHADOW;
    for (let z = Math.floor(this.camZ / 12) * 12; z < this.camZ + 110; z += 12) {
      const near = Math.max(z, this.camZ + 1.2);
      if (z + 3.5 <= near) continue;
      const a = this.project(0, 0, near).y;
      const b = this.project(0, 0, z + 3.5).y;
      g.globalAlpha = 0.2 * Math.max(0, 1 - (z - this.camZ) / 110);
      g.fillRect(0, b, w, a - b);
    }
    g.globalAlpha = 0.28;
    g.strokeStyle = SHADOW;
    for (let x = -11; x <= 11; x += 1) {
      const a = this.project(x, 0, this.camZ + 1.5);
      const b = this.project(x, 0, this.camZ + 70);
      g.lineWidth = Math.abs(x) === 11 ? 5 : 1.5;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  private objects(race: Race) {
    const { g } = this;
    const items: { z: number; draw: () => void }[] = [];
    const add = (z: number, draw: () => void) => {
      const d = z - this.camZ;
      if (d > 1 && d < VIEW) items.push({ z, draw });
    };

    const lap = 160;
    const base = Math.floor(this.camZ / lap) * lap;
    for (const t of this.forest)
      for (const start of [base, base + lap]) add(t.z + start, () => this.image(this.tree, t.x, t.z + start, t.size));
    for (const o of race.course.obstacles)
      add(o.z, () => (o.kind === 'tree' ? this.image(this.tree, o.x, o.z, C.treeHeight) : this.image(this.rock, o.x, o.z, C.rockHeight)));
    race.course.gates.forEach((gate, i) => {
      const closed = race.closedGate === i;
      const label = closed ? 'Closed' : race.got[i] ? gate.letter.toUpperCase() : '?';
      add(gate.z, () => this.gate(gate.x, gate.z, closed ? GREY : i % 2 ? BLUE : RED, label, C.gateHalfWidth));
    });
    add(race.course.finish, () => this.gate(0, race.course.finish, INK, 'Finish', C.pisteHalfWidth));
    add(race.z, () => this.skier(race));

    items.sort((a, b) => b.z - a.z);
    for (const item of items) {
      const d = item.z - this.camZ;
      // Fade in from the haze, and fade out just before passing the camera.
      g.globalAlpha = Math.min(1, (VIEW - d) / 40, item.z === race.z ? 1 : (d - 1) / 2.5);
      item.draw();
    }
    g.globalAlpha = 1;
  }

  private image(img: HTMLCanvasElement, x: number, z: number, height: number) {
    const { g } = this;
    const p = this.project(x, 0, z);
    const h = height * p.s;
    const w = (h * img.width) / img.height;
    g.fillStyle = SHADOW;
    g.beginPath();
    g.ellipse(p.x + w * 0.35, p.y, w * 0.6, Math.max(1, h * 0.05), 0, 0, 7);
    g.fill();
    g.drawImage(img, p.x - w / 2, p.y - h * 0.97, w, h);
  }

  private gate(x: number, z: number, color: string, label: string, half: number) {
    const { g } = this;
    const tall = 3.9;
    const a = this.project(x - half, 0, z);
    const b = this.project(x + half, 0, z);
    const s = a.s;
    g.fillStyle = SHADOW;
    for (const p of [a, b]) g.fillRect(p.x, p.y - s * 0.05, s * 1.6, s * 0.12);
    g.fillStyle = color;
    for (const p of [a, b]) {
      g.fillRect(p.x - s * 0.08, p.y - tall * s, s * 0.16, tall * s);
      g.fillRect(p.x - s * 0.08 + (p === a ? -s * 0.8 : 0), p.y - 1.9 * s, s * 0.96, s * 1.1);
    }
    // Once the skier is through, only the poles sweep past; the banner would fill the screen.
    if (z - this.camZ < CAMERA_BACK) return;
    const top = a.y - tall * s;
    const width = b.x - a.x;
    g.fillRect(a.x - s * 0.08, top, width + s * 0.16, s * 1.05);
    g.fillStyle = '#ffffff30';
    g.fillRect(a.x - s * 0.08, top, width + s * 0.16, s * 0.14);
    const size = Math.min(s * 0.72, (width * 1.55) / label.length);
    if (size < 5) return;
    g.fillStyle = '#fff';
    g.font = `400 ${size}px "Lilita One", Figtree, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, (a.x + b.x) / 2, top + s * 0.58);
  }

  private skier(race: Race) {
    const { g } = this;
    this.drawTrail();
    const p = this.project(race.x, 0, race.z);
    const turn = race.vx / C.steerSpeed;
    const crash = race.crashTimer > 0 ? Math.sin(race.crashTimer * 22) * race.crashTimer * 0.45 : 0;
    const u = p.s; // one unit is roughly a metre
    g.save();
    g.translate(p.x, p.y);
    g.fillStyle = '#a48fd0';
    g.beginPath();
    g.ellipse(u * 0.35, 0, u * 0.95, u * 0.16, 0, 0, 7);
    g.fill();
    g.scale(u, u);
    g.lineCap = 'round';
    g.lineJoin = 'round';

    const line = (color: string, width: number, ...pts: [number, number][]) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    };

    // Skis stay on the snow and point into the turn; the body leans over them.
    for (const side of [-1, 1]) line(BLUE, 0.15, [side * 0.42 - turn * 0.35, 0.42], [side * 0.24 + turn * 0.6, -0.42]);
    g.rotate(turn * 0.32 + crash);
    const crouch = race.speed > FAST && !race.finished ? 0.16 : 0;
    const hip = -0.8 + crouch;
    const neck = hip - 0.62 + crouch * 0.4;
    for (const side of [-1, 1])
      line(side < 0 ? '#3a56a8' : INK, 0.25, [side * 0.22, -0.1], [side * 0.29, -0.45 + crouch / 2], [side * 0.14, hip]);
    for (const side of [-1, 1]) {
      const hand: [number, number] = [side * (0.68 + crouch * 0.5), hip - 0.05];
      line('#6b5a86', 0.05, hand, [side * 0.92, 0.02]);
      line(side < 0 ? '#ff5a5f' : '#b3142a', 0.2, [side * 0.26, neck + 0.12], [side * 0.55, neck + 0.4], hand);
      line('#ffd9a0', 0.17, hand, hand);
    }
    const torso = new Path2D(`M-.33 ${hip + 0.08} Q-.42 ${neck + 0.2} -.24 ${neck} H.24 Q.42 ${neck + 0.2} .33 ${hip + 0.08}Z`);
    g.fillStyle = RED;
    g.fill(torso);
    g.save();
    g.clip(torso);
    g.fillStyle = '#b3142a';
    g.fillRect(0.12, neck, 0.4, 1);
    g.restore();
    g.fillStyle = '#fff';
    g.beginPath();
    g.roundRect(-0.19, neck + 0.14, 0.38, 0.36, 0.05);
    g.fill();
    g.fillStyle = INK;
    g.font = '400 .3px "Lilita One", Figtree, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('7', 0, neck + 0.33);

    g.fillStyle = '#ffc93c';
    g.beginPath();
    g.arc(0, neck - 0.2, 0.25, 0, 7);
    g.fill();
    g.fillStyle = '#e09a1f';
    g.beginPath();
    g.arc(0, neck - 0.2, 0.25, -1.2, 1.4);
    g.fill();
    line(INK, 0.08, [-0.24, neck - 0.17], [0.24, neck - 0.17]);
    g.restore();
    this.drawSnow();
  }

  private drawTrail() {
    const { g } = this;
    g.strokeStyle = SHADOW;
    for (const side of [-0.22, 0.22]) {
      g.beginPath();
      let started = false;
      for (const t of this.trail) {
        if (t.z < this.camZ + 1.2) continue;
        const p = this.project(t.x + side, 0, t.z);
        if (started) g.lineTo(p.x, p.y);
        else g.moveTo(p.x, p.y);
        started = true;
      }
      g.lineWidth = 5;
      g.stroke();
    }
  }

  private updateSnow(race: Race, dt: number) {
    const last = this.trail.at(-1);
    if (!last || race.z - last.z > 0.3) this.trail.push({ x: race.x, z: race.z });
    if (this.trail.length > 60) this.trail.shift();

    const turn = race.vx / C.steerSpeed;
    const amount = race.crashTimer > C.crashSeconds * 0.65 ? 6 : Math.abs(turn) > 0.35 ? 2 : 0;
    if (!race.finished)
      for (let i = 0; i < amount && this.flakes.length < 160; i++)
        this.flakes.push({
          x: race.x - turn * 0.4 + (Math.random() - 0.5) * 0.6, y: 0.1, z: race.z - 0.2,
          vx: -turn * 4 + (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, vz: race.speed * 0.75, life: 0.6,
        });
    for (const s of this.flakes) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.vy -= 9 * dt;
      s.life -= dt;
    }
    this.flakes = this.flakes.filter((s) => s.life > 0 && s.y > 0 && s.z > this.camZ + 1);
  }

  private drawSnow() {
    const { g } = this;
    for (const s of this.flakes) {
      const p = this.project(s.x, s.y, s.z);
      g.globalAlpha = Math.min(1, s.life * 2.5);
      g.fillStyle = s.vx > 0 ? '#fff' : '#d9caee';
      g.beginPath();
      g.arc(p.x, p.y, Math.max(1, p.s * 0.07), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  private speedLines(race: Race) {
    const { g, w, h, horizon } = this;
    const strength = (race.speed - FAST) / (C.endSpeed - FAST);
    g.strokeStyle = '#fff';
    g.lineWidth = 3;
    g.globalAlpha = 0.75 * strength;
    for (let i = 0; i < 18; i++) {
      const a = i * 2.399;
      const r = 0.55 + ((race.z * 0.05 + i * 0.37) % 1) * 0.6;
      const x = Math.cos(a) * w * 0.6;
      const y = Math.sin(a) * h * 0.6;
      g.beginPath();
      g.moveTo(w / 2 + x * r, horizon + y * r);
      g.lineTo(w / 2 + x * (r + 0.12), horizon + y * (r + 0.12));
      g.stroke();
    }
    g.globalAlpha = 1;
  }
}
