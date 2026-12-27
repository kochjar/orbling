struct Orb {
  head: vec4f,
  body: vec4f,
  fx: vec4f,
  eye: vec4f,
  look: vec4f,
  tint: vec4f,
  wob: vec3f,
  reach: f32,
  motion: vec3f,
  roll: f32,
  gear: vec2f,
  brow: vec2f,
  form: vec2f,
  size: vec2f,
  pupils: vec4f,
  cloth: vec3f,
  time: f32,
  seed: f32,
  slack: f32,
  origin: vec2f,
}

@group(0) @binding(0) var<uniform> orb: Orb;

struct Ray { origin: vec3f, dir: vec3f }
struct Hit { p: vec3f, q: vec3f, b: vec3f, n: vec3f, nq: vec3f, dir: vec3f, ao: f32 }

const LIGHT = normalize(vec3f(-0.5, 0.85, 0.65));
const NAVY = vec3f(0.03, 0.075, 0.25);

var<private> toHead: mat3x3f;
var<private> spinHead: mat3x3f;
var<private> scale: f32;
var<private> pixel: f32;
var<private> sink: f32;
var<private> coord: vec2f;

fn hash(v: vec3f) -> f32 {
  let p = fract(v * 0.3183099 + 0.1) * 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

fn noise(x: vec3f) -> f32 {
  let i = floor(x);
  var f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  let a = fract(i * 0.3183099 + 0.1) * 17.0;
  let b = fract((i + 1.0) * 0.3183099 + 0.1) * 17.0;
  let X = vec4f(a.x, b.x, a.x, b.x);
  let Y = vec4f(a.y, a.y, b.y, b.y);
  let P = X * Y;
  let S = X + Y;
  let g = fract(P * a.z * (S + a.z));
  let h = fract(P * b.z * (S + b.z));
  let m = mix(vec4f(g.xz, h.xz), vec4f(g.yw, h.yw), f.x);
  let k = mix(m.xz, m.yw, f.y);
  return mix(k.x, k.y, f.z);
}

fn noise3(x: vec3f, gap: vec2f) -> vec3f {
  return vec3f(noise(x), noise(x + gap.x), noise(x + gap.y));
}

fn fbm(p: vec3f) -> f32 {
  return noise(p) * 0.55 + noise(p * 2.03 + 7.0) * 0.28 + noise(p * 4.1 + 3.0) * 0.17;
}

fn smin(a: f32, b: f32, k: f32) -> f32 {
  let h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

fn rot(a: f32) -> mat2x2f {
  let c = cos(a);
  let s = sin(a);
  return mat2x2f(c, -s, s, c);
}

fn cogs(b: vec3f) -> f32 {
  let l = length(b.xy);
  var a = atan2(b.y, b.x) + orb.gear.y + 0.5236;
  a = a - 1.0472 * floor(a / 1.0472) - 0.5236;
  let v = l * vec2f(cos(a), abs(sin(a)));
  let k = vec2f(abs(v.x - 0.80) - 0.18, v.y - 0.215 + 0.16 * (v.x - 0.80));
  let t = length(max(k, vec2f(0.0))) + min(max(k.x, k.y), 0.0) - 0.045;
  let d = smin(l - 0.76, t, 0.07);
  let z = length(vec3f(b.xy, abs(b.z) + 0.38)) - 1.24;
  let h = max(0.16 - abs(d - z), 0.0) / 0.16;
  return max(d, z) + h * h * 0.04;
}

fn toBody(at: vec3f) -> vec3f {
  var p = at;
  p.y += 1.0 - orb.body.z;
  let leaned = rot(-orb.body.w) * p.xy;
  p = vec3f(leaned.x - orb.wob.x * leaned.y * leaned.y * 0.16, leaned.y, p.z);
  p = p / orb.body.xyx;
  p.y -= 1.0 - sink;
  return p;
}

fn smax(a: f32, b: f32, k: f32) -> f32 {
  return -smin(-a, -b, k);
}

fn ramp(a: vec3f, b: vec3f, c: vec3f, d: vec3f, at: f32) -> vec3f {
  let t = saturate(at) * 3.0;
  if (t < 1.0) { return mix(a, b, t); }
  if (t < 2.0) { return mix(b, c, t - 1.0); }
  return mix(c, d, t - 2.0);
}

fn window(r: vec3f) -> f32 {
  let pane = smoothstep(0.56, 0.70, r.y) * smoothstep(0.97, 0.88, r.y) * smoothstep(0.52, 0.36, abs(r.x + 0.34));
  let lamp = smoothstep(0.95, 0.98, dot(r, normalize(vec3f(0.75, 0.2, 0.6))));
  return pane * 0.85 + 0.4 * lamp + 0.14 * smoothstep(-0.2, 1.0, r.y);
}

fn eye(n: vec3f, side: f32, look: vec2f, brow: f32) -> f32 {
  let a = side * orb.eye.z;
  let f = normalize(vec3f(sin(a), 0.05, cos(a)));
  if (dot(n, f) < 0.15) { return 9.0; }
  let r = normalize(cross(vec3f(0.0, 1.0, 0.0), f));
  var e = rot(brow) * vec2f(dot(n, r), dot(n, cross(f, r)));
  var w = orb.eye.x * look.x * mix(1.14, 1.0, saturate(orb.fx.x));
  var h = max(orb.eye.y * look.y * orb.fx.x, 0.020);
  if (h < w) {
    e = e.yx;
    let t = w;
    w = h;
    h = t;
  }
  e.y -= clamp(e.y, w - h, h - w);
  return length(e) - w;
}

fn eyes(n: vec3f) -> f32 {
  if (orb.eye.x < 0.004) { return 9.0; }
  return min(eye(n, -1.0, orb.look.xy, orb.brow.x), eye(n, 1.0, orb.look.zw, orb.brow.y));
}

fn inked(e: f32) -> f32 {
  return 1.0 - smoothstep(-0.006, 0.010, e);
}

fn cubed() -> f32 {
  return saturate(orb.form.x) * (1.0 - orb.gear.x);
}

fn peak(q: vec3f) -> f32 {
  var d = max(vec4f(0.80 * abs(q.x) + 0.45 * q.y, 0.80 * abs(q.z) + 0.45 * q.y, -0.80 * q.y, 0.52 * q.y), vec4f(1e-4));
  d *= d;
  d *= d;
  d *= d;
  return pow(d.x + d.y + d.z + d.w, 0.125) / (0.565 * length(q) + 1e-4);
}

fn boxy(q: vec3f) -> f32 {
  let form = orb.form.x;
  if (abs(form) < 0.001) { return 1.0; }
  if (form < 0.0) { return mix(1.0, peak(q), -form * (1.0 - orb.gear.x)); }
  var a = abs(q) + 1e-4;
  let m = max(a.x, max(a.y, a.z));
  a /= m;
  a *= a * a;
  a *= a;
  let l = m * pow(a.x + a.y + a.z, 0.16667);
  return mix(1.0, l / (0.865 * length(q) + 1e-4), form * (1.0 - orb.gear.x));
}

fn setup() {
  let gear = orb.gear.x;
  sink = select(-0.30, 0.135, orb.form.x > 0.0) * orb.form.x * (1.0 - gear);
  let c = cos(orb.head);
  let s = sin(orb.head);
  let yaw = mat3x3f(c.x, 0.0, s.x, 0.0, 1.0, 0.0, -s.x, 0.0, c.x);
  let pitch = mat3x3f(1.0, 0.0, 0.0, 0.0, c.y, -s.y, 0.0, s.y, c.y);
  let roll = mat3x3f(c.z, -s.z, 0.0, s.z, c.z, 0.0, 0.0, 0.0, 1.0);
  toHead = roll * transpose(pitch) * yaw;
  if (orb.head.w != 0.0) {
    let k = vec3f(-0.19081, 0.98163, 0.0);
    let t = 1.0 - c.w;
    toHead *= mat3x3f(
      t * k.x * k.x + c.w, t * k.x * k.y, s.w * k.y,
      t * k.x * k.y, t * k.y * k.y + c.w, -s.w * k.x,
      -s.w * k.y, s.w * k.x, c.w,
    );
  }
  let rc = cos(orb.roll);
  let rs = sin(orb.roll);
  spinHead = mat3x3f(rc, rs, 0.0, -rs, rc, 0.0, 0.0, 0.0, 1.0);
  toHead *= spinHead;
  scale = min(orb.body.x, orb.body.y) * STEP * (1.0 - 0.22 * gear)
    * (1.0 - 0.30 * saturate(orb.form.x) - 0.45 * saturate(-orb.form.x));
}

fn camera() -> Ray {
  let uv = (coord * 2.0 - orb.size) / orb.size.y;
  pixel = 16.83 / (orb.form.y * orb.size.y);
  let origin = vec3f(0.0, 0.5, 8.5);
  let f = normalize(vec3f(0.0, -0.02, 0.0) - origin);
  let r = normalize(cross(f, vec3f(0.0, 1.0, 0.0)));
  return Ray(origin, normalize(f * orb.form.y + uv.x * r + uv.y * cross(r, f)));
}

fn leave(ray: Ray) -> f32 {
  let h = orb.body.y;
  let b = 0.16 * orb.wob.x * h * h;
  let c = rot(orb.body.w) * vec2f(b, h * (1.0 - sink));
  let k = vec3f(c.x, c.y - 1.0 + orb.body.z, 0.0) - ray.origin;
  let r = orb.reach * max(orb.body.x, h) + 4.0 * abs(b) + pixel * 4.0;
  let m = dot(k, ray.dir);
  let d = r * r - dot(k, k) + m * m;
  return select(m + sqrt(max(d, 0.0)), -1.0, d < 0.0);
}

fn ground(ray: Ray) -> f32 {
  let t = (-1.02 - ray.origin.y) / ray.dir.y;
  if (t < 0.0) { return 0.0; }
  let g = ray.origin + ray.dir * t;
  let h = max(orb.body.z, 0.0);
  let e = g.xz / vec2f(orb.body.x * (0.95 + h * 0.3), 0.8 + h * 0.3);
  return exp(-dot(e, e) * 2.4) * 0.30 / (1.0 + h * 2.2);
}
