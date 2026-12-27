import type { Actor } from "./actor";
import { TAU, lerp } from "./math";

type Shown = Actor["shown"];

const CLICK = TAU / 12;

const block = (x: number, y: number, wide: number, tall: number) => 1 + Math.max(x - wide, y - tall);
const cross = (x: number, y: number, at: number, half: number, long: number) =>
  Math.min(block(Math.abs(x - at), y, half, long), block(Math.abs(y - at), x, half, long));

export class Figure {
  private s: Shown;
  private lean: number;
  readonly isCube: boolean;
  private rx: number;
  private ry: number;
  readonly lift: number;
  readonly floor: number;

  constructor(
    { shown, form }: Actor,
    private size: number,
    private radius: number,
  ) {
    const { dough } = shown;
    this.s = shown;
    this.lean = Math.abs(shown.lean) * radius < 1.2 ? 0 : shown.lean;
    this.lift = Math.round(shown.y * radius);
    this.isCube = form.x > 0.5;
    this.rx = Math.round(radius * shown.sx * dough.sx);
    this.ry = Math.round(radius * shown.sy * dough.sy * 2) / 2;
    this.floor = Math.round(size / 2 + radius * dough.sy) - 0.5;
  }

  get shadow() {
    return Math.round(this.rx * 0.72 - this.lift * 0.4);
  }

  at(gx: number, gy: number) {
    const y = (this.floor - this.lift - gy) / this.ry - 1;
    const x = (gx - (this.size - 1) / 2 - Math.round(this.lean * (y + 1) * this.radius)) / this.rx;
    return { x, y };
  }

  reach(gx: number, gy: number) {
    const { x, y } = this.at(gx, gy);
    const { gear } = this.s;
    const body = this.isCube ? (x ** 6 + y ** 6) ** (1 / 6) * 1.08 : Math.hypot(x, y);
    return lerp(body, this.gear(x, y), gear);
  }

  isSolid(gx: number, gy: number) {
    return this.reach(gx, gy) <= 1.005;
  }

  isEdge(gx: number, gy: number) {
    return !this.isSolid(gx - 1, gy) || !this.isSolid(gx + 1, gy) || !this.isSolid(gx, gy - 1) || !this.isSolid(gx, gy + 1);
  }

  isUnder(x: number, y: number) {
    const { yaw, turn, gear } = this.s;
    const aside = Math.sin(yaw + turn) * (1 - gear);
    if (Math.cos(yaw + turn) < 0 && gear < 0.5) return true;
    if (this.isCube && gear < 0.5) return y < -0.6 || x * Math.sign(aside) < Math.abs(aside) * 0.9 - 1.05;
    return Math.hypot(x - aside * 0.55, y - 0.2) > 1.02;
  }

  isInside(gx: number, gy: number) {
    return this.isSolid(gx, gy) && !this.isEdge(gx, gy);
  }

  eye(side: number) {
    const { s, radius } = this;
    const [wide, tall] = side < 0 ? s.look : s.look.slice(2);
    const open = tall * s.lid;
    const isShut = open < 0.35;
    const height = isShut ? 1 : Math.max(2, Math.round(0.52 * radius * open));
    const width = Math.max(2, Math.round(0.25 * radius * wide)) + (isShut ? 1 : 0);
    const tip = Math.sin(s.rolled);
    const ca = Math.cos(s.rolled);
    const sa = Math.abs(tip) < 0.25 ? 0 : tip;
    const [w, h] = Math.abs(sa) > 0.71 ? [height, width] : [width, height];
    const dx = Math.sin(s.yaw + s.turn) * 0.74 * this.rx + side * 0.37 * radius * Math.max(0.5, Math.cos(s.yaw + s.turn));
    const dy = (Math.sin(s.pitch) + Math.sin(s.turn) * 0.19) * 0.7 * radius;
    return {
      x: Math.round(this.size / 2 + dx * ca + dy * sa - w / 2 + this.lean * radius),
      y: Math.round(this.floor + 0.5 - this.lift - this.ry + dx * sa - dy * ca - h / 2),
      w,
      h,
    };
  }

  private gear(x: number, y: number) {
    const [across, up] = [Math.abs(x), Math.abs(y)];
    const isBetween = Math.round(this.s.cog / CLICK) % 2 !== 0;
    const corner = block(Math.abs(across - 0.7), Math.abs(up - 0.7), 0.19, 0.19);
    const teeth = isBetween ? cross(across, up, 0.44, 0.19, 1.1) : Math.min(cross(across, up, 0, 0.21, 1.15), corner);
    return Math.min(Math.hypot(x, y) + 0.14, teeth);
  }
}
