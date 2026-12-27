import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { Orbling } from "../orbling";
import { AddButtons } from "./add-buttons";
import { PLAIN, isPlain, type Color } from "./color";
import { ColorSliders, StateChips, type Playing } from "./controls";
import type { Pick } from "./gallery";
import { Chat, Sizes } from "./previews";
import { ABOUT, REEL } from "./states";
import { ThemeButton } from "./theme-button";
import { usePhone } from "./use-phone";
import { useReel } from "./use-reel";

type StudioProps = { pick: Pick; color: Color; onColor: (color: Color) => void; onBack: () => void };

export function Studio({ pick, color, onColor, onBack }: StudioProps) {
  const [playing, setPlaying] = useState<Playing>("all");
  const reel = useReel(REEL, playing === "all");
  const mood = playing === "all" ? reel : playing;
  const orbling = { kind: pick.kind, shape: pick.shape, mood, ...color };

  return (
    <main className="page studio">
      <header className="top">
        <button className="back" onClick={onBack}>
          <ChevronLeft size={16} strokeWidth={1.8} />
          All orblings
        </button>
        <div className="tools">
          {!isPlain(color) && (
            <button className="reset" onClick={() => onColor(PLAIN)}>
              Reset color
            </button>
          )}
          <ThemeButton />
        </div>
      </header>
      <section className="stage">
        <div className="picked">
          <span className="subject" data-picked>
            <Orbling {...orbling} size={usePhone() ? 140 : 180} />
          </span>
        </div>
        <div className="plate">
          <h1>{pick.name}</h1>
          <p>{ABOUT[mood].name}</p>
        </div>
        <AddButtons pick={pick} color={color} />
        <div className="controls">
          <ColorSliders color={color} onColor={onColor} />
          <StateChips playing={playing} onPlay={setPlaying} />
        </div>
      </section>
      <section className="looks">
        <Chat {...orbling} question="Can you help me with this?" size={32} />
        <Chat {...orbling} question="Can you look this up?" size={16} />
        <Sizes {...orbling} />
      </section>
    </main>
  );
}
