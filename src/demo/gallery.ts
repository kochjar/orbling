import { KINDS, type Kind, type Shape } from "../orbling";

export type Pick = { id: string; name: string; kind: Kind; shape: Shape };

const NAMES = Object.keys(KINDS) as Kind[];

const round = NAMES.map((kind): Pick => ({ id: kind, name: KINDS[kind].name, kind, shape: "round" }));

const cubes = NAMES.filter((kind) => KINDS[kind].cube).map((kind): Pick => ({
  id: `${kind}-cube`,
  name: `${KINDS[kind].name} cube`,
  kind,
  shape: "cube",
}));

const hasCube = (pick: Pick) => Boolean(KINDS[pick.kind].cube);

const isGoogly = (pick: Pick) => pick.kind === "googly";

const picks = [...round.filter(hasCube), ...cubes, ...round.filter((pick) => !hasCube(pick))];

export const PICKS = [
  ...picks.filter((pick) => !isGoogly(pick)),
  // ...picks.filter(isGoogly),
];

export const findPick = (id: string) => PICKS.find((pick) => pick.id === id) ?? null;
