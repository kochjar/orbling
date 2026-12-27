import type { Actor } from "./actor";
import { Board, Grid } from "./board";
import { Figure } from "./figure";
import { clamp } from "./math";
import { blush, harden, stamp } from "./stamp";
import { tintRgb, type Rgb } from "./tint";

type Shown = Actor["shown"];

const SIZE = 40;
const RADIUS = 12;
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SHADES: Rgb[] = [
  [52, 98, 218],
  [88, 140, 240],
  [138, 182, 251],
  [188, 216, 255],
  [230, 242, 255],
];
const LINE: Rgb = [22, 45, 130];
const SHADOW: Rgb = [30, 55, 140];
const MOON: Rgb = [190, 218, 255];
const GLINT: Rgb = [225, 238, 255];
const INK: Rgb = [12, 22, 74];
const PLACE = { size: SIZE, em: 24, middle: 20 };

let boards: { picture: Board; art: Board } | null = null;

const openBoards = () => ({ picture: new Board(SIZE), art: new Board(SIZE, { willReadFrequently: true }) });

function tinter({ tint }: Actor) {
  const known = new Map<Rgb, Rgb>();
  return (rgb: Rgb) => {
    const color = known.get(rgb) ?? tintRgb(rgb, tint);
    known.set(rgb, color);
    return color;
  };
}

const ballLight = (x: number, y: number) => 0.24 - x * 0.34 + y * 0.42 + Math.sqrt(Math.max(0, 1 - x * x - y * y)) * 0.46;

function cubeLight(x: number, y: number) {
  if (y > 0.62) return 0.98;
  if (x > 0.64 || y < -0.66) return 0;
  return 0.5;
}

function shadeAt(gx: number, gy: number, light: number) {
  const dithered = clamp(light) * 4 + (DITHER[(gy % 4) * 4 + (gx % 4)] / 16 - 0.5) * 0.6;
  return SHADES[clamp(Math.round(dithered), 0, 4)];
}

function paintShadow(grid: Grid, { shadow, floor }: Figure) {
  for (let row = 0; row < 2; row++)
    for (let x = row * 2 - shadow; x < shadow - row * 2; x++) grid.put(SIZE / 2 + x, Math.round(floor + 1.5) + row, SHADOW, 56);
}

function paintBody(grid: Grid, figure: Figure, { shown, dark }: Actor) {
  const lightAt = figure.isCube && shown.gear < 0.5 ? cubeLight : ballLight;
  grid.each((gx, gy) => {
    if (!figure.isSolid(gx, gy)) return;
    const { x, y } = figure.at(gx, gy);
    const light = lightAt(x, y) + shown.pulse * 0.2;
    grid.put(gx, gy, figure.isEdge(gx, gy) ? (dark ? MOON : LINE) : shadeAt(gx, gy, light));
  });
}

function paintEyes(grid: Grid, figure: Figure, { yaw, turn, w }: Shown) {
  if (Math.cos(yaw + turn) <= 0.05 || w <= 0) return;
  for (const eye of [figure.eye(-1), figure.eye(1)])
    for (let x = 0; x < eye.w; x++)
      for (let y = 0; y < eye.h; y++)
        if (figure.isInside(eye.x + x, eye.y + y)) grid.put(eye.x + x, eye.y + y, x === 0 && y === 0 && eye.h > 2 ? GLINT : INK);
}

export function pixel(context: CanvasRenderingContext2D, actor: Actor, px: number) {
  const { picture, art } = (boards ??= openBoards());
  const { tone, dough } = actor.shown;
  const figure = new Figure(actor, SIZE, RADIUS);
  const grid = new Grid(SIZE, tinter(actor));
  paintShadow(grid, figure);
  paintBody(grid, figure, actor);
  paintEyes(grid, figure, actor.shown);
  grid.drawOn(picture);
  stamp(art.context, picture.canvas, actor, PLACE);
  if (tone) blush(art.context, tone, PLACE);
  if (dough.ball < 0.5) art.context.putImageData(harden(art.context, SIZE), 0, 0);

  const cell = px < SIZE ? px / SIZE : Math.floor(px / SIZE);
  const side = cell * SIZE;
  const edge = (px - side) / 2;
  context.clearRect(0, 0, px, px);
  context.imageSmoothingEnabled = px < SIZE;
  context.imageSmoothingQuality = "high";
  context.drawImage(art.canvas, 0, 0, SIZE, SIZE, edge, edge, side, side);
}
