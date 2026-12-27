import type { Act } from "../moods";
import type { Tint } from "./tint";

export type Puppet = {
  play: (act: Act) => void;
  paint: (tint: Tint, dark: boolean) => void;
  poke: (side: number) => void;
  stop: () => void;
};
