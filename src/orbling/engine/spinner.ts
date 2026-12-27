import { RAD, clamp } from "./math";
import { Spring, follow, inSteps } from "./spring";
import { WHIPS, fling, type Whip } from "./whip";

export type Speed = "slow" | "double";
type Vec = number[];

export const TILT = 11;

const WAY = -1;
const PAUSE = 0.95;
const SPOTS = [62, 178, 290].map((longitude): Vec => [Math.sin(longitude * RAD), -0, Math.cos(longitude * RAD)]);

export function turned([x, y, z]: Vec, degrees: number): Vec {
  const c = Math.cos(degrees * RAD);
  const s = Math.sin(degrees * RAD);
  const kx = Math.sin(TILT * RAD);
  const ky = Math.cos(TILT * RAD);
  const along = (kx * x + ky * y) * (1 - c);
  return [x * c + ky * z * s + kx * along, y * c - kx * z * s + ky * along, z * c + (kx * y - ky * x) * s];
}

export class Spinner {
  show = 0;
  private turn = 0;
  private velocity = 0;
  private since = -1;
  private whip: Whip = WHIPS.once;
  private rest = 0;
  private asked: Speed | null = null;
  private crouch = 0;
  private land = 0;
  private left = 0;
  private lean = new Spring(0, 260, 25);
  private squash = new Spring(0, 420, 29);
  private hop = new Spring(0, 300, 27);

  get angle() {
    return this.turn * WAY;
  }

  get v() {
    return this.velocity * WAY;
  }

  get busy() {
    return this.since >= 0;
  }

  get turning() {
    return this.busy && this.left > 5;
  }

  private get speed() {
    return clamp(Math.abs(this.velocity) / 1250);
  }

  kick(turns = 1) {
    if (this.busy) return;
    this.whip = turns > 1 ? WHIPS.twice : WHIPS.once;
    this.since = 0;
    this.left = this.whip.full;
  }

  step(dt: number, wanted: Speed | null) {
    if (wanted !== this.asked) {
      this.asked = wanted;
      this.rest = 0;
    }
    if (wanted && !this.busy && (this.rest -= dt) <= 0) {
      this.kick(wanted === "double" ? 2 : 1);
      this.rest = PAUSE;
    }
    inSteps(dt, 1 / 240, (step) => this.tick(step));
  }

  body() {
    const squash = this.squash.x;
    return { sx: 1 - squash * 0.8, sy: 1 + squash, rot: this.lean.x, y: this.hop.x };
  }

  eye() {
    const { speed, crouch } = this;
    return {
      angle: this.angle,
      w: 1 + 0.5 * speed + 0.05 * crouch,
      h: 1 - 0.1 * speed - 0.2 * crouch,
      skew: -0.05 * speed * Math.sign(this.v),
    };
  }

  paint(spots: HTMLElement[]) {
    spots.forEach((spot, i) => {
      if (this.show < 0.004) {
        if (spot.style.opacity !== "0") spot.style.opacity = "0";
        return;
      }
      const [x, y, z] = turned(SPOTS[i], this.angle);
      const width = Math.max(0.16, z) * (1 + this.speed * 0.5);
      spot.style.opacity = (clamp((z + 0.1) / 0.55) * this.show).toFixed(3);
      spot.style.transform = `translate(-50%,-50%) translate(${(x * 46).toFixed(2)}cqw,${(y * 46).toFixed(2)}cqw) scaleX(${width.toFixed(3)})`;
    });
  }

  private tick(dt: number) {
    if (this.busy) this.spin(dt);
    else this.land *= Math.exp(-dt * 16);
    const speed = clamp(this.velocity / 1100);
    const { crouch } = this;
    this.lean.to = WAY * (speed * 7 - crouch * 6);
    this.squash.to = speed * 0.095 - crouch * 0.105 - this.land * 0.05;
    this.hop.to = crouch * 0.02 - speed * 0.055;
    for (const spring of [this.lean, this.squash, this.hop]) spring.step(dt);
    this.show += (clamp((Math.abs(this.velocity) - 40) / 260) - this.show) * follow(dt, 9);
  }

  private spin(dt: number) {
    this.since += dt;
    const { angle, crouch, land, isOver } = fling(this.whip, this.since);
    this.velocity = (angle - this.turn) / dt;
    this.turn = angle;
    this.crouch = crouch;
    this.left = this.whip.full - angle;
    this.land = land;
    if (!isOver) return;
    this.since = -1;
    this.turn = this.velocity = this.crouch = this.left = 0;
  }
}
