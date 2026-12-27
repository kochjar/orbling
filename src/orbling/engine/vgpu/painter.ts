import { effect, frame, init, sampler, surface, target, type Effect, type Frame, type Gpu, type Surface, type Target } from "vgpu";
import type { Kind } from "../../kinds";
import { padSize, type Job, type Painter } from "../painter";
import { finishOf } from "../values";
import { FUR_PAD, PAD, makeMaterial, type Material } from "./materials";
import finishSource from "./generated/finish";

const CLEAR = [0, 0, 0, 0] as const;

export class VgpuPainter implements Painter {
  lost = false;
  private materials = new Map<Kind, Material | null>();
  private screens = new Map<HTMLCanvasElement, Surface>();
  private pads = new Map<string, Target>();

  static async open() {
    const gpu = await init();
    const linear = sampler(gpu, { magFilter: "linear", minFilter: "linear" });
    const finish = effect(gpu, finishSource, { set: { linear } });
    await finish.compile({ colors: [navigator.gpu.getPreferredCanvasFormat()] });
    return new VgpuPainter(gpu, finish);
  }

  private constructor(
    private gpu: Gpu,
    private finish: Effect,
  ) {
    gpu.lost.then(() => (this.lost = true));
  }

  begin() {}

  ready(kind: Kind) {
    if (!this.materials.has(kind)) this.load(kind);
    return !!this.materials.get(kind);
  }

  paint(jobs: Job[]) {
    frame(this.gpu, (now) => jobs.forEach((job) => this.draw(now, job)));
  }

  drop(canvas: HTMLCanvasElement) {
    this.screens.get(canvas)?.dispose();
    this.screens.delete(canvas);
  }

  private async load(kind: Kind) {
    this.materials.set(kind, null);
    try {
      this.materials.set(kind, await makeMaterial(this.gpu, kind));
    } catch (error) {
      console.error(error);
    }
  }

  private draw(now: Frame, { canvas, actor, px }: Job) {
    const material = this.materials.get(actor.id)!;
    const size = padSize(actor.id, px);
    const pad = this.pad(size, material.fur);
    now.pass({ target: pad, clear: CLEAR }, (pass) => material.paint(pass, actor, size));
    this.finish.set({ picture: pad.color, finish: finishOf(actor, px) });
    now.pass({ target: this.screen(canvas, px), clear: CLEAR }, this.finish);
  }

  private pad(size: number, fur: boolean) {
    const key = `${size}${fur ? "-fur" : ""}`;
    const kept = this.pads.get(key);
    if (kept) return kept;
    const [format] = PAD.colors;
    const made = target(this.gpu, { size: [size, size], format, depth: fur && FUR_PAD.depth });
    this.pads.set(key, made);
    return made;
  }

  private screen(canvas: HTMLCanvasElement, px: number) {
    const kept = this.screens.get(canvas);
    if (kept) {
      if (kept.size[0] !== px) kept.resize([px, px]);
      return kept;
    }
    const made = surface(this.gpu, canvas, { size: [px, px] });
    this.screens.set(canvas, made);
    return made;
  }
}
