import { isPlain, type Color } from "./color";
import type { Pick } from "./gallery";

const SITE = "https://orbling.vercel.app";

export const COMMAND = `npx shadcn@latest add ${SITE}/r/orbling.json`;

function propsOf({ kind, shape }: Pick, color: Color) {
  const props = [`kind="${kind}"`];
  if (shape === "cube") props.push(`shape="cube"`);
  if (!isPlain(color) && color.hue % 360) props.push(`hue={${color.hue}}`);
  if (color.saturation !== 1) props.push(`saturation={${color.saturation}}`);
  return props.join(" ");
}

export const promptFor = (
  pick: Pick,
  color: Color,
) => `Add the ${pick.name} orbling from ${SITE} to this project. It is an animated React avatar for an AI assistant that shows what the assistant is doing.

1. From the folder of the app that shows the assistant, run:

${COMMAND} --yes

It copies the source to components/orbling and installs its one dependency, @paper-design/shaders. If the project has no components.json, use the install without shadcn from ${SITE}/llms.txt instead.

2. Show it where the assistant appears, for example beside its status line or its messages:

import { Orbling } from "@/components/orbling";

<Orbling ${propsOf(pick, color)} mood="thinking" size={24} />

3. Set mood from what the assistant is doing right now: thinking, reading, working, typing, asking, waiting, error, and idle when it is done.

All moods and props are in ${SITE}/llms.txt.`;
