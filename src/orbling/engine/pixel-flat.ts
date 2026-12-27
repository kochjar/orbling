import { FRAME } from "../kinds";
import type { Actor } from "./actor";
import { Board, Grid } from "./board";
import { Figure } from "./figure";
import { smooth } from "./math";
import { harden, stamp } from "./stamp";
import { tintRgb, type Rgb, type Tint } from "./tint";

type Shown = Actor["shown"];

const MOST = 64;
const TINTED = {
  body: [104, 156, 246],
  light: [178, 209, 255],
  low: [66, 113, 224],
  line: [27, 55, 148],
  glow: [188, 216, 255],
  eye: [9, 19, 66],
  floor: [30, 55, 140],
};
const HOT: Rgb = [244, 128, 142];
const WARM: Rgb = [255, 201, 164];

let boards: { picture: Board; plate: Board } | null = null;

const openBoards = () => ({ picture: new Board(MOST), plate: new Board(MOST, { willReadFrequently: true }) });

const colorsFor = (tint: Tint) =>
  Object.fromEntries(Object.entries(TINTED).map(([name, rgb]) => [name, tintRgb(rgb, tint)])) as typeof TINTED;

function paintShadow(grid: Grid, figure: Figure, color: Rgb) {
  for (let x = -figure.shadow; x < figure.shadow; x++) grid.put(grid.size / 2 + x, Math.round(figure.floor + 1.5), color, 44);
}

function paintBody(grid: Grid, figure: Figure, actor: Actor, colors: typeof TINTED) {
  const { tone, gear, yaw, turn } = actor.shown;
  const flush = tone ? smooth(tone[0] / 0.7) * 0.38 : 0;
  const blush = actor.act === "shake" ? HOT : WARM;
  const isShiny = gear < 0.5 && Math.cos(yaw + turn) > 0;

  function colorAt(gx: number, gy: number) {
    const { x, y } = figure.at(gx, gy);
    if (figure.isEdge(gx, gy)) return actor.dark ? colors.glow : colors.line;
    if (flush > 0.04 && y - x * x * 0.3 < flush - 1) return blush;
    if (isShiny && (figure.isCube ? y > 0.6 : Math.abs(x + 0.44) + Math.abs(y - 0.5) < 0.24)) return colors.light;
    return figure.isUnder(x, y) ? colors.low : colors.body;
  }

  grid.each((gx, gy) => {
    if (figure.isSolid(gx, gy)) grid.put(gx, gy, colorAt(gx, gy));
  });
}

function paintEyes(grid: Grid, figure: Figure, { yaw, turn, w }: Shown, color: Rgb) {
  if (Math.cos(yaw + turn) <= 0.05 || w <= 0) return;
  for (const eye of [figure.eye(-1), figure.eye(1)])
    for (let x = eye.x; x < eye.x + eye.w; x++)
      for (let y = eye.y; y < eye.y + eye.h; y++) if (figure.isInside(x, y)) grid.put(x, y, color);
}

function findDots({ data, width: size }: ImageData) {
  const dots: { height: number; cells: number }[] = [];
  let isOpen = false;
  for (let x = 0; x < size; x++) {
    const rows = Array.from({ length: size }, (_, y) => y).filter((y) => data[(y * size + x) * 4 + 3] > 0);
    if (rows.length && !isOpen) dots.push({ height: 0, cells: 0 });
    isOpen = rows.length > 0;
    for (const y of rows) {
      dots[dots.length - 1].height += y;
      dots[dots.length - 1].cells++;
    }
  }
  return dots;
}

function squareDots(image: ImageData, side: number) {
  const { data, width: size } = image;
  const dots = findDots(image);
  if (dots.length !== 3) return;
  const first = data.findIndex((value, i) => i % 4 === 3 && value > 0) - 3;
  const color = [...data.slice(first, first + 4)];
  const left = Math.round((size - side) / 2);
  data.fill(0);
  dots.forEach(({ height, cells }, i) => {
    const x0 = left + (i - 1) * (side + Math.max(1, side - 1));
    const y0 = Math.round(height / cells - (side - 1) / 2);
    for (let x = 0; x < side; x++) for (let y = 0; y < side; y++) data.set(color, ((y0 + y) * size + x0 + x) * 4);
  });
}

export function pixelFlat(context: CanvasRenderingContext2D, actor: Actor, px: number) {
  const { picture, plate } = (boards ??= openBoards());
  const { dough } = actor.shown;
  const cell = Math.max(1, Math.round(px / 28.5));
  const radius = Math.round((px * FRAME) / cell / 2);
  const size = 2 * Math.ceil(px / cell / 2);
  const colors = colorsFor(actor.tint);
  const figure = new Figure(actor, size, radius);
  const grid = new Grid(size);
  paintShadow(grid, figure, colors.floor);
  paintBody(grid, figure, actor, colors);
  paintEyes(grid, figure, actor.shown, colors.eye);
  grid.drawOn(picture);
  stamp(plate.context, picture.canvas, actor, { size, em: radius * 2, middle: size / 2 });
  if (dough.ball < 0.5) {
    const image = harden(plate.context, size);
    if (dough.ball < 0.02) squareDots(image, Math.ceil(radius * 0.3));
    plate.context.putImageData(image, 0, 0);
  }

  const side = cell * size;
  const edge = Math.round((px - side) / 2);
  context.clearRect(0, 0, px, px);
  context.imageSmoothingEnabled = false;
  context.drawImage(plate.canvas, 0, 0, size, size, edge, edge, side, side);
}
