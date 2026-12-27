export const TAU = Math.PI * 2;
export const RAD = Math.PI / 180;

export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
export const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;
export const nearest = (angle: number) => angle - TAU * Math.round(angle / TAU);

export function smooth(value: number) {
  const v = clamp(value);
  return v * v * v * (v * (6 * v - 15) + 10);
}
