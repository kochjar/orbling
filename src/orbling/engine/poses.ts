import type { Act } from "../moods";

type Eye = { w: number; h: number; tilt: number };
export type Pose = {
  yaw: number;
  pitch: number;
  roll: number;
  l: Eye;
  r: Eye;
  sx: number;
  sy: number;
  rot: number;
  x: number;
  y: number;
  egg: number;
  sq: number;
};
type Part = Partial<Omit<Pose, "l" | "r">> & { l?: Partial<Eye>; r?: Partial<Eye>; e?: Partial<Eye> };
type Ease = "out" | "io" | "up" | "down";
export type Shot = [at: number, pose: Part, morph?: number, opt?: { blink?: boolean; ease?: Ease; spin?: number }];

const EYE: Eye = { w: 1, h: 1, tilt: 0 };
export const REST: Pose = { yaw: 0, pitch: 3, roll: 0, l: EYE, r: EYE, sx: 1, sy: 1, rot: 0, x: 0, y: 0, egg: 0, sq: 0 };
export const KEYS = ["yaw", "pitch", "roll", "sx", "sy", "rot", "x", "y", "egg", "sq"] as const;
export const BODY = new Set(["sx", "sy", "rot", "x", "y", "egg", "sq"]);
const b = { blink: true };
export const EASE: Record<Ease, (u: number) => number> = {
  out: (u) => 1 - (1 - u) ** 5,
  io: (u) => (u < 0.5 ? 8 * u ** 4 : 1 - (-2 * u + 2) ** 4 / 2),
  up: (u) => 1 - (1 - u) ** 2.4,
  down: (u) => u ** 2,
};
export const fill = (p: Part): Pose => ({ ...REST, ...p, l: { ...EYE, ...p.e, ...p.l }, r: { ...EYE, ...p.e, ...p.r } });

const DASH = { w: 1.55, h: 0.2 };
const SPIN: Shot[] = [[0, {}, 0.3, { spin: 1 }]];
export const DECK: [number, Shot[]][] = [
  [
    1.7,
    [
      [0, { yaw: 30, pitch: 25, roll: -13 }, 0.42],
      [1.0, { yaw: 38, pitch: 14, roll: -9 }, 0.3],
    ],
  ],
  [
    1.5,
    [
      [0, { yaw: -34, pitch: 12, roll: 9 }, 0.38, b],
      [0.85, { yaw: -22, pitch: -8, roll: 5 }, 0.32],
    ],
  ],
  [1.4, [[0, { yaw: 7, pitch: -15, roll: 11, e: { w: 1.14, h: 1.24 }, sy: 1.02, sx: 0.99, egg: 2 }, 0.5, b]]],
  [1.15, [[0, { yaw: -5, pitch: 6, roll: 8, rot: 5, r: DASH, l: { h: 1.08 } }, 0.28]]],
  [
    1.4,
    [
      [0, { yaw: -14, pitch: 4, roll: -9, l: { h: 0.86, w: 1.06 }, r: { h: 1.1 }, rot: -4 }, 0.36, b],
      [0.8, { yaw: 14, pitch: 4, roll: -6, l: { h: 0.86, w: 1.06 }, r: { h: 1.1 }, rot: -2 }, 0.4],
    ],
  ],
  [
    1.2,
    [
      [0, { yaw: 58, pitch: 10, roll: -8, x: 0.03 }, 0.4],
      [0.75, { yaw: -6, pitch: 4 }, 0.34],
    ],
  ],
  [1.3, [[0, { yaw: -18, pitch: -24, roll: 9, y: 0.015, sx: 1.03, sy: 0.97 }, 0.45, b]]],
  [1.0, [[0, { pitch: 5, e: DASH, sx: 1.05, sy: 0.95, y: 0.015 }, 0.3]]],
];

