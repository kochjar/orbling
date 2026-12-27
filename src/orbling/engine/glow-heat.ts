import {
  ShaderFitOptions,
  ShaderMount,
  defaultObjectSizing,
  getShaderColorFromString,
  heatmapFragmentShader,
  toProcessedHeatmap,
} from "@paper-design/shaders";
import { onFrame, onVisible, reducedMotion } from "./frames";
import { tintHex, type Tint } from "./tint";

const COLORS = ["#2757c6", "#4b81e6", "#8bbbf9", "#edf6ff"];
const CIRCLE =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><circle cx="200" cy="200" r="150" fill="#000"/></svg>',
  );
const SPEED = 0.62;
const SMALL = 220;
const MOST = 640;

type Sink = { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D; colors: string[]; key: string; seen: boolean };

async function circle() {
  const { blob } = await toProcessedHeatmap(CIRCLE);
  const image = new Image();
  image.src = URL.createObjectURL(blob);
  await image.decode();
  return image;
}

class Heat {
  private sinks = new Set<Sink>();
  private shader: ShaderMount | null = null;
  private key = "";
  private clock = 0;
  private last = 0;
  private tick = 0;
  private still = reducedMotion();
  private leave: (() => void) | null = null;

  constructor() {
    this.load().catch((error) => console.error("orbling: the glow did not load", error));
  }

  add(sink: Sink) {
    this.sinks.add(sink);
  }

  remove(sink: Sink) {
    this.sinks.delete(sink);
    this.watch();
  }

  watch() {
    if ([...this.sinks].some((sink) => sink.seen)) {
      this.leave ??= onFrame((ms) => this.frame(ms));
    } else {
      this.leave?.();
      this.leave = null;
    }
  }

  private async load() {
    const image = await circle();
    const box = document.createElement("div");
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:fixed;left:0;top:0;width:200px;height:200px;visibility:hidden;pointer-events:none";
    document.body.append(box);
    const { fit, ...sizing } = defaultObjectSizing;
    const uniforms = {
      u_image: image,
      u_contour: 0.46,
      u_angle: 0,
      u_noise: 0.1,
      u_innerGlow: 0.62,
      u_outerGlow: 0.08,
      u_colorBack: getShaderColorFromString("#00000000"),
      u_colors: COLORS.map((color) => getShaderColorFromString(color)),
      u_colorsCount: COLORS.length,
      u_fit: ShaderFitOptions[fit],
      ...Object.fromEntries(Object.entries({ ...sizing, scale: 1.3 }).map(([name, value]) => [`u_${name}`, value])),
    };
    this.shader = new ShaderMount(box, heatmapFragmentShader, uniforms, { preserveDrawingBuffer: true }, 0, 1200, 2, 170000, ["u_image"]);
  }

  private frame(ms: number) {
    if (!this.still) this.clock += Math.min(100, ms - this.last) * SPEED;
    this.last = ms;
    this.tick++;
    if (!this.shader?.canvasElement.width) return;
    const due = [...this.sinks].filter((sink) => sink.seen && (sink.canvas.width >= SMALL || this.tick % 2));
    if (!due.length) return;
    this.shader.setFrame(this.still ? 1200 : this.clock);
    for (const sink of due.sort((a, b) => Number(b.key === this.key) - Number(a.key === this.key))) this.pour(sink);
  }

  private pour({ canvas, context, colors, key }: Sink) {
    if (key !== this.key) {
      this.shader!.setUniforms({ u_colors: colors.map((color) => getShaderColorFromString(color)) });
      this.key = key;
    }
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(this.shader!.canvasElement, 0, 0, canvas.width, canvas.height);
  }
}

let heat: Heat | null = null;

export function pourHeat(canvas: HTMLCanvasElement, size: number) {
  canvas.width = canvas.height = Math.min(MOST, Math.round(size * 0.94 * Math.min(4, Math.max(2, devicePixelRatio))));
  const sink: Sink = { canvas, context: canvas.getContext("2d")!, colors: COLORS, key: "", seen: false };
  const source = (heat ??= new Heat());
  const unwatch = onVisible(canvas, (visible) => {
    sink.seen = visible;
    source.watch();
  });
  source.add(sink);

  return {
    paint(tint: Tint) {
      sink.colors = COLORS.map((color) => tintHex(color, tint));
      sink.key = sink.colors.join();
    },
    stop() {
      source.remove(sink);
      unwatch();
    },
  };
}
