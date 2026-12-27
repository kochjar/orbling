import { RAD, clamp, nearest } from "./math";
import { TILT } from "./spinner";

type Vec = number[];
type Matrix = number[];
type Part = { at: Vec; v: Vec; stiffness: number; damping: number; turns: number; rises: number };

const LIFT = 4;
const AXES = [0, 1, 2];
const PUFFS: Vec[] = [
  [0.02, -0.06, 0, 0.74],
  [-0.2, 0.46, -0.08, 0.52],
  [0.42, 0.36, -0.08, 0.42],
  [0.8, -0.12, 0, 0.35],
  [0.54, -0.48, 0.04, 0.43],
  [-0.76, -0.3, 0.02, 0.46],
  [-0.66, 0.2, -0.1, 0.31],
  [-0.16, -0.6, 0.08, 0.37],
  [-0.38, 0.02, -0.56, 0.46],
  [0.4, -0.1, -0.56, 0.44],
  [0.1, 0.4, -0.5, 0.38],
  [-0.42, -0.42, 0.48, 0.3],
  [0.32, -0.52, 0.46, 0.27],
];

const times = (a: Matrix, b: Matrix): Matrix =>
  AXES.flatMap((column) => AXES.map((row) => a[row] * b[column * 3] + a[3 + row] * b[column * 3 + 1] + a[6 + row] * b[column * 3 + 2]));

function tiltedTurn(angle: number): Matrix {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  const x = -Math.sin(TILT * RAD);
  const y = Math.cos(TILT * RAD);
  return [t * x * x + c, t * x * y, s * y, t * x * y, t * y * y + c, -s * x, -s * y, s * x, c];
}

function headOf([yaw, pitch, roll, turn, , rolled]: Vec): Matrix {
  const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
  const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
  const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
  const [ca, sa] = [Math.cos(rolled), Math.sin(rolled)];
  const rolls = [cr, -sr, 0, sr, cr, 0, 0, 0, 1];
  const pitches = [1, 0, 0, 0, cp, sp, 0, -sp, cp];
  const yaws = [cy, 0, sy, 0, 1, 0, -sy, 0, cy];
  return [pitches, yaws, tiltedTurn(turn), [ca, sa, 0, -sa, ca, 0, 0, 0, 1]].reduce(times, rolls);
}

function partOf([, , , radius]: Vec, i: number): Part {
  const light = i ? clamp((0.54 - radius) / 0.26) : 0;
  const stiffness = 150 - 108 * light;
  return {
    at: [],
    v: [0, 0, 0, 0, 0, 0],
    stiffness,
    damping: 1.5 * Math.sqrt(stiffness),
    turns: i ? (9 + 27 * light) * RAD : 0,
    rises: i ? 0.05 + 0.13 * light : 0,
  };
}

const roomFor = (part: Part, i: number) => (i === LIFT ? part.rises : part.turns);

export class Lobes {
  out = new Float32Array(PUFFS.length * 4);
  private parts = PUFFS.map(partOf);
  private goal: Vec | null = null;

  kick(dx: number) {
    this.parts.forEach((part, i) => {
      part.v[0] -= dx * (2 + (i % 3));
      part.v[LIFT] += (i % 2 ? 1.6 : -1) * part.rises * 9;
    });
  }

  step(dt: number, now: Vec, height: number, t: number) {
    this.lag(dt, now);
    const head = headOf(now);
    this.parts.forEach((part, i) => this.place(part, i, now, head, height, t));
  }

  private lag(dt: number, now: Vec) {
    const goal = (this.goal ??= this.settle(now));
    const change = now.map((value, i) => (i === LIFT ? value - goal[i] : nearest(value - goal[i])));
    const time = Math.min(dt, 0.05);
    const steps = Math.max(1, Math.ceil(time * 120));
    for (let step = 0; step < steps; step++)
      change.forEach((total, i) => {
        goal[i] += total / steps;
        for (const part of this.parts) this.pull(part, i, goal[i], dt ? total / dt : 0, time / steps);
      });
  }

  private settle(now: Vec) {
    for (const part of this.parts) part.at = [...now];
    return [...now];
  }

  private pull(part: Part, i: number, goal: number, speed: number, dt: number) {
    const most = roomFor(part, i) * 1.5;
    part.v[i] += ((goal - part.at[i]) * part.stiffness - (part.v[i] - speed * 0.55) * part.damping) * dt;
    part.at[i] += part.v[i] * dt;
    const off = part.at[i] - goal;
    if (Math.abs(off) <= most) return;
    part.at[i] = goal + Math.sign(off) * most;
    if ((part.v[i] - speed) * off > 0) part.v[i] = speed;
  }

  private place(part: Part, i: number, now: Vec, head: Matrix, height: number, t: number) {
    const held = now.map((value, k) => {
      const most = roomFor(part, k);
      return most ? value + most * Math.tanh((part.at[k] - this.goal![k]) / most) : value;
    });
    const [x, y, z, radius] = PUFFS[i];
    const own = headOf(held);
    const drift = i ? 0.016 + part.rises * 0.16 : 0;
    const at = AXES.map((row) => own[row * 3] * x + own[row * 3 + 1] * y + own[row * 3 + 2] * z);
    at[1] += (held[LIFT] - now[LIFT]) / height + Math.sin(t * 1.15 + i * 2.1) * drift;
    at[0] += Math.sin(t * 0.8 + i * 1.3) * drift;
    const center = AXES.map((row) => head[row] * at[0] + head[3 + row] * at[1] + head[6 + row] * at[2]);
    this.out.set([...center, radius + (i ? 0.012 * Math.sin(t * 1.3 + i * 1.7) : 0)], i * 4);
  }
}