export const ACTS: Partial<Record<Act | "poke", [number, Shot[]]>> = {
  spin: [Infinity, SPIN],
  whirl: [Infinity, [[0, { pitch: 2 }, 0.3]]],
  twirl: [Infinity, [[0, { pitch: 2 }, 0.3]]],
  ponder: [
    4.8,
    [
      [0, { yaw: -30, pitch: 26, roll: -12, rot: -6, egg: 5, e: { h: 0.86 } }, 0.42, b],
      [1.0, { yaw: -42, pitch: 14, roll: -10, rot: -7, egg: 5, l: { h: 0.6 }, r: { h: 0.9 } }, 0.34],
      [1.65, { yaw: 32, pitch: 27, roll: 12, rot: 7, egg: 5, e: { h: 0.86 } }, 0.45, b],
      [2.65, { yaw: 6, pitch: -3, e: { w: 1.06, h: 0.6 }, sx: 1.05, sy: 0.95 }, 0.34],
      [3.3, { yaw: 4, pitch: 15, e: { w: 1.1, h: 1.16 }, sx: 0.95, sy: 1.07, y: -0.03, egg: 4 }, 0.34],
      [4.15, { yaw: -12, pitch: 8 }, 0.4, b],
    ],
  ],
  read: [
    3.6,
    [
      ...[-34, -12, 11, 33].map((yaw, i): Shot => [i * 0.27, { yaw, pitch: 0, sx: 1.05, sy: 0.95, sq: 4 }, 0.2]),
      [1.12, { yaw: -34, pitch: -13, sx: 1.05, sy: 0.95, sq: 4 }, 0.26, { ease: "io" }],
      ...[-10, 13, 33].map((yaw, i): Shot => [1.44 + i * 0.27, { yaw, pitch: -13, sx: 1.05, sy: 0.95, sq: 4 }, 0.2]),
      [2.35, { yaw: 3, pitch: 9, e: { w: 1.07, h: 1.12 }, sx: 0.98, sy: 1.04 }, 0.36, b],
      [3.2, { yaw: -34, pitch: 0, sx: 1.05, sy: 0.95, sq: 4 }, 0.36],
    ],
  ],
  wonder: [
    4.2,
    [
      [0, {}, 0.3],
      [0.34, { sx: 1.07, sy: 0.92, pitch: -8, rot: 3 }, 0.18],
      [0.52, { yaw: 32, pitch: 28, roll: 13, rot: -11, sx: 0.97, sy: 1.05, e: { w: 1.15, h: 1.25 } }, 0.45],
      [1.7, { yaw: 0, pitch: 5, roll: 8, rot: -8, l: { h: 0.8 }, r: { h: 1.3, w: 1.1 } }, 0.4, b],
      [2.7, { yaw: 30, pitch: 27, roll: 12, rot: -10, e: { h: 1.1 } }, 0.38, b],
      [3.6, {}, 0.45],
    ],
  ],
  stamp: [
    4.2,
    [
      [0, {}, 0.3],
      [0.4, { pitch: 33, e: { w: 1.15, h: 1.3 }, sy: 1.04, sx: 0.98 }, 0.36],
      [0.98, { pitch: 8, sx: 1.18, sy: 0.77, e: DASH }, 0.09],
      [1.14, { pitch: 24, sx: 0.97, sy: 1.04 }, 0.42],
      [1.55, { pitch: 28, roll: 7, rot: 3 }, 0.4, b],
      [2.35, { pitch: 26, yaw: 10, roll: 5, rot: -3 }, 0.34],
      [3.02, { yaw: 38, pitch: 4, roll: 5, rot: 4 }, 0.3],
      [3.34, { yaw: 40, pitch: -22, roll: 7, rot: 5, e: { h: 1.08 } }, 0.26],
      [3.84, {}, 0.36, b],
    ],
  ],
  down: [
    4.2,
    [
      [0, { yaw: -16, pitch: -26, roll: 6, y: 0.02 }, 0.45],
      [0.95, { yaw: 18, pitch: -25, roll: -6, y: 0.02 }, 0.42],
      [1.7, { yaw: 2, pitch: 12, e: { h: 1.15 } }, 0.38, b],
      ...[2.35, 2.6].flatMap((t): Shot[] => [
        [t, { y: -0.055, pitch: 8, sx: 0.98, sy: 1.03 }, 0.12, { ease: "up" }],
        [t + 0.12, { sx: 1.05, sy: 0.95, pitch: 4 }, 0.12, { ease: "down" }],
      ]),
      [2.95, { yaw: 42, pitch: 2, roll: -8, e: { h: 0.75 } }, 0.42],
      [3.7, {}, 0.45, b],
    ],
  ],
  surprise: [
    2.6,
    [
      [0, {}, 0.1],
      [0.1, { sx: 1.17, sy: 0.8, pitch: -8, e: { h: 0.6, w: 1.1 } }, 0.16],
      [0.28, { y: -0.27, sx: 0.87, sy: 1.16, pitch: 12, egg: 5, e: { w: 1.16, h: 1.26 } }, 0.27, { ease: "up" }],
      [0.55, { sx: 0.95, sy: 1.06, pitch: 4, e: { w: 1.16, h: 1.26 } }, 0.17, { ease: "down" }],
      [0.72, { sx: 1.16, sy: 0.85, pitch: -2, e: { w: 1.18, h: 1.18 } }, 0.08],
      [0.82, { pitch: 5, e: { w: 1.16, h: 1.26 } }, 0.4],
      [1.3, { yaw: -24, pitch: 5, e: { w: 1.13, h: 1.22 } }, 0.2],
      [1.55, { yaw: 24, pitch: 5, e: { w: 1.13, h: 1.22 } }, 0.24],
      [1.95, { pitch: 4, e: { w: 1.1, h: 1.15 } }, 0.35, b],
    ],
  ],
  sleep: [
    5.6,
    [
      [0, { e: { h: 0.75 } }, 0.5],
      [0.55, { pitch: -6, e: { h: 0.4, w: 1.15 }, rot: 3 }, 0.6],
      [1.2, { pitch: -18, roll: 6, rot: 9, x: 0.02, y: 0.03, e: DASH }, 0.7],
      ...[1.9, 2.7, 3.4].map((t, i): Shot => [
        t,
        { pitch: -18 + (i % 2 ? 2 : 0), roll: 6, rot: 9, x: 0.02, y: 0.03, e: DASH, sx: i % 2 ? 1 : 1.03, sy: i % 2 ? 0.98 : 1.04 },
        0.8,
        { ease: "io" },
      ]),
      [4.0, { yaw: 8, pitch: -4, roll: 6, rot: 8, x: 0.02, y: 0.03, l: DASH, r: { h: 0.7 } }, 0.35],
      [4.55, { pitch: -19, roll: 6, rot: 9, x: 0.02, y: 0.03, e: DASH }, 0.5],
      [5.2, { e: { h: 0.75 } }, 0.4],
    ],
  ],
  shake: [
    2.4,
    [
      [0, { e: { h: 0.6, w: 1.1 }, sx: 1.04, sy: 0.95 }, 0.1],
      ...[-38, 38, -28, 19].map((yaw, i): Shot => [
        0.1 + i * 0.13,
        { yaw, pitch: 0, x: yaw / 760, rot: yaw / 8, e: { h: 0.6, w: 1.1 } },
        0.13,
        { ease: "io" },
      ]),
      [0.64, { pitch: -15, y: 0.025, sx: 1.05, sy: 0.93, l: { h: 0.75, tilt: 20 }, r: { h: 0.75, tilt: -20 } }, 0.45],
      [1.45, { pitch: 9, roll: 5, y: 0.01, l: { h: 0.95, tilt: 14 }, r: { h: 0.95, tilt: -14 } }, 0.4, b],
      [2.1, {}, 0.3],
    ],
  ],
  gear: [
    4,
    [
      [0, { pitch: 4 }, 0.3],
      [0.9, { yaw: -10, pitch: -12, e: { h: 0.78 } }, 0.4],
      [2.0, { yaw: 12, pitch: -10, e: { h: 0.78 } }, 0.4],
      [3.1, { pitch: 6 }, 0.4],
    ],
  ],
  poke: [
    1.5,
    [
      [0, { sx: 1.14, sy: 0.8, pitch: 2, e: { w: 1.4, h: 0.22 } }, 0.12],
      [0.34, { y: -0.16, sx: 0.93, sy: 1.09, pitch: 14, e: { w: 1.1, h: 1.16 } }, 0.2, { ease: "up" }],
      [0.54, { sx: 0.97, sy: 1.04, pitch: 6, e: { w: 1.1, h: 1.16 } }, 0.17, { ease: "down" }],
      [0.71, { sx: 1.08, sy: 0.92, pitch: 2 }, 0.08],
      [0.8, {}, 0.5],
    ],
  ],
  tick: [
    1.6,
    [
      [0, { yaw: 24, pitch: -10, roll: 5, e: { h: 0.94 } }, 0.3],
      [0.36, { yaw: 30, pitch: 2, roll: 6, sx: 1.05, sy: 0.93, rot: 3, e: { h: 0.8 } }, 0.14],
      [0.54, { yaw: 22, pitch: 15, roll: 3, y: -0.07, sx: 0.96, sy: 1.06, rot: -2, e: { w: 1.24, h: 0.5 } }, 0.2, { ease: "up" }],
      [0.76, { yaw: 20, pitch: 6, y: 0, sx: 1.05, sy: 0.94, e: { w: 1.24, h: 0.46 } }, 0.13, { ease: "down" }],
      [0.9, { yaw: 18, pitch: 6, e: { w: 1.14, h: 0.72 } }, 0.32],
    ],
  ],
  dots: [3.6, [[0, {}, 0.3]]],
  roll: [
    3.1,
    [
      [0, { pitch: 3, x: 0.03, rot: 2, sx: 1.04, sy: 0.955 }, 0.4],
      [0.42, { pitch: 3, x: -0.05, y: -0.035, sx: 0.985, sy: 1.02 }, 0.5],
      [1.05, { pitch: 3, sx: 1.015, sy: 0.985 }, 0.6],
      [1.75, { pitch: 3 }, 0.5, b],
    ],
  ],
};

export const WINKS = new Set(
  DECK.map(([, shots], i) => [shots, i] as const)
    .filter(([shots]) => shots.some(([, p]) => p.e === DASH || p.r === DASH || p.l === DASH))
    .map(([, i]) => i),
);
