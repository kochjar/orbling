export type Rgb = number[];
export type Tint = [number, number, number, number];
const vivid = (deg: number) => {
  const h = (219 + deg) % 360,
    sat = 0.756 + 0.18 * Math.min(1, Math.min(deg, 360 - deg) / 40),
    a = sat * 0.402;
  return [0, 8, 4].map((n) => {
    const k = (n + h / 30) % 12;
    return 255 * (0.598 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  });
};
function lab(rgb: number[]) {
  const [r, g, b] = rgb.map((v) => Math.pow(v / 255, 2.2));
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b),
    m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b),
    s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
}
export function tintAt(deg: number, sat: number): Tint {
  if (deg <= 0 || deg >= 360) return [0, sat, 1, 0];
  const [L0, a0, b0] = lab(vivid(0)),
    [L, a, b] = lab(vivid(deg)),
    angle = (Math.atan2(b, a) * 180) / Math.PI;
  const turn = (angle - (Math.atan2(b0, a0) * 180) / Math.PI + 720) % 360,
    near = Math.min(1, Math.min(deg, 360 - deg) / 20);
  return [
    turn,
    sat * (1 + (Math.max(0.8, Math.min(1.35, Math.hypot(a, b) / Math.hypot(a0, b0))) - 1) * near),
    1 + (Math.min(1.12, Math.log(L0 + (L - L0) * 0.7) / Math.log(L0)) - 1) * near,
    1.6 * Math.max(0, 1 - Math.abs(angle - 98) / 42),
  ];
}
export const swatch = (deg: number) => `rgb(${vivid(deg).map(Math.round).join()})`;

const step = (a: number, b: number, x: number) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export function tintRgb(rgb: Rgb, [deg, chroma, power, shade]: Tint): Rgb {
  if (!deg && chroma === 1) return rgb;
  let [L, A, B] = lab(rgb);
  const w = step(0.015, -0.03, B),
    t = (deg * Math.PI) / 180 - shade * Math.max(0, 0.62 - L);
  const x = (A * Math.cos(t) - B * Math.sin(t)) * chroma,
    y = (A * Math.sin(t) + B * Math.cos(t)) * chroma;
  L += (Math.pow(Math.max(L, 0.001), power) - L) * step(0.15, 0.5, L);
  const at = (k: number) => {
    const p = (L + (0.3963 * x + 0.2158 * y) * k) ** 3,
      q = (L - (0.1056 * x + 0.0639 * y) * k) ** 3,
      z = (L - (0.0895 * x + 1.2915 * y) * k) ** 3;
    return [4.0767 * p - 3.3077 * q + 0.231 * z, -1.2684 * p + 2.6098 * q - 0.3413 * z, -0.0042 * p - 0.7034 * q + 1.7076 * z];
  };
  const fits = (c: number[]) => Math.min(...c) > -0.004 && Math.max(...c) < 1.004;
  let out = at(1);
  if (!fits(out)) {
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      if (fits(at(mid))) lo = mid;
      else hi = mid;
    }
    out = at(lo);
  }
  return out.map((v, i) => rgb[i] + (255 * Math.pow(Math.max(0, Math.min(1, v)), 1 / 2.2) - rgb[i]) * w);
}
const hex = (v: string) => [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
export const tintHex = (v: string, by: Tint) =>
  "#" +
  tintRgb(hex(v), by)
    .map((n) => Math.round(n).toString(16).padStart(2, "0"))
    .join("") +
  v.slice(7);
