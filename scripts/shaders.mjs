import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { prepareShader } from "@vgpu/wgsl/prepare";
import { GlslBackendOptions, GlslVersion, GlslWriterFlags, ShaderStage, WgslFrontend, initSync } from "web-naga";

const ENGINE = new URL("../src/orbling/engine/", import.meta.url);
const SHADERS = new URL("shaders/", ENGINE);

const MARCHED = ["core", "morph", "form", "march", "tint", "painted", "main"];
const PARTS = {
  googly: ["core", "morph", "march", "tint", "painted", "main"],
  cloud: ["core", "morph", "form", "tint", "painted", "main"],
  plush: ["core", "form", "march", "tint", "painted"],
  hair: ["core", "tint"],
  finish: [],
};

initSync({ module: await readFile(new URL(import.meta.resolve("web-naga").replace(/[^/]+$/, "web_naga_bg.wasm"))) });

const read = (name) => readFile(new URL(`${name}.wgsl`, SHADERS), "utf8");
const tidy = (code) => code.replace(/\s*\n\s*/g, "\n").trim();

async function sourceOf(name) {
  const parts = await Promise.all([name, ...(PARTS[name] ?? MARCHED)].map(read));
  return tidy(parts.join("\n"));
}

function withFixedDirections(wgsl) {
  return wgsl.replace(/normalize\(vec3f\((-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\)\)/g, (_, ...found) => {
    const direction = found.slice(0, 3).map(Number);
    const length = Math.hypot(...direction);
    return `vec3f(${direction.map((value) => (value / length).toFixed(9)).join(", ")})`;
  });
}

function toGlsl(wgsl, stage, entry) {
  const options = GlslBackendOptions.new();
  options.version = GlslVersion.embedded(300);
  options.stage = stage;
  options.flags = GlslWriterFlags.AdjustCoordinateSpace;
  const glsl = WgslFrontend.new().parse(wgsl).to_glsl(entry, options);
  return tidy(glsl.replace(/_block_\d+(Fragment|Vertex)/g, "Block").replace(/(_group_\d+_binding_\d+)_[vf]s/g, "$1"));
}

function glslOf(wgsl) {
  const fixed = withFixedDirections(wgsl);
  const shader = { fragment: toGlsl(fixed, ShaderStage.Fragment, "fs_main") };
  return wgsl.includes("fn vs_main") ? { vertex: toGlsl(fixed, ShaderStage.Vertex, "vs_main"), ...shader } : shader;
}

async function save(folder, name, code) {
  await writeFile(new URL(`${folder}/generated/${name}.ts`, ENGINE), code);
}

const isShared = (name) => MARCHED.includes(name);
const names = (await readdir(SHADERS)).map((file) => file.replace(".wgsl", "")).filter((name) => !isShared(name));

for (const folder of ["vgpu", "webgl"]) {
  const generated = new URL(`${folder}/generated/`, ENGINE);
  await rm(generated, { recursive: true, force: true });
  await mkdir(generated, { recursive: true });
}

for (const name of names) {
  const wgsl = await sourceOf(name);
  const prepared = JSON.stringify(prepareShader(wgsl));
  await save("vgpu", name, `import type { ShaderSource } from "vgpu";\n\nexport default ${prepared} as unknown as ShaderSource;\n`);
  await save("webgl", name, `import type { Glsl } from "../program";\n\nexport default ${JSON.stringify(glslOf(wgsl))} as Glsl;\n`);
}

for (const [folder, type] of [
  ["vgpu", 'import type { ShaderSource as Source } from "vgpu";'],
  ["webgl", 'import type { Glsl as Source } from "../program";'],
]) {
  const loaders = names.map((name) => `  ${name}: () => import("./${name}"),`).join("\n");
  await save(folder, "index", `${type}\n\nexport const SOURCES: Record<string, () => Promise<{ default: Source }>> = {\n${loaders}\n};\n`);
}

console.log(`${names.length} shaders written for vgpu and WebGL`);
