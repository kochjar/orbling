import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";

const SITE = "https://orbling.vercel.app";
const SOURCE = new URL("../src/orbling/", import.meta.url);
const OUTPUT = new URL("../public/r/", import.meta.url);

const VGPU = "engine/vgpu/";
const OPEN = "engine/open.ts";
const names = (await readdir(SOURCE, { recursive: true })).filter((name) => /\.(ts|tsx|css)$/.test(name)).sort();

async function read(name) {
  const source = await readFile(new URL(name, SOURCE), "utf8");
  return name.startsWith("engine/") ? `/* eslint-disable */\n// @ts-nocheck\n${source}` : source;
}

const fileOf = (name, content) => ({
  path: `registry/orbling/${name}`,
  type: "registry:file",
  target: `components/orbling/${name}`,
  content,
});

const license = fileOf("LICENSE", await readFile(new URL("../LICENSE", import.meta.url), "utf8"));
const all = await Promise.all(names.map(async (name) => fileOf(name, await read(name))));
const light = [...all.filter(({ target }) => !target.includes(VGPU)), license];
const vgpu = [
  ...all.filter(({ target }) => !target.endsWith(`orbling/${OPEN}`)),
  fileOf(OPEN, 'export { openPainter } from "./vgpu/open";\n'),
  license,
];

const DESCRIPTION =
  "Animated avatars for AI assistants that show what the assistant is doing: thinking, reading, typing, working, asking and more.";

const itemOf = (name, title, description, dependencies, files) => ({
  $schema: "https://ui.shadcn.com/schema/registry-item.json",
  name,
  type: "registry:item",
  title,
  description,
  meta: { license: "MIT with Commons Clause" },
  dependencies: ["@paper-design/shaders@^0.0.82", ...dependencies],
  docs: `Import from "@/components/orbling". <Orbling kind="clay" mood="thinking" /> or <OrblingStatus mood="working" />. Docs: ${SITE}/llms.txt`,
  files,
});

const items = [
  itemOf("orbling", "Orbling", DESCRIPTION, [], light),
  itemOf(
    "orbling-vgpu",
    "Orbling on vgpu",
    `${DESCRIPTION} Draws with vgpu on WebGPU, and with WebGL 2 where that is missing.`,
    ["vgpu@^0.7.1", "@webgpu/types"],
    vgpu,
  ),
];

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "orbling",
  homepage: SITE,
  items: items.map((item) => ({ ...item, files: item.files.map(({ content, ...file }) => file) })),
};

await mkdir(OUTPUT, { recursive: true });
for (const item of items) await writeFile(new URL(`${item.name}.json`, OUTPUT), `${JSON.stringify(item, null, 2)}\n`);
await writeFile(new URL("registry.json", OUTPUT), `${JSON.stringify(registry, null, 2)}\n`);
