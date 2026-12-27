import type { Rgb } from "./tint";

type Paint = CanvasRenderingContext2D;

export class Board {
  readonly canvas = document.createElement("canvas");
  readonly context: Paint;

  constructor(size: number, options?: CanvasRenderingContext2DSettings) {
    this.canvas.width = this.canvas.height = size;
    this.context = this.canvas.getContext("2d", options)!;
  }
}

export class Grid {
  private image: ImageData;

  constructor(
    readonly size: number,
    private colorOf: (rgb: Rgb) => Rgb = (rgb) => rgb,
  ) {
    this.image = new ImageData(size, size);
  }

  put(x: number, y: number, rgb: Rgb, alpha = 255) {
    if (x < 0 || y < 0 || x >= this.size || y >= this.size) return;
    this.image.data.set([...this.colorOf(rgb), alpha], (y * this.size + x) * 4);
  }

  each(visit: (x: number, y: number) => void) {
    for (let y = 0; y < this.size; y++) for (let x = 0; x < this.size; x++) visit(x, y);
  }

  drawOn({ canvas, context }: Board) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.putImageData(this.image, 0, 0);
  }
}
