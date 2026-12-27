import { padSize, type Job } from "../painter";
import { needsFinish } from "../values";

export type Tile = Job & { x: number; y: number; size: number; isFinished: boolean };

const GAP = 8;
const WIDEST = 2048;

export function pack(jobs: Job[]) {
  const sized = jobs.map((job) => {
    const isFinished = needsFinish(job.actor);
    return { ...job, isFinished, size: isFinished ? job.px : padSize(job.actor.id, job.px) };
  });
  const limit = Math.max(WIDEST, ...sized.map(({ size }) => size));
  let x = 0;
  let y = 0;
  let row = 0;
  let width = 0;
  const tiles = sized
    .sort((a, b) => b.size - a.size)
    .map((job): Tile => {
      if (x + job.size > limit) {
        x = 0;
        y += row + GAP;
        row = 0;
      }
      const tile = { ...job, x, y };
      x += job.size + GAP;
      row = Math.max(row, job.size);
      width = Math.max(width, x);
      return tile;
    });
  return { tiles, width, height: y + row + GAP };
}
