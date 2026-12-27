import type { ShaderSource as Source } from "vgpu";

export const SOURCES: Record<string, () => Promise<{ default: Source }>> = {
  bubble: () => import("./bubble"),
  chrome: () => import("./chrome"),
  clay: () => import("./clay"),
  cloud: () => import("./cloud"),
  finish: () => import("./finish"),
  flat: () => import("./flat"),
  ghost: () => import("./ghost"),
  glow: () => import("./glow"),
  googly: () => import("./googly"),
  hair: () => import("./hair"),
  ice: () => import("./ice"),
  jelly: () => import("./jelly"),
  nova: () => import("./nova"),
  plush: () => import("./plush"),
  snowball: () => import("./snowball"),
  yarn: () => import("./yarn"),
};
