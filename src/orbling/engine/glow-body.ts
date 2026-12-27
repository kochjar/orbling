import type { Act } from "../moods";
import { Clay, type Dough } from "./clay";
import { cogs, gearClip } from "./cogs";
import { reducedMotion, whileVisible } from "./frames";
import { pourHeat } from "./glow-heat";
import { RAD, clamp } from "./math";
import { Player, wave, type Doing } from "./player";
import { REST, type Pose } from "./poses";
import type { Puppet } from "./puppet";
import { turned } from "./spinner";
import { Spring, follow, inSteps } from "./spring";

type Vec = number[];
type Turned = ReturnType<Player["step"]>;

const POKE = 1.5;
const RADIUS = 47;
const EYE = { width: 11.6, height: 22, apart: 15.6 };
const SMALL_EYE = { width: 14.5, height: 27, apart: 17.5 };

const turn = (a: Vec, b: Vec, angle: number) => a.map((value, i) => value * Math.cos(angle) + b[i] * Math.sin(angle));
const percent = (values: number[]) => values.map((value) => `${value}%`).join(" ");

function partsOf(root: HTMLElement) {
  const find = (name: string) => root.querySelector<HTMLElement>(`.orbling-${name}`)!;
  return {
    body: find("body"),
    mask: find("mask"),
    ball: find("ball"),
    heat: find("heat"),
    front: find("eyes"),
    dots: find("dots path"),
    eyes: [...root.querySelectorAll<HTMLElement>(".orbling-eyes i")],
    spots: [...root.querySelectorAll<HTMLElement>(".orbling-spots i")],
  };
}

class GlowBody {
  act: Act = "idle";
  poked = -9;
  now = 0;
  private player = new Player();
  private bend = new Spring(0, 260, 32);
  private lag = { yaw: 0, pitch: 0 };
  private cog = 0;
  private path = "";
  private clay: Clay;
  private eye: typeof EYE;
  private parts: ReturnType<typeof partsOf>;

  constructor(
    private root: HTMLElement,
    small: boolean,
  ) {
    this.parts = partsOf(root);
    this.clay = new Clay(small);
    this.eye = small ? SMALL_EYE : EYE;
  }

  step(t: number, dt: number) {
    this.now = t;
    const doing = t - this.poked < POKE ? "poke" : this.act;
    const turned = this.player.step(doing, t, dt, doing === "watch" ? () => this.root.getBoundingClientRect() : null);
    const { p, yaw, pitch, roll, lid } = turned;
    const { spinner, rolled } = this.player;
    this.bite(doing, dt);
    spinner.paint(this.parts.spots);
    this.root.style.setProperty("--turn", spinner.show.toFixed(3));
    this.parts.front.style.transform = Math.abs(rolled) > 0.01 ? `rotate(${rolled.toFixed(2)}deg)` : "";
    this.paintEyes(yaw * RAD, pitch * RAD, roll * RAD, p, 0.07 + 0.93 * lid);
    this.lag.yaw += (yaw - this.lag.yaw) * follow(dt, 10);
    this.lag.pitch += (pitch - this.lag.pitch) * follow(dt, 10);
    const dough = this.clay.step(doing, t, dt);
    this.knead(dough);
    this.parts.body.style.transform =
      doing === "dots" ? `scale(${dough.sx.toFixed(4)},${dough.sy.toFixed(4)})` : this.stance(turned, dough, doing, t);
    this.parts.ball.style.borderRadius = this.outline(p, doing, t);
    this.parts.heat.style.transform = `rotate(${(this.lag.yaw * 0.8 + roll + rolled).toFixed(2)}deg)`;
  }

  gear(grown: number) {
    this.parts.mask.style.clipPath = grown > 0.002 ? gearClip(grown, this.cog) : "";
  }

