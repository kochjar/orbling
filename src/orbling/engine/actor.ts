import { KINDS, type Kind, type KindSpec } from "../kinds";
import type { Act } from "../moods";
import { Clay, WHOLE, type Dough } from "./clay";
import { Cloth } from "./cloth";
import { cogs } from "./cogs";
import { Lobes } from "./lobes";
import { RAD, clamp } from "./math";
import { Player, type Doing } from "./player";
import type { Pose } from "./poses";
import { Pupils } from "./pupils";
import { Spring, follow, inSteps } from "./spring";
import type { Rgb, Tint } from "./tint";

type Turned = ReturnType<Player["step"]>;
export type Tone = [strength: number, edge: Rgb, soft: Rgb];

const POKE = 1.5;
const TICK = 1 / 120;
const EVERY_FRAME = 1e4;
const RED: [Rgb, Rgb] = [
  [255, 74, 84],
  [255, 128, 160],
];
const ORANGE: [Rgb, Rgb] = [
  [255, 180, 128],
  [255, 190, 208],
];
const RESTING = { yaw: 0, pitch: 0, roll: 0, turn: 0, sx: 1, sy: 1, x: 0, y: 0, lean: 0, lid: 1, pulse: 0, wobx: 0, woby: 0, wobz: 0 };

const soften = (value: number, limit: number) => limit * Math.tanh(value / limit);

export class Actor {
  private player = new Player();
  act: Act = "idle";
  tint: Tint = [0, 1, 1, 0];
  dark = false;
  soften = 0;
  seed = Math.random() * 20;
  kind: KindSpec;
  cloth = new Cloth();
  pupils: Pupils | null = null;
  lobes: Lobes | null = null;
  form = new Spring(0, 170, 13);
  clay: Clay;
  shown = {
    ...RESTING,
    rolled: 0,
    w: 1,
    look: [1, 1, 1, 1],
    brow: [0, 0],
    t: 0,
    burst: 0,
    whirl: 0,
    move: 0,
    wind: 0,
    pull: 0,
    gear: 0,
    cog: 0,
    tone: null as Tone | null,
    dough: WHOLE,
  };
  private t = Math.random() * 30;
  private frame = 0;
  private was: Doing | "" = "";
  private poked = -9;
  private pulse = 0;
  private burst = 0;
  private change = 0;
  private wind = 0;
  private pull = 0;
  private height = 0;
  private shiver = 0;
  private stretch: Spring;
  private lean: Spring;
  private wobble: Spring;
  private bend = new Spring(0, 190, 9.5);
  private smoothed = { pulse: 0, y: 0, z: 0, move: 0 };
  private lag = { yaw: 0, pitch: 0 };

  constructor(
    readonly id: Kind,
    small = false,
    form = 0,
  ) {
    const { stiffness, damping } = (this.kind = KINDS[id]);
    this.clay = new Clay(small);
    this.form.x = this.form.to = form;
    if (id === "cloud") this.lobes = new Lobes();
    if (id === "googly") this.pupils = new Pupils();
    this.stretch = new Spring(1, stiffness * 2.2, damping * 1.7);
    this.lean = new Spring(0, stiffness * 1.3, damping * 1.3);
    this.wobble = new Spring(0, stiffness * 0.8, damping * 0.7);
  }

  poke(dx = 0) {
    this.pupils?.rattle(dx);
    this.lobes?.kick(dx);
    this.poked = this.t;
    this.pulse = 1;
    this.burst = 1;
    this.stretch.v -= 3;
    this.lean.v -= dx * 3;
    this.wobble.v += dx * 8;
  }

  step(dt: number, box: (() => DOMRect) | null) {
    this.t += dt;
    const { t } = this;
    const doing = t - this.poked < POKE ? "poke" : this.act;
    const turned = this.player.step(doing, t, dt, doing === "idle" || doing === "watch" ? box : null);
    this.follow(turned, dt);
    const dough = this.clay.step(doing, t, dt, { form: this.form.x * (1 - clamp(this.shown.gear)), lift: this.shown.y });
    const gear = doing === "gear" ? cogs((this.player.local % 4) / 4) : { g: 0, turn: 0 };
    this.notice(doing);
    const grown = this.grow(gear.g, dt);
    const busy = this.strain(doing, gear.g, dt);
    if (!this.isDue(doing, dough)) return false;
    this.shown = this.show(turned, dough, grown, gear.turn, busy, this.toneOf(doing));
    this.trail(dt);
    if (this.pupils) this.dangle(this.pupils, dt, doing);
    return true;
  }

