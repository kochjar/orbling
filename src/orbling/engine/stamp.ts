import type { Actor, Tone } from "./actor";
import { Board } from "./board";
import { tintHex } from "./tint";

export type Place = { size: number; em: number; middle: number };

const PATTERN = 0.42;
let spare: Board | null = null;

function kneadDots(picture: HTMLCanvasElement, actor: Actor, { size, em, middle }: Place) {
  const { canvas: pad, context: ink } = (spare ??= new Board(64));
  const cut = 0.4 * em;
  ink.setTransform(1, 0, 0, 1, 0, 0);
  ink.globalCompositeOperation = "source-over";
  ink.clearRect(0, 0, pad.width, pad.height);
  ink.setTransform(em, 0, 0, em, size / 2, middle);
  ink.fillStyle = tintHex(actor.kind.dot, actor.tint);
  ink.fill(new Path2D(actor.shown.dough.path));
  ink.globalCompositeOperation = "source-atop";
  ink.globalAlpha = PATTERN;
  ink.drawImage(picture, (size - cut) / 2, middle - cut / 2, cut, cut, -0.5, -0.5, 1, 1);
  ink.globalAlpha = 1;
  return pad;
}

export function blush(context: CanvasRenderingContext2D, [strength, edge, soft]: Tone, { size, em, middle }: Place) {
  const top = middle - 0.42 * em;
  const glow = context.createRadialGradient(size / 2, top, em * 0.5, size / 2, top, em * 0.98);
  const stop = (at: number, rgb: number[], alpha: number) => glow.addColorStop(at, `rgba(${rgb.join()},${(alpha * strength).toFixed(3)})`);
  stop(0, soft, 0);
  stop(0.45, soft, 0.3);
  stop(0.8, edge, 0.72);
  stop(1, edge, 0.95);
  context.globalCompositeOperation = "source-atop";
  context.fillStyle = glow;
  context.fillRect(0, 0, size, size);
  context.globalCompositeOperation = "source-over";
}

export function stamp(context: CanvasRenderingContext2D, picture: HTMLCanvasElement, actor: Actor, place: Place) {
  const { dough, x } = actor.shown;
  const { size, em } = place;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, size, size);
  if (dough.ball < 0.5) context.drawImage(kneadDots(picture, actor, place), 0, 0);
  else context.drawImage(picture, Math.round(x * em), 0);
}

export function harden(context: CanvasRenderingContext2D, size: number) {
  const image = context.getImageData(0, 0, size, size);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 105 ? 255 : 0;
  return image;
}
