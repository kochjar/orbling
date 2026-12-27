import { RAD, TAU, clamp, lerp, smooth } from "./math";

const TOOTH = TAU / 6;
const POINTS = 240;

export function cogs(u: number) {
  let turn = 0;
  for (let i = 0; i < 4; i++) turn += smooth((u - 0.22 - i * 0.14) / 0.09);
  return { g: smooth((u - 0.06) / 0.18) * (1 - smooth((u - 0.76) / 0.18)), turn: turn * 60 * RAD };
}

function radius(angle: number) {
  const side = Math.abs(angle - TOOTH * Math.round(angle / TOOTH));
  const flank = clamp((0.33 - side) / 0.13);
  return 0.77 + 0.23 * flank * flank * (3 - 2 * flank);
}

export function gearClip(grown: number, turn: number) {
  const points = Array.from({ length: POINTS }, (_, i) => {
    const angle = (i / POINTS) * TAU;
    const r = 40 * lerp(1.06, radius(angle - turn), grown);
    return `${(50 + r * Math.sin(angle)).toFixed(2)}% ${(50 - r * Math.cos(angle)).toFixed(2)}%`;
  });
  return `polygon(${points.join()})`;
}
