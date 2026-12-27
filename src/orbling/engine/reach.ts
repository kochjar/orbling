import type { Kind } from "../kinds";
import type { Actor } from "./actor";

const REACH: Partial<Record<Kind, number>> = { snowball: 1.9, ghost: 2, yarn: 1.4, googly: 1.42 };

export function reach({ id, form, lobes }: Actor) {
  if (!lobes) return (REACH[id] ?? 1.25) * (1 + 0.3 * Math.abs(form.x));
  const { out } = lobes;
  let far = 1.02;
  for (let i = 0; i < out.length; i += 4) far = Math.max(far, Math.hypot(out[i], out[i + 1], out[i + 2]) + out[i + 3]);
  return far + 0.42;
}