  private get isWobbly() {
    return this.id === "jelly" || this.id === "bubble" || !!this.pupils;
  }

  private follow({ p, yaw, pitch, roll }: Turned, dt: number) {
    this.land(p, dt);
    this.stretch.to = p.sy;
    this.lean.to = (p.rot + roll * 0.3) * RAD + Math.sin(this.lag.yaw * RAD) * 0.06;
    this.wobble.to = clamp((this.lag.yaw - yaw) * 0.006, -0.35, 0.35);
    if (this.pupils) this.jiggle(dt);
    inSteps(dt, TICK, (step) => this.tick(step));
    this.lag.yaw += (yaw - this.lag.yaw) * follow(dt, 10);
    this.lag.pitch += (pitch - this.lag.pitch) * follow(dt, 10);
  }

  private land(pose: Pose, dt: number) {
    const height = Math.max(0, -pose.y * (this.kind.float ? 1.1 : 1.35));
    const speed = dt ? (height - this.height) / dt : 0;
    if (this.height > 0.02 && height <= 0.004 && speed < -0.5) {
      this.stretch.v += speed * 0.3;
      this.wobble.v += this.lean.x * 9;
      this.pulse = Math.max(this.pulse, 0.35);
    }
    this.height = height;
  }

  private notice(doing: Doing) {
    if (doing === this.was) return;
    if (this.was && !(this.pupils && doing === "dots")) this.startle();
    this.was = doing;
  }

  private startle() {
    this.change = 1;
    const side = Math.random() < 0.5 ? -1 : 1;
    if (this.isWobbly) {
      this.wobble.v += side * 5;
      this.stretch.v -= 1.6;
    }
    this.lobes?.kick(side * 1.3);
  }

  private grow(gear: number, dt: number) {
    if (!this.isWobbly) return gear;
    this.bend.to = gear;
    inSteps(dt, TICK, (step) => this.bend.step(step));
    return clamp(this.bend.x, 0, 1.12);
  }

  private strain(doing: Doing, gear: number, dt: number) {
    const turning = Math.min(1, Math.abs(this.player.spinner.v) / 420);
    const busy = Math.max(this.smoothed.move, 4 * gear * (1 - gear));
    const isRolling = doing === "gear" || doing === "roll";
    this.wind += dt * (busy * 26 + turning * 30);
    this.pull += (Math.max(turning, isRolling ? 1 : 0) - this.pull) * follow(dt, 5);
    return busy;
  }

  private isDue(doing: Doing, { blobs }: Dough) {
    const isQuick = this.player.spinner.busy || doing === "dots" || doing === "roll" || blobs.length > 0;
    const frame = Math.floor(this.t * (isQuick ? EVERY_FRAME : (this.kind.fps ?? EVERY_FRAME)));
    if (frame === this.frame) return false;
    this.frame = frame;
    return true;
  }

  private toneOf(doing: Doing): Tone | null {
    const clear = this.pupils ? 0.3 : 1;
    const beat = (span: number, peak: number) => Math.sin((Math.PI * this.player.local) / span) ** 2 * peak;
    if (doing === "shake") return [beat(1.2, 0.62), ...RED];
    if (doing === "wonder") return [beat(2.1, 0.8 * clear), ...ORANGE];
    if (doing === "sleep") return [beat(2.8, 0.8 * clear), ...ORANGE];
    return null;
  }

