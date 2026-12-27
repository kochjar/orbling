import { clamp, nearest } from "./math";
import { Spring, follow, inSteps } from "./spring";

const hold = (value: number, limit: number) => limit * Math.tanh(value / limit);

export class Cloth {
  yaw = new Spring(0, 34, 7.5);
  roll = new Spring(0, 40, 8);
  flare = 0;
  was: [number, number] | null = null;
  out: [number, number, number] = [0, 0, 0];

  step(dt: number, yaw: number, roll: number, sway: number) {
    const [dy, dr] = this.was ? [nearest(yaw - this.was[0]), nearest(roll - this.was[1])] : [0, 0];
    this.was = [yaw, roll];
    this.yaw.x -= dy;
    this.roll.x -= dr;
    inSteps(dt, 1 / 120, (step) => {
      this.yaw.step(step);
      this.roll.step(step);
    });
    this.flare += (clamp(Math.abs(dt ? dy / dt : 0) / 10) * 0.2 - this.flare) * follow(dt, 6);
    this.out = [hold(this.yaw.x, 0.9), this.flare, hold(this.roll.x * 0.5 - sway * 0.5, 0.24)];
  }
}
