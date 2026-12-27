import type { Painter } from "../painter";

const openWebgl = async (): Promise<Painter> => new (await import("../webgl/painter")).WebglPainter();

export async function openPainter(): Promise<Painter> {
  if (!navigator.gpu) return openWebgl();
  try {
    const { VgpuPainter } = await import("./painter");
    return await VgpuPainter.open();
  } catch {
    return openWebgl();
  }
}
