import { Orbling, OrblingStatus } from "../orbling";
import { AddButtons } from "./add-buttons";
import { PLAIN } from "./color";
import { Command } from "./command";
import { findPick, type Pick } from "./gallery";
import type { Step } from "./states";
import { usePhone } from "./use-phone";
import { useReel } from "./use-reel";

const STAR: { pick: Pick; reel: Step[] } = {
  pick: findPick("jelly")!,
  reel: [
    { mood: "working", seconds: 4 },
    { mood: "typing", seconds: 4.6 },
    { mood: "asking", seconds: 8.4 },
  ],
};
const FRIENDS = ["plush", "ice-cube", "glow-cube", "clay"].map((id) => findPick(id)!);

type HeroProps = { onOpen: (pick: Pick) => void };

function Friend({ pick, onOpen }: HeroProps & { pick: Pick }) {
  return (
    <button aria-label={pick.name} onClick={() => onOpen(pick)}>
      <Orbling kind={pick.kind} shape={pick.shape} mood="watching" size={usePhone() ? 62 : 104} />
    </button>
  );
}

export function Hero({ onOpen }: HeroProps) {
  const { pick, reel } = STAR;
  const [plush, ice, glow, clay] = FRIENDS;
  const star = { kind: pick.kind, shape: pick.shape, mood: useReel(reel) };

  return (
    <section className="hero">
      <h1>Animated avatars for AI chat</h1>
      <p>
        A free AI mascot for your React app. It shows what your assistant is doing, from thinking to asking a question.
      </p>
      <div className="cast">
        <Friend pick={plush} onOpen={onOpen} />
        <Friend pick={ice} onOpen={onOpen} />
        <button className="star" aria-label={pick.name} onClick={() => onOpen(pick)}>
          <Orbling {...star} size={usePhone() ? 140 : 184} />
        </button>
        <Friend pick={glow} onOpen={onOpen} />
        <Friend pick={clay} onOpen={onOpen} />
      </div>
      <OrblingStatus {...star} />
      <AddButtons pick={pick} color={PLAIN} />
      <Command />
    </section>
  );
}
