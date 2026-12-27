import type { Kind } from "../kinds";
import type { Actor } from "./actor";

export type Job = { canvas: HTMLCanvasElement; actor: Actor; px: number };

export type Painter = {
  readonly lost: boolean;
  begin: () => void;
  ready: (kind: Kind) => boolean;
  paint: (jobs: Job[]) => void;
  drop: (canvas: HTMLCanvasElement) => void;
};

export const padSize = (kind: Kind, px: number) => (kind === "plush" ? px * 2 : px);

export function fit(canvas: HTMLCanvasElement, px: number) {
  if (canvas.width !== px || canvas.height !== px) canvas.width = canvas.height = px;
}