  paintEyes(yaw: number, pitch: number, roll: number, pose: Pose, lid: number) {
    const smear = this.player.spinner.eye();
    const spun = (v: Vec) => turned(v, smear.angle);
    const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
    const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
    const right = spun([cy, 0, -sy]);
    const down = spun([sy * sp, cp, cy * sp]);
    const ahead = spun([sy * cp, -sp, cy * cp]);
    const across = turn(right, down, roll);
    const along = down.map((value, i) => value * Math.cos(roll) - right[i] * Math.sin(roll));
    [pose.l, pose.r].forEach((eye, i) => {
      const angle = (i ? 1 : -1) * this.eye.apart * RAD;
      const at = turn(ahead, across, angle);
      const side = across.map((value, k) => value * Math.cos(angle) - ahead[k] * Math.sin(angle));
      const u = turn(side, along, eye.tilt * RAD);
      const v = along.map((value, k) => value * Math.cos(eye.tilt * RAD) - side[k] * Math.sin(eye.tilt * RAD));
      const squash = Math.max(lid, Math.min(1, 0.2 / eye.h));
      const skewed = v[0] + smear.skew * Math.max(0, at[2]);
      const { style } = this.parts.eyes[i];
      style.width = `${(this.eye.width * eye.w * smear.w).toFixed(2)}cqw`;
      style.height = `${(this.eye.height * eye.h * smear.h).toFixed(2)}cqw`;
      style.opacity = clamp((at[2] - 0.03) / 0.14).toFixed(3);
      style.transform = `translate(-50%,-50%) translate(${(at[0] * RADIUS).toFixed(2)}cqw,${(at[1] * RADIUS).toFixed(2)}cqw) matrix(${u[0].toFixed(4)},${(u[1] * squash).toFixed(4)},${skewed.toFixed(4)},${(v[1] * squash).toFixed(4)},0,0)`;
    });
  }

  private knead({ path, ball, eyes }: Dough) {
    if (path === this.path) return;
    this.path = path;
    this.parts.dots.setAttribute("d", path);
    this.parts.ball.style.opacity = String(ball);
    this.parts.front.style.opacity = String(eyes);
  }

  private bite(doing: Doing, dt: number) {
    const { g, turn } = doing === "gear" ? cogs((this.player.local % 4) / 4) : { g: 0, turn: this.cog };
    this.cog = turn;
    this.bend.to = g;
    inSteps(dt, 1 / 120, (step) => this.bend.step(step));
    this.gear(clamp(this.bend.x));
  }

  private stance({ p, yaw, pitch, roll }: Turned, dough: Dough, doing: Doing, t: number) {
    const { lag, player } = this;
    const loose = doing === "gear" ? 0 : 1;
    const lean = player.spinner.body();
    const pull = clamp(Math.abs(yaw - lag.yaw) / 60) * 0.06;
    const lift = clamp((pitch - lag.pitch) / 40, -1, 1) * 0.04;
    const breath = wave(t, 3.4, player.phase) * 0.007;
    const x = p.x + Math.sin(lag.yaw * RAD) * 0.035 * loose;
    const y = p.y + (-Math.sin(lag.pitch * RAD) * 0.03 + lean.y) * loose;
    const angle = (p.rot + roll * 0.3 + Math.sin(lag.yaw * RAD) * 4 + lean.rot) * loose;
    const sx = (p.sx + (pull - lift * 0.6) * loose) * lean.sx * dough.sx;
    const sy = (p.sy + (lift - pull * 0.8 + breath) * loose) * lean.sy * dough.sy;
    return `translate(${x.toFixed(4)}em,${y.toFixed(4)}em) translateY(50%) rotate(${angle.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)}) translateY(-50%)`;
  }

  private outline({ egg, sq }: Pose, doing: Doing, t: number) {
    const loose = doing === "gear" ? 0 : 1;
    const wobble = wave(t, 5.9, this.player.phase) * 1.6 * loose;
    const round = 50 - sq;
    const top = round + egg * loose;
    const bottom = round - egg * loose;
    const sides = [round + wobble, round - wobble, round + wobble, round - wobble];
    return `${percent(sides)} / ${percent([top - wobble, top + wobble, bottom - wobble, bottom + wobble])}`;
  }
}

export function mountGlow(root: HTMLElement, size: number, small: boolean): Puppet {
  const glow = new GlowBody(root, small);
  const heat = pourHeat(root.querySelector<HTMLCanvasElement>(".orbling-heat")!, size);
  const still = reducedMotion();
  let last = 0;

  function frame(ms: number) {
    const t = ms / 1000;
    glow.step(t, Math.min(0.05, t - last));
    last = t;
  }

  if (still) glow.paintEyes(0, 0.05, 0, REST, 1);
  const leave = still ? () => {} : whileVisible(root, frame);

  return {
    play(act) {
      glow.act = act;
      if (still) glow.gear(act === "gear" ? 1 : 0);
    },
    paint(tint) {
      heat.paint(tint);
    },
    poke() {
      glow.poked = glow.now;
    },
    stop() {
      leave();
      heat.stop();
    },
  };
}
