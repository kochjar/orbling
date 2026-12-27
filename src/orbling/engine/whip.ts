import { clamp, smooth } from "./math";

export type Whip = { look: number; wind: number; length: number; full: number; curve: number[] };

const POINTS = 480;

function curveOf(up: number, down: number) {
  const sum = [0];
  for (let i = 0; i < POINTS; i++) {
    const u = (i + 0.5) / POINTS;
    sum.push(sum[i] + u ** up * (1 - u) ** down);
  }
  return sum.map((value) => value / sum[POINTS]);
}

const makeWhip = (look: number, wind: number, length: number, full: number, up: number, down: number): Whip => ({
  look,
  wind,
  length,
  full,
  curve: curveOf(up, down),
});

export const WHIPS = {
  once: makeWhip(44, 0.34, 0.64, 360, 1.35, 2.9),
  twice: makeWhip(54, 0.38, 0.94, 720, 1.3, 2.8),
};

const TUMBLE = makeWhip(13, 0.42, 1.55, 360, 2.4, 3.6);

function along(curve: number[], u: number) {
  const x = clamp(u) * POINTS;
  const i = Math.min(POINTS - 1, Math.floor(x));
  return curve[i] + (curve[i + 1] - curve[i]) * (x - i);
}

function gather(u: number) {
  const v = clamp(u);
  return 1 - (1 - v * v * (3 - 2 * v)) ** 1.6;
}

export function fling({ look, wind, length, full, curve }: Whip, t: number) {
  const back = gather(t / wind);
  const out = along(curve, (t - wind) / length);
  return {
    angle: -look * back + (full + look) * out,
    crouch: back * (1 - smooth((t - wind) / (length * 0.22))),
    land: smooth((t - wind - length * 0.66) / (length * 0.2)),
    isOver: t >= wind + length,
  };
}

export function tumbled(t: number) {
  const { look, wind, length, full, curve } = TUMBLE;
  const start = wind * 0.55;
  if (t >= start + length) return 0;
  const back = smooth(t / wind) * (1 - smooth((t - wind * 0.8) / (length * 0.34)));
  return -(full * along(curve, (t - start) / length) - look * back);
}
