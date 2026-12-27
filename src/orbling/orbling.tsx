"use client";

import { useRef } from "react";
import { Effects } from "./effects";
import { Glow } from "./glow";
import { formOf, type Kind, type Shape } from "./kinds";
import type { Mood } from "./moods";
import { usePalette } from "./palette";
import { useAct } from "./use-act";
import { useDark, type Theme } from "./use-dark";
import { canvasSize, isGlow, isSmall, usePuppet } from "./use-puppet";
import "./orbling.css";

export type OrblingProps = {
  kind?: Kind;
  shape?: Shape;
  mood?: Mood;
  size?: number;
  hue?: number;
  saturation?: number;
  theme?: Theme;
  label?: string;
  className?: string;
};

export function Orbling({
  kind = "clay",
  shape = "round",
  mood = "idle",
  size = 72,
  hue = 0,
  saturation = 1,
  theme = "auto",
  label,
  className = "",
}: OrblingProps) {
  const root = useRef<HTMLSpanElement>(null);
  const [act, advance] = useAct(mood);
  const dark = useDark(theme);
  const { tint, colors } = usePalette(kind, hue, saturation, dark);
  const form = formOf(kind, shape);
  const poke = usePuppet(root, { kind, form, size, act, tint, dark });
  const px = canvasSize(kind, size);

  return (
    <span
      ref={root}
      className={`orbling ${className}`.trim()}
      data-kind={kind}
      data-act={act}
      data-small={isSmall(size) || undefined}
      style={{ fontSize: size, ...colors }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={!label}
      onPointerDown={poke}
    >
      {act !== "idle" && act !== "watch" && <span key={act} className="orbling-clock" onAnimationIteration={advance} />}
      <Effects />
      {isGlow(kind, form) ? (
        <Glow />
      ) : (
        <canvas key={`${kind}-${form}-${size}`} className="orbling-canvas" style={{ width: px, height: px }} />
      )}
    </span>
  );
}
