import type { Kind } from "../../kinds";
import type { Actor } from "../actor";
import { BLADE, hairsAt } from "../meshes";
import { fit, padSize, type Job, type Painter } from "../painter";
import { MIDDLE, emOf, finishOf, hairOf, orbOf, packed } from "../values";
import { SOURCES } from "./generated";
import { pack, type Tile } from "./pack";
import { Program, SLOTS } from "./program";
import { Block, makeCoat, makePad, makePuffs, type Pad } from "./resources";

const NOTHING = [0, 0, 0, 0];
const FARTHEST = [1];

export class WebglPainter implements Painter {
  lost = false;
  private canvas = document.createElement("canvas");
  private gl: WebGL2RenderingContext;
  private programs = new Map<string, Program | null>();
  private pads = new Map<string, Pad>();
  private orb: Block;
  private lobes: Block;
  private hair: Block;
  private finish: Block;
  private coat: WebGLVertexArrayObject | null = null;
  private hasPuffs = false;
  private hasTurn = true;

  constructor() {
    const gl = this.canvas.getContext("webgl2", { antialias: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("orbling needs WebGL 2");
    this.gl = gl;
    this.orb = new Block(gl, SLOTS.OrbBlock);
    this.lobes = new Block(gl, SLOTS.LobesBlock);
    this.hair = new Block(gl, SLOTS.HairBlock);
    this.finish = new Block(gl, SLOTS.FinishBlock);
    this.canvas.addEventListener("webglcontextlost", () => (this.lost = true));
  }

  begin() {
    this.hasTurn = true;
  }

  ready(kind: Kind) {
    const needed = ["finish", kind, ...(kind === "plush" ? ["hair"] : [])];
    return needed.every((name) => this.program(name)?.ready);
  }

  paint(jobs: Job[]) {
    const { gl } = this;
    const { tiles, width, height } = pack(jobs);
    this.grow(width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearBufferfv(gl.COLOR, 0, NOTHING);
    gl.clearBufferfv(gl.DEPTH, 0, FARTHEST);
    for (const tile of tiles) this.draw(tile);
    for (const tile of tiles) this.copy(tile);
  }

  drop() {}

  private program(name: string) {
    if (!this.programs.has(name) && this.hasTurn) {
      this.hasTurn = false;
      this.load(name);
    }
    return this.programs.get(name);
  }

  private async load(name: string) {
    this.programs.set(name, null);
    const { default: source } = await SOURCES[name]();
    this.programs.set(name, new Program(this.gl, source));
  }

  private grow(width: number, height: number) {
    const { canvas } = this;
    if (canvas.width < width) canvas.width = width;
    if (canvas.height < height) canvas.height = height;
  }

  private pad(size: number, fur: boolean) {
    const key = `${size}${fur}`;
    const pad = this.pads.get(key) ?? makePad(this.gl, size, fur);
    this.pads.set(key, pad);
    return pad;
  }

  private draw(tile: Tile) {
    if (tile.isFinished) this.finishTile(tile);
    else this.paintBody(tile.actor, tile.size, tile.x, tile.y);
  }

  private finishTile({ actor, px, x, y }: Tile) {
    const { gl } = this;
    const size = padSize(actor.id, px);
    const pad = this.pad(size, actor.id === "plush");
    gl.bindFramebuffer(gl.FRAMEBUFFER, pad.frame);
    if (actor.id === "plush") gl.clearBufferfv(gl.DEPTH, 0, FARTHEST);
    this.paintBody(actor, size, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(x, y, px, px);
    gl.bindTexture(gl.TEXTURE_2D, pad.picture);
    this.finish.write(packed(finishOf(actor, px, [x, y])));
    this.fill("finish");
  }

  private paintBody(actor: Actor, size: number, x: number, y: number) {
    this.gl.viewport(x, y, size, size);
    this.orb.write(packed(orbOf(actor, size, [x, y])));
    if (actor.lobes) this.cloud(actor);
    if (actor.id === "plush") this.plush(actor, size);
    else this.fill(actor.id);
  }

  private fill(name: string) {
    this.programs.get(name)!.use();
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }

  private cloud({ lobes }: Actor) {
    if (!this.hasPuffs) makePuffs(this.gl);
    this.hasPuffs = true;
    this.lobes.write(new Float32Array(lobes!.out));
  }

  private plush(actor: Actor, size: number) {
    const { gl } = this;
    this.coat ??= makeCoat(gl);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    this.fill("plush");
    this.hair.write(packed(hairOf(actor, size)));
    this.programs.get("hair")!.use();
    gl.bindVertexArray(this.coat);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, BLADE, hairsAt(size));
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
  }

  private copy({ canvas, actor, px, x, y, size, isFinished }: Tile) {
    fit(canvas, px);
    const context = canvas.getContext("2d")!;
    const { dough, x: shift } = actor.shown;
    const middle = px * MIDDLE;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, px, px);
    if (isFinished) context.setTransform(1, 0, 0, -1, px / 2, middle);
    else context.setTransform(dough.sx, 0, 0, -dough.sy, px / 2 + shift * emOf(actor, px), middle);
    context.drawImage(this.canvas, x, this.canvas.height - y - size, size, size, -px / 2, middle - px, px, px);
  }
}
