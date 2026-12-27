import type { Kind } from "../kinds";
import { Actor } from "./actor";
import { onFrame, onVisible, reducedMotion } from "./frames";
import { clamp } from "./math";
import { openPainter } from "./open";
import { fit, type Job, type Painter } from "./painter";
import { pixelFlat } from "./pixel-flat";
import { pixel } from "./pixel";
import type { Puppet } from "./puppet";

type Tile = {
  canvas: HTMLCanvasElement;
  actor: Actor;
  css: number;
  still: boolean;
  seen: boolean;
  drawn: boolean;
};

const FLAT_PAINTERS: Partial<Record<Kind, typeof pixel>> = { pixel, "pixel-flat": pixelFlat };

const isTouch = () => matchMedia("(pointer: coarse)").matches;
const sharpest = () => (isTouch() ? 1.25 : clamp(devicePixelRatio, 1.6, 2));

const SMOOTH = 1 / 60;
const SLOWEST = 0.036;
const CHECK = 60;
const SOFTEST = 0.8;

class Pace {
  half = false;
  tick = 0;
  private quality = sharpest();
  private last = 0;
  private late = 0;
  private usual = SMOOTH;
  private fastest = 1;
  private calm = 0;
  private patience = 5;

  next(ms: number) {
    const gap = (ms - this.last) / 1000;
    this.last = ms;
    this.tick++;
    if (gap > 0.004) this.fastest = Math.min(this.fastest, gap);
    this.late += ((gap > this.usual * 1.45 ? 1 : 0) - this.late) * 0.05;
    if (this.tick % CHECK === 0) this.review();
    return clamp(gap, 0, 0.05);
  }

  private review() {
    this.usual = clamp(this.fastest, SMOOTH, SLOWEST);
    this.fastest = 1;
    if (this.tick <= CHECK * 2) return;
    this.calm = this.late < 0.05 ? this.calm + 1 : 0;
    if (this.late > 0.4) this.ease();
    else if (this.calm >= this.patience) this.restore();
  }

  private ease() {
    if (this.half) this.quality = Math.max(SOFTEST, this.quality * 0.86);
    this.half = true;
    this.patience = Math.min(60, this.patience * 2);
  }

  private restore() {
    this.calm = 0;
    if (this.quality < sharpest()) this.quality = Math.min(sharpest(), this.quality / 0.86);
    else this.half = false;
  }

  pixels({ css, actor }: Tile) {
    const small = css < 120;
    const light = actor.id === "cloud" && !small ? (css < 300 ? 0.72 : 0.64) : 1;
    return Math.round(css * (small ? devicePixelRatio * 1.5 : this.quality) * light);
  }
}

class Stage {
  private tiles = new Set<Tile>();
  private pace = new Pace();
  private painter: Painter | null = null;
  private opening = false;
  private leave: (() => void) | null = null;

  add(tile: Tile) {
    this.tiles.add(tile);
  }

  remove(tile: Tile) {
    this.tiles.delete(tile);
    this.painter?.drop(tile.canvas);
    this.watch();
  }

  watch() {
    if ([...this.tiles].some((tile) => tile.seen)) {
      this.leave ??= onFrame((ms) => this.frame(ms));
    } else {
      this.leave?.();
      this.leave = null;
    }
  }

  private frame(ms: number) {
    const dt = this.pace.next(ms);
    const jobs: Job[] = [];
    let turn = 0;
    const painter = this.ready();
    painter?.begin();
    for (const tile of this.tiles) {
      if (!tile.seen || (tile.still && tile.drawn)) continue;
      turn++;
      const moved = tile.actor.step(tile.still ? 0.001 : dt, tile.still ? null : () => tile.canvas.getBoundingClientRect());
      if (tile.drawn && (!moved || this.skips(tile, turn))) continue;
      const paint = FLAT_PAINTERS[tile.actor.id];
      if (paint) this.paintFlat(tile, paint);
      else if (painter?.ready(tile.actor.id)) {
        jobs.push({ canvas: tile.canvas, actor: tile.actor, px: this.pace.pixels(tile) });
        tile.drawn = true;
      }
    }
    if (jobs.length) painter!.paint(jobs);
  }

  private skips(tile: Tile, turn: number) {
    return this.pace.half && tile.css < 300 && !tile.actor.kind.fps && (this.pace.tick + turn) % 2 === 1;
  }

  private ready() {
    if (this.painter && !this.painter.lost) return this.painter;
    if (!this.opening) this.open();
    return null;
  }

  private async open() {
    this.opening = true;
    try {
      this.painter = await openPainter();
      this.opening = false;
    } catch (error) {
      console.error(error);
    }
  }

  private paintFlat(tile: Tile, paint: typeof pixel) {
    const px = Math.round(tile.css * Math.min(3, devicePixelRatio));
    fit(tile.canvas, px);
    paint(tile.canvas.getContext("2d")!, tile.actor, px);
    tile.drawn = true;
  }
}

let stage: Stage | null = null;

export function mountCanvas(canvas: HTMLCanvasElement, kind: Kind, css: number, form: number): Puppet {
  const actor = new Actor(kind, css < 50, form);
  const tile: Tile = { canvas, actor, css, still: reducedMotion(), seen: false, drawn: false };
  const home = (stage ??= new Stage());
  const unwatch = onVisible(canvas, (visible) => {
    tile.seen = visible;
    home.watch();
  });
  actor.soften = clamp((200 - css) / 110);
  home.add(tile);

  return {
    play(act) {
      actor.act = act;
      tile.drawn = false;
      if (tile.still) for (let i = 0; i < 50; i++) actor.step(0.03, null);
    },
    paint(tint, dark) {
      actor.tint = tint;
      actor.dark = dark;
      tile.drawn = false;
    },
    poke(side) {
      actor.poke(side);
    },
    stop() {
      home.remove(tile);
      unwatch();
    },
  };
}
