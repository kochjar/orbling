export type Kind =
  | "clay"
  | "glow"
  | "flat"
  | "nova"
  | "chrome"
  | "cloud"
  | "plush"
  | "jelly"
  | "googly"
  | "ice"
  | "ghost"
  | "bubble"
  | "yarn"
  | "pixel"
  | "pixel-flat"
  | "snowball";

export type Shape = "round" | "cube" | "pyramid";

export type KindSpec = {
  name: string;
  cube: boolean;
  dot: string;
  stiffness: number;
  damping: number;
  eye: [width: number, height: number, spread: number];
  float?: number;
  give?: number;
  fps?: number;
  frame?: number;
};

export const FRAME = 0.56;

export const KINDS: Record<Kind, KindSpec> = {
  clay: { name: "Clay", cube: true, dot: "#6b97e6", stiffness: 190, damping: 17, fps: 16, eye: [0.115, 0.215, 0.33] },
  glow: { name: "Glow", cube: true, dot: "#5b8ce6", stiffness: 170, damping: 14, float: 0.04, eye: [0.11, 0.215, 0.32] },
  flat: { name: "Flat", cube: true, dot: "#6f9ff6", stiffness: 170, damping: 14, float: 0.04, eye: [0.115, 0.22, 0.32] },
  nova: { name: "Nova", cube: true, dot: "#3f6fe6", stiffness: 170, damping: 14, float: 0.06, eye: [0.105, 0.21, 0.32] },
  chrome: { name: "Chrome", cube: true, dot: "#7ea9ee", stiffness: 170, damping: 13, float: 0.04, eye: [0.11, 0.215, 0.32] },
  cloud: { name: "Cloud", cube: false, dot: "#9fc3f8", stiffness: 70, damping: 8, float: 0.1, eye: [0.12, 0.215, 0.33] },
  plush: { name: "Plush", cube: true, dot: "#8fb8f6", stiffness: 120, damping: 9, eye: [0.12, 0.2, 0.33] },
  jelly: { name: "Jelly", cube: true, dot: "#5f9bf4", stiffness: 80, damping: 6, float: 0.08, eye: [0.105, 0.2, 0.32] },
  googly: { name: "Googly", cube: true, dot: "#4f8df0", stiffness: 58, damping: 3.4, give: 0.3, eye: [0.37, 1, 0.39] },
  ice: { name: "Ice", cube: true, dot: "#8cc0f4", stiffness: 300, damping: 22, eye: [0.115, 0.215, 0.32] },
  ghost: { name: "Ghost", cube: false, dot: "#a9c6f9", stiffness: 70, damping: 8, float: 0.14, give: 0.09, eye: [0.12, 0.225, 0.32] },
  bubble: { name: "Bubble", cube: true, dot: "#a9b4f6", stiffness: 80, damping: 6, float: 0.08, eye: [0.105, 0.2, 0.32] },
  yarn: { name: "Yarn", cube: true, dot: "#6f9ff0", stiffness: 140, damping: 11, eye: [0.11, 0.2, 0.33] },
  pixel: { name: "Pixel", cube: true, dot: "#5888e8", stiffness: 240, damping: 16, fps: 10, eye: [0.1, 0.2, 0.32] },
  "pixel-flat": { name: "Pixel flat", cube: true, dot: "#689cf6", stiffness: 240, damping: 18, fps: 15, eye: [0.1, 0.2, 0.32] },
  snowball: { name: "Snowball", cube: false, dot: "#b4cdf8", stiffness: 130, damping: 11, frame: 0.44, eye: [0.12, 0.21, 0.33] },
};

const FORMS: Record<Shape, number> = { round: 0, cube: 1, pyramid: -1 };

export function formOf(kind: Kind, shape: Shape) {
  if (!KINDS[kind].cube) return 0;
  return shape === "pyramid" && kind.startsWith("pixel") ? 0 : FORMS[shape];
}
