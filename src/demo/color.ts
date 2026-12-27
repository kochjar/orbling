import { swatch, tintAt, tintHex } from "../orbling/engine/tint";

export type Color = { hue: number; saturation: number };

export const PLAIN: Color = { hue: 0, saturation: 1 };
export const MOST_SATURATION = 1.4;

export const shade = ({ hue, saturation }: Color) => tintHex("#4f83e8", tintAt(hue, saturation));
export const isPlain = ({ hue, saturation }: Color) => hue % 360 === 0 && saturation === 1;
export const hueSwatch = swatch;

const HUES = Array.from({ length: 37 }, (_, i) => swatch(i * 10));
const SATURATIONS = [0, 0.35, 0.7, 1.05, MOST_SATURATION];

export const HUE_TRACK = `linear-gradient(90deg, ${HUES.join()})`;
export const saturationTrack = (hue: number) =>
  `linear-gradient(90deg, ${SATURATIONS.map((saturation) => shade({ hue, saturation })).join()})`;
