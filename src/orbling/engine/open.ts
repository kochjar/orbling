import type { Painter } from "./painter";
import { WebglPainter } from "./webgl/painter";

export const openPainter = async (): Promise<Painter> => new WebglPainter();
