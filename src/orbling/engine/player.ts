import type { Act } from "../moods";
import { TAU, clamp } from "./math";
import { pointer, trackPointer } from "./pointer";
import { ACTS, BODY, DECK, EASE, KEYS, REST, WINKS, fill, type Pose, type Shot } from "./poses";
import { Spinner } from "./spinner";
import { tumbled } from "./whip";

export type Doing = Act | "poke";
type Box = (() => DOMRect) | null;

const WATCH_FOR = 3000;
const BLINK = 0.2;
const SPEED = { whirl: "slow", twirl: "double" } as const;

export const wave = (t: number, period: number, phase: number) => Math.sin((t / period) * TAU + phase);

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const isFree = (act: Doing | "") => act === "idle" || act === "watch";

function closing(u: number) {
  if (u < 0 || u > 1) return 1;
  return u < 0.45 ? 1 - u / 0.45 : (u - 0.45) / 0.55;
}

function between(from: Pose, to: Pose, face: number, body: number): Pose {
  const pose = { ...to };
  for (const key of KEYS) pose[key] = mix(from[key], to[key], BODY.has(key) ? body : face);
  for (const side of ["l", "r"] as const) {
    const a = from[side];
    const b = to[side];
    pose[side] = { w: mix(a.w, b.w, face), h: mix(a.h, b.h, face), tilt: mix(a.tilt, b.tilt, face) };
  }
  return pose;
}

export class Player {
  local = 0;
  rolled = 0;
  phase = Math.random() * 9;
  spinner = new Spinner();
  private act: Doing | "" = "";
  private start = 0;
  private index = -1;
  private shots: Shot[] = [];
  private span = 1;
  private from = REST;
  private to = REST;
  private now = REST;
  private shotAt = 0;
  private blinkAt = -9;
  private nextBlink = 1e9;
  private deck: number[] = [];
  private rest = 0;

  constructor() {
    trackPointer();
  }

  step(act: Doing, t: number, dt: number, box: Box) {
    const isNew = act !== this.act;
    this.advance(act, t, isNew);
    this.cue(t);
    const pose = this.pose(t);
    this.now = pose;
    const { yaw, pitch, roll } = box && performance.now() - pointer.at < WATCH_FOR ? this.lookAtPointer(pose, box(), dt) : pose;
    this.tumble(act, dt, isNew);
    this.spin(act, t, dt);
    return { p: pose, ...this.sway(yaw, pitch, roll, t), lid: this.lid(act, t) };
  }

  private advance(act: Doing, t: number, isNew: boolean) {
    if (isNew) {
      this.act = act;
      this.begin(t);
    } else if (t - this.start >= this.span) {
      const over = (t - this.start) % this.span;
      this.begin(isFree(act) ? t : t - over);
    }
    this.local = t - this.start;
  }

  private begin(t: number) {
    if (isFree(this.act)) this.deal();
    else if (this.act) [this.span, this.shots] = ACTS[this.act]!;
    this.start = t;
    this.index = -1;
  }

  private deal() {
    if (!this.deck.length) {
      const calm = DECK.map((_, i) => i).filter((i) => !WINKS.has(i));
      this.deck = calm.sort(() => Math.random() - 0.5);
    }
    const [span, shots] = DECK[this.deck.pop()!];
    this.shots = [...shots, [span, { yaw: (Math.random() - 0.5) * 10, pitch: 2 + Math.random() * 5 }, 0.45]];
    this.span = span + 1.2 + Math.random() * 2.6;
  }

  private cue(t: number) {
    let i = this.index;
    while (i + 1 < this.shots.length && this.shots[i + 1][0] <= this.local) i++;
    if (i === this.index) return;
    const [, pose, , options] = this.shots[i];
    this.index = i;
    this.shotAt = t;
    this.from = this.now;
    this.to = fill(pose);
    if (options?.spin) this.spinner.kick(options.spin);
    if (options?.blink) this.blink(t);
  }

  private pose(t: number) {
    const [, , morph = 0.45, options] = this.shots[this.index];
    const ease = EASE[options?.ease ?? "out"];
    const since = t - this.shotAt;
    const face = ease(clamp(since / morph));
    const body = options?.ease || morph < 0.2 ? face : ease(clamp((since - 0.04) / (morph * 1.3)));
    return between(this.from, this.to, face, body);
  }

  private lookAtPointer(pose: Pose, box: DOMRect, dt: number) {
    const dx = pointer.x - box.left - box.width / 2;
    const dy = pointer.y - box.top - box.height / 2;
    const distance = Math.hypot(dx, dy) || 1;
    const reach = distance / (distance + box.width * 0.7);
    const quick = Math.min(1, dt * 14);
    const yaw = mix(pose.yaw, (dx / distance) * 50 * reach, quick);
    const pitch = mix(pose.pitch, (-dy / distance) * 38 * reach, quick);
    this.now = { ...pose, yaw, pitch };
    this.from = this.to = { ...REST, yaw, pitch };
    return { yaw, pitch, roll: -yaw * 0.2 };
  }

  private tumble(act: Doing, dt: number, isNew: boolean) {
    const path = act === "roll" ? tumbled(this.local) : 0;
    if (isNew) {
      const off = this.rolled - path;
      this.rest = off - 360 * Math.round(off / 360);
    }
    this.rest *= Math.exp(-dt * 7);
    this.rolled = act !== "roll" && Math.abs(this.rest) < 0.05 ? 0 : path + this.rest;
  }

  private spin(act: Doing, t: number, dt: number) {
    const wasTurning = this.spinner.turning;
    this.spinner.step(dt, SPEED[act as keyof typeof SPEED] ?? null);
    if (!wasTurning || this.spinner.turning) return;
    this.blinkAt = t;
    this.nextBlink = t + 7 + Math.random() * 6;
  }

  private sway(yaw: number, pitch: number, roll: number, t: number) {
    const f = this.phase;
    return {
      yaw: yaw + (wave(t, 11.3, f) * 4.5 + wave(t, 3.7, f * 2) * 1.7),
      pitch: pitch + (wave(t, 9.1, f * 3) * 3.4 + wave(t, 4.3, f) * 1.3),
      roll: roll + wave(t, 13.7, f * 4) * 2.2,
    };
  }

  private lid(act: Doing, t: number) {
    if (this.nextBlink > t + 14) this.nextBlink = t + 3 + Math.random() * 5;
    if (t > this.nextBlink) this.blink(t);
    if (this.spinner.turning || (act === "roll" && this.local < 1.6)) return 1;
    return closing((t - this.blinkAt) / BLINK);
  }

  private blink(t: number) {
    if (t - this.blinkAt <= 6.5) return;
    this.blinkAt = t;
    this.nextBlink = t + 7 + Math.random() * 6;
  }
}
