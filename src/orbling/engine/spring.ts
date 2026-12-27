export class Spring {
  v = 0;
  to: number;

  constructor(
    public x: number,
    private stiffness: number,
    private damping: number,
  ) {
    this.to = x;
  }

  step(dt: number) {
    this.v += ((this.to - this.x) * this.stiffness - this.v * this.damping) * dt;
    this.x += this.v * dt;
  }
}

export const follow = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);

export function inSteps(dt: number, longest: number, tick: (dt: number) => void) {
  for (let left = Math.min(dt, 0.05); left > 1e-6; left -= longest) tick(Math.min(left, longest));
}