  private show({ p, yaw, pitch, roll, lid }: Turned, dough: Dough, gear: number, cog: number, busy: number, tone: Tone | null) {
    const { t, smoothed } = this;
    const { spinner, rolled } = this.player;
    const body = spinner.body();
    const eye = spinner.eye();
    const sy = 1 + soften(this.stretch.x - 1, this.kind.give ?? 0.24);
    const sx = p.sx * Math.sqrt(p.sy / sy);
    return {
      yaw: yaw * RAD,
      pitch: pitch * RAD,
      roll: roll * RAD,
      turn: spinner.angle * RAD,
      sx: sx * body.sx,
      sy: sy * body.sy,
      x: p.x + Math.sin(this.lag.yaw * RAD) * 0.03,
      y: this.lift(p, sy * body.sy, body.y),
      lean: this.lean.x + body.rot * RAD,
      lid: lid * dough.eyes,
      pulse: smoothed.pulse,
      wobx: this.wobble.x,
      woby: smoothed.y,
      wobz: smoothed.z,
      rolled: rolled * RAD,
      w: eye.w * clamp(dough.eyes * 3),
      look: [p.l.w, p.l.h * eye.h, p.r.w, p.r.h * eye.h],
      brow: [p.l.tilt * RAD, p.r.tilt * RAD],
      t,
      burst: this.burst,
      whirl: clamp(spinner.v / 900, -1.1, 1.1),
      move: busy,
      wind: this.wind,
      pull: this.pull,
      gear,
      cog,
      tone,
      dough,
    };
  }

  private lift(pose: Pose, tall: number, hop: number) {
    const { float = 0 } = this.kind;
    const down = Math.min(0, -pose.y * 2);
    const ceiling = Math.max(0.12, 2.27 - 2 * tall - float);
    return soften(this.height, ceiling) + down * 0.4 - hop * 2 + float + Math.sin(this.t * 1.5 + this.seed) * float * 0.6;
  }

  private trail(dt: number) {
    const { yaw, pitch, roll, turn, y, rolled, sy } = this.shown;
    if (this.id === "ghost") this.cloth.step(dt, yaw + turn, rolled, this.wobble.x);
    this.lobes?.step(dt, [yaw, pitch, roll, turn, y, rolled], sy, this.t);
  }

  private jiggle(dt: number) {
    if (this.act === "dots") {
      this.wobble.to = 0;
      for (const spring of [this.wobble, this.lean, this.stretch]) {
        spring.x += (spring.to - spring.x) * follow(dt, 16);
        spring.v *= Math.exp(-dt * 16);
      }
      return;
    }
    this.wobble.to = this.wobble.to * 2.2 + Math.sin(this.t * 2.6) * 0.1;
    if (this.t < this.shiver) return;
    if (this.shiver) {
      this.wobble.v += Math.random() < 0.5 ? -2.2 : 2.2;
      this.stretch.v -= 0.9;
    }
    this.shiver = this.t + 1.8 + Math.random() * 2.4;
  }

  private dangle(pupils: Pupils, dt: number, doing: Doing) {
    const { yaw, pitch, turn, x, y, sx, sy, lean, wobx, rolled } = this.shown;
    const eyes = [-1, 1].map((side): [number, number] => {
      const across = Math.sin(yaw + turn + side * this.kind.eye[2]) * sx;
      const up = Math.sin(pitch + 0.08) * sy;
      const [c, s] = [Math.cos(rolled), Math.sin(rolled)];
      return [across * c + up * s + x * 2 + lean * sy - wobx * 0.4, up * c - across * s + y + sy];
    });
    pupils.step(dt, this.t, doing, eyes);
  }

  private tick(dt: number) {
    for (const spring of [this.stretch, this.lean, this.wobble, this.form]) spring.step(dt);
    const { smoothed } = this;
    const shaken = clamp((Math.abs(this.stretch.v) + Math.abs(this.wobble.v)) * 0.22, 0, 1.4);
    smoothed.pulse += (this.pulse - smoothed.pulse) * follow(dt, 13);
    smoothed.y += (this.stretch.v * 0.1 - smoothed.y) * follow(dt, 13);
    smoothed.z += (shaken - smoothed.z) * follow(dt, 5);
    smoothed.move += (this.change - smoothed.move) * follow(dt, 11);
    this.change *= Math.exp(-dt * 4.2);
    this.pulse *= Math.exp(-dt * 2.1);
    this.burst *= Math.exp(-dt * 2.6);
  }
}
