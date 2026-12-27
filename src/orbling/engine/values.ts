import { FRAME, type Kind } from "../kinds";
import type { Actor } from "./actor";
import type { Dough } from "./clay";
import type { Blob } from "./dots";
import { RAD, smooth } from "./math";
import { HAIRS, hairsAt } from "./meshes";
import { reach } from "./reach";
import { tintRgb } from "./tint";

export const MIDDLE = 0.494;
const FAINT = 0.004;
const STRETCH = 0.8;
const PATTERN: Partial<Record<Kind, number>> = { cloud: 0.42, ghost: 0.42, snowball: 0.42, jelly: 0.6, bubble: 0.6, googly: 0.25 };
const AT_REST = [0, 0, 0, 0];
const SPECK: Blob = { x: 0, y: 0, r: 0.001, sx: 1, sy: 1 };
const FLUSH = { shake: [244, 128, 142], rest: [255, 201, 164] };

const unit = (rgb: number[]) => rgb.map((value) => value / 255);
const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function orbOf(actor: Actor, px: number, origin = [0, 0]) {
  const s = actor.shown;
  const soft = actor.id === "plush" ? actor.soften : 0;
  const [width, height, spread] = actor.kind.eye;
  const [turn, chroma, power, shade] = actor.tint;
  return {
    head: [s.yaw, s.pitch, s.roll, s.turn],
    body: [s.sx, s.sy, s.y, s.lean],
    fx: [s.lid, s.pulse, actor.dark ? 1 : 0, s.burst],
    eye: [width * (1 + 0.16 * soft) * (actor.pupils ? Math.min(s.w, 1.04) : s.w), height * (1 + 0.16 * soft), spread, soft],
    look: s.look,
    tint: [turn * RAD, chroma, power, shade],
    wob: [s.wobx, s.woby, s.wobz],
    reach: reach(actor),
    motion: [s.move, s.wind % 6283.1853, s.pull],
    roll: s.rolled,
    gear: [s.gear, s.cog],
    brow: s.brow,
    form: [actor.form.x, (5.1 * (actor.kind.frame ?? FRAME)) / 0.6],
    size: [px, px],
    pupils: actor.pupils?.out ?? AT_REST,
    cloth: actor.cloth.out,
    time: s.t,
    seed: actor.seed,
    slack: 0,
    origin,
  };
}

function toneOf(actor: Actor, em: number) {
  const { tone } = actor.shown;
  if (!tone || tone[0] <= FAINT) return { edge: [0, 0, 0, 0], soft: [0, 0, 0, 0], crisp: 0 };
  const [strength, edge, soft] = tone;
  if (actor.id !== "flat") return { edge: [...unit(edge), strength], soft: [...unit(soft), 0], crisp: 0 };
  const flush = FLUSH[actor.act === "shake" ? "shake" : "rest"];
  const crisp = Math.min((0.53 - 0.19 * smooth(strength / 0.75)) / 0.48, 1 + 1 / em);
  return { edge: [...unit(flush), 1], soft: [0, 0, 0, 0], crisp };
}

function bridge({ blobs: [left, middle], neck }: Dough) {
  const apart = Math.hypot(middle.x - left.x, middle.y - left.y) / (middle.r + left.r);
  return STRETCH * neck * smooth(apart);
}

export const emOf = (actor: Actor, px: number) => px * (actor.kind.frame ?? FRAME);
export const needsFinish = ({ shown: { dough, tone } }: Actor) => dough.blobs.length > 0 || (!!tone && tone[0] > FAINT);

export function finishOf(actor: Actor, px: number, origin = [0, 0]) {
  const { dough, x } = actor.shown;
  const em = emOf(actor, px);
  const isSplit = dough.blobs.length > 0;
  const blobs = isSplit ? dough.blobs : [SPECK, SPECK, SPECK];
  const dye = isSplit ? unit(tintRgb(rgbOf(actor.kind.dot), actor.tint)) : [0, 0, 0];
  const { edge, soft, crisp } = toneOf(actor, em);
  return {
    dots: blobs.map((blob) => [blob.x, blob.y, blob.r * blob.sx, blob.r * blob.sy]),
    dye: [...dye, PATTERN[actor.id] ?? 0.85],
    edge,
    soft,
    ball: [dough.sx, dough.sy, x, dough.ball],
    size: px,
    em,
    middle: px * MIDDLE,
    show: isSplit ? smooth((1 - dough.ball) / 0.7) : 0,
    neck: isSplit ? bridge(dough) : 0,
    crisp,
    origin,
    form: dough.form,
  };
}

export function hairOf(actor: Actor, px: number) {
  const thick = 0.0085 * Math.sqrt(HAIRS / hairsAt(px)) * (1 + 0.8 * actor.soften);
  return { whirl: actor.shown.whirl, thick };
}

export function packed(values: Record<string, unknown>) {
  const numbers = Object.values(values).flat(2) as number[];
  const block = new Float32Array(Math.ceil(numbers.length / 4) * 4);
  block.set(numbers);
  return block;
}
