import { draw, effect, sampler, texture, type GeometryLike, type Gpu, type ShaderSource } from "vgpu";
import type { Kind } from "../../kinds";
import type { Actor } from "../actor";
import { BLADE, HAIRS, PUFF, STRAND, groom, hairsAt, puffs } from "../meshes";
import { hairOf, orbOf } from "../values";
import { SOURCES } from "./generated";

type Pass = { draw: (item: ReturnType<typeof effect> | ReturnType<typeof draw>, options?: { instances: number }) => void };

export type Material = { fur: boolean; paint: (pass: Pass, actor: Actor, px: number) => void };

export const PAD = { colors: ["rgba8unorm"], sampleCount: 1 } as const;
export const FUR_PAD = { ...PAD, depth: "depth24plus" } as const;

async function plain(gpu: Gpu, source: ShaderSource): Promise<Material> {
  const body = await effect(gpu, source).compile(PAD);
  return {
    fur: false,
    paint(pass, actor, px) {
      body.set({ orb: orbOf(actor, px) });
      pass.draw(body);
    },
  };
}

function puffTexture(gpu: Gpu) {
  const size = [PUFF, PUFF, PUFF] as const;
  const made = texture(gpu, { kind: "3d", size, format: "r8unorm", usage: ["texture_binding", "copy_dst"] });
  gpu.device.gpu.queue.writeTexture({ texture: made.gpu }, puffs(), { bytesPerRow: PUFF, rowsPerImage: PUFF }, size);
  return made;
}

const fours = (flat: ArrayLike<number>) =>
  Array.from({ length: flat.length / 4 }, (_, i) => Array.from({ length: 4 }, (_, k) => flat[i * 4 + k]));

async function cloud(gpu: Gpu, source: ShaderSource): Promise<Material> {
  const wrap = sampler(gpu, {
    addressModeU: "repeat",
    addressModeV: "repeat",
    addressModeW: "repeat",
    magFilter: "linear",
    minFilter: "linear",
  });
  const body = await effect(gpu, source, { set: { puffs: puffTexture(gpu), wrap } }).compile(PAD);
  return {
    fur: false,
    paint(pass, actor, px) {
      body.set({ orb: orbOf(actor, px), lobes: { at: fours(actor.lobes!.out) } });
      pass.draw(body);
    },
  };
}

const VERTEX = 0x20;
const COPY_DST = 0x08;

function makeCoat(gpu: Gpu): GeometryLike {
  const strands = groom();
  const device = gpu.device.gpu;
  const coat = device.createBuffer({ size: strands.byteLength, usage: VERTEX | COPY_DST });
  device.queue.writeBuffer(coat, 0, strands);
  const attributes = STRAND.parts.map(({ size, offset }, shaderLocation) => ({
    shaderLocation,
    offset,
    format: `float32x${size as 3 | 4}` as const,
  }));
  return {
    topology: "triangle-strip",
    vertexCount: BLADE,
    instanceCount: HAIRS,
    vertexBuffers: [coat],
    vertexBufferLayouts: [{ arrayStride: STRAND.bytes, stepMode: "instance", attributes }],
  };
}

async function plush(gpu: Gpu, source: ShaderSource): Promise<Material> {
  const { default: hairSource } = await SOURCES.hair();
  const skin = effect(gpu, source);
  const hair = draw(gpu, { shader: hairSource, geometry: makeCoat(gpu) });
  await Promise.all([skin.compile(FUR_PAD), hair.compile(FUR_PAD)]);
  return {
    fur: true,
    paint(pass, actor, px) {
      const orb = orbOf(actor, px);
      skin.set({ orb });
      hair.set({ orb, hair: hairOf(actor, px) });
      pass.draw(skin);
      pass.draw(hair, { instances: hairsAt(px) });
    },
  };
}

const MAKERS: Partial<Record<Kind, typeof plain>> = { cloud, plush };

export async function makeMaterial(gpu: Gpu, kind: Kind) {
  const { default: source } = await SOURCES[kind]();
  return (MAKERS[kind] ?? plain)(gpu, source);
}
