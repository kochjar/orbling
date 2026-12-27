import { clamp } from "./math";

export const PUFF = 48;
const CELLS = 8;

export function puffs() {
  const data = new Uint8Array(PUFF ** 3);
  const points = Float32Array.from({ length: CELLS ** 3 * 3 }, () => 0.1 + Math.random() * 0.8);
  const around = [-1, 0, 1];
  const at = (cell: number) => (cell + CELLS) % CELLS;

  function nearest(x: number, y: number, z: number) {
    const cx = Math.floor(x),
      cy = Math.floor(y),
      cz = Math.floor(z);
    let best = 9;
    for (const k of around)
      for (const j of around)
        for (const i of around) {
          const p = ((at(cz + k) * CELLS + at(cy + j)) * CELLS + at(cx + i)) * 3,
            dx = cx + i + points[p] - x,
            dy = cy + j + points[p + 1] - y,
            dz = cz + k + points[p + 2] - z;
          best = Math.min(best, dx * dx + dy * dy + dz * dz);
        }
    return best;
  }

  const step = CELLS / PUFF;
  let n = 0;
  for (let z = 0; z < PUFF; z++)
    for (let y = 0; y < PUFF; y++) for (let x = 0; x < PUFF; x++) data[n++] = 255 * clamp(1 - nearest(x * step, y * step, z * step) * 0.95);
  return data;
}

export const HAIRS = 15000;
export const BLADE = 14;
export const STRAND = {
  bytes: 40,
  parts: [
    { size: 3, offset: 0 },
    { size: 3, offset: 12 },
    { size: 4, offset: 24 },
  ],
};

const TUFTS = 340;
const GOLDEN_ANGLE = 2.39996;

export const hairsAt = (px: number) => Math.round(clamp(px / 900, 0.16, 1) * HAIRS);

const scatter = (low: number, high: number) => low + Math.random() * (high - low);
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function onSphere(i: number, count: number) {
  const y = 1 - (2 * (i + 0.5)) / count;
  const radius = Math.sqrt(1 - y * y);
  return [Math.cos(i * GOLDEN_ANGLE) * radius, y, Math.sin(i * GOLDEN_ANGLE) * radius];
}

function makeTuft(_: unknown, i: number) {
  const point = onSphere(i, TUFTS).map((value) => value + scatter(-0.05, 0.05));
  const length = Math.hypot(...point);
  return point.map((value) => value / length);
}

function nearestTuft(tufts: number[][], root: number[]) {
  let best = -2;
  let nearest = 0;
  tufts.forEach((tuft, i) => {
    const closeness = dot(tuft, root) + scatter(0, 0.004);
    if (closeness <= best) return;
    best = closeness;
    nearest = i;
  });
  return nearest;
}

export function groom() {
  const tufts = Array.from({ length: TUFTS }, makeTuft);
  const order = Array.from({ length: HAIRS }, (_, i) => i).sort(() => Math.random() - 0.5);
  const strands = order.map((i) => {
    const root = onSphere(i, HAIRS);
    const nearest = nearestTuft(tufts, root);
    const quirks = [Math.random(), Math.random(), Math.random()];
    const pull = clamp(0.35 + ((nearest * 0.618) % 1) * 0.5 + scatter(-0.15, 0.15));
    return [...root, ...tufts[nearest], ...quirks, pull];
  });
  return new Float32Array(strands.flat());
}
