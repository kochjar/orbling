import type { ChangeEvent, CSSProperties } from "react";
import type { Mood } from "../orbling";
import { HUE_TRACK, MOST_SATURATION, hueSwatch, saturationTrack, shade, type Color } from "./color";
import { ABOUT, REEL } from "./states";

type SliderProps = {
  label: string;
  value: number;
  max: number;
  track: string;
  at: string;
  onChange: (value: number) => void;
};

function Slider({ label, value, max, track, at, onChange }: SliderProps) {
  function change(event: ChangeEvent<HTMLInputElement>) {
    onChange(event.target.valueAsNumber);
  }

  return (
    <label className="slide">
      <span>{label}</span>
      <input
        type="range"
        min={0}
        max={max}
        value={value}
        onChange={change}
        style={{ "--track": track, "--at": at } as CSSProperties}
      />
    </label>
  );
}

export function ColorSliders({ color, onColor }: { color: Color; onColor: (color: Color) => void }) {
  return (
    <div className="slides">
      <Slider
        label="Color"
        value={color.hue}
        max={360}
        track={HUE_TRACK}
        at={hueSwatch(color.hue)}
        onChange={(hue) => onColor({ ...color, hue })}
      />
      <Slider
        label="Saturation"
        value={Math.round(color.saturation * 100)}
        max={MOST_SATURATION * 100}
        track={saturationTrack(color.hue)}
        at={shade(color)}
        onChange={(percent) => onColor({ ...color, saturation: percent / 100 })}
      />
    </div>
  );
}

export type Playing = Mood | "all";

const CHIPS: { value: Playing; name: string }[] = [
  { value: "all", name: "All" },
  ...REEL.map(({ mood }) => ({ value: mood, name: ABOUT[mood].name })),
];

export function StateChips({ playing, onPlay }: { playing: Playing; onPlay: (playing: Playing) => void }) {
  return (
    <div className="chips" role="group" aria-label="State">
      {CHIPS.map(({ value, name }) => (
        <button key={value} data-value={value} aria-pressed={value === playing} onClick={() => onPlay(value)}>
          {name}
        </button>
      ))}
    </div>
  );
}
