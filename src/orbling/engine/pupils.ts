import type { Doing } from "./player";
import { follow, inSteps } from "./spring";

type Spot = [x: number, y: number];

const LOOKS: [Spot, Spot][] = [
  [[0.75, -0.45], [-0.7, 0.5]],
  [[-0.6, -0.75], [0.8, 0.45]],
  [[0.1, 0.95], [0.25, -0.9]],
  [[0.85, 0.2], [-0.85, -0.25]],
  [[-0.85, 0.3], [0.5, -0.8]],
];
const DIZZY = new Set<Doing>(["gear", "whirl", "twirl"]);
const AHEAD: [Spot, Spot] = [[0.12, 0], [-0.12, 0]];
const BOUNCE = 0.5;

class Pupil {
  at: Spot = [0, -0.5];
  private v: Spot = [0, 0];
  private was: Spot | null = null;
  private moved: Spot = [0, 0];

  constructor(
    private pull: number,
    private drag: number,
  ) {}

  throw(x: number, y: number) {
    this.v[0] += x;
    this.v[1] += y;
  }

  step(dt: number, home: Spot, eye: Spot) {
    if (dt && this.was) this.carry(dt, eye);
    this.was = eye;
    inSteps(dt, 1 / 240, (step) => this.tick(step, home));
  }

  private carry(dt: number, eye: Spot) {
    for (const i of [0, 1]) {
      const speed = (eye[i] - this.was![i]) / dt;
      this.v[i] -= Math.max(-5, Math.min(5, (speed - this.moved[i]) * 1.7));
      this.moved[i] += (speed - this.moved[i]) * follow(dt, 60);
    }
  }

  private tick(dt: number, home: Spot) {
    for (const i of [0, 1]) {
      this.v[i] += ((home[i] - this.at[i]) * this.pull - this.v[i] * this.drag) * dt;
      this.at[i] += this.v[i] * dt;
    }
    const far = Math.hypot(...this.at);
    if (far <= 1) return;
    const [x, y] = [this.at[0] / far, this.at[1] / far];
    const out = this.v[0] * x + this.v[1] * y;
    this.at = [x, y];
    if (out > 0) this.throw(-x * out * (1 + BOUNCE), -y * out * (1 + BOUNCE));
  }
}

export class Pupils {
  private eyes = [new Pupil(70, 3.4), new Pupil(46, 2.6)];
  private look = 0;
  private until = 0;

  get out() {
    return this.eyes.flatMap(({ at }) => at);
  }

  rattle(side: number) {
    this.eyes[0].throw(9 + side * 8, 12);
    this.eyes[1].throw(-11 + side * 8, 9);
  }

  step(dt: number, t: number, doing: Doing, eyes: Spot[]) {
    if (t > this.until) {
      this.look = (this.look + 1 + Math.floor(Math.random() * (LOOKS.length - 1))) % LOOKS.length;
      this.until = t + 2.4 + Math.random() * 2.6;
    }
    const homes = this.homes(t, doing);
    this.eyes.forEach((eye, i) => eye.step(dt, homes[i], eyes[i]));
  }

  private homes(t: number, doing: Doing): [Spot, Spot] {
    if (doing === "surprise") return AHEAD;
    if (!DIZZY.has(doing)) return LOOKS[this.look];
    const [a, b] = [t * 7, 1.9 - t * 5.6];
    return [
      [Math.cos(a), Math.sin(a)],
      [Math.cos(b), Math.sin(b)],
    ];
  }
}
