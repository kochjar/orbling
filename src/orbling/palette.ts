import { useMemo, type CSSProperties } from "react";
import { tintAt, tintHex, type Tint } from "./engine/tint";
import type { Kind } from "./kinds";

const COLORS = {
  "--ball": "#93bdf4",
  "--ground-light": "#d3e7fd",
  "--ground-dark": "#4478da",
  "--eye": "#071540",
  "--blue": "#4c80de",
  "--blue-deep": "#1a429f",
  "--underside": "#2258ce66",
  "--dot-top": "#6b9aeb",
  "--dot-low": "#5b8ae0",
};
const DARK = { "--blue": "#8db5f8", "--blue-deep": "#5f93ee" };
const FLAT = { "--dot-top": "#8fb5fa", "--dot-low": "#8fb5fa" };

function colorsOf(kind: Kind, tint: Tint, dark: boolean) {
  const colors = { ...COLORS, ...(dark && DARK), ...(kind === "flat" && FLAT) };
  return Object.fromEntries(Object.entries(colors).map(([name, color]) => [name, tintHex(color, tint)])) as CSSProperties;
}

export function usePalette(kind: Kind, hue: number, saturation: number, dark: boolean) {
  const tint = useMemo(() => tintAt(hue, saturation), [hue, saturation]);
  const colors = useMemo(() => colorsOf(kind, tint, dark), [kind, tint, dark]);
  return { tint, colors };
}
