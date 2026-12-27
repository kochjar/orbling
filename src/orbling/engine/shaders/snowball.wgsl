const STEP = 0.62;
const KEEP = 0.0;
const SHADOW = vec4f(0.05, 0.1, 0.3, 1.0);
const MOONLIT = true;

struct Parts { snow: f32, red: f32, trim: f32 }

fn grow(b: vec3f) -> f32 {
  return orb.gear.x;
}

fn cone(p: vec3f, a: vec3f, b: vec3f, r1: f32, r2: f32) -> f32 {
  let ba = b - a;
  let l2 = dot(ba, ba);
  let rr = r1 - r2;
  let a2 = l2 - rr * rr;
  let il = 1.0 / l2;
  let pa = p - a;
  let y = dot(pa, ba);
  let z = y - l2;
  let t = pa * l2 - ba * y;
  let x2 = dot(t, t);
  let y2 = y * y * l2;
  let z2 = z * z * l2;
  let k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) { return sqrt(x2 + z2) * il - r2; }
  if (sign(y) * a2 * y2 < k) { return sqrt(x2 + y2) * il - r1; }
  return (sqrt(x2 * a2 * il) + y * rr) * il - r1;
}

fn centered(q: vec3f) -> vec3f {
  return q + toHead * vec3f(0.0, 0.12, 0.0) * (1.0 - orb.gear.x);
}

fn parts(c: vec3f, low: f32) -> Parts {
  let snow = length(c) - 0.88 - 0.045 * (noise(c * 2.6 + orb.seed) - 0.5) - 0.016 * (noise(c * 8.0) - 0.5);
  let raised = vec2f(c.x, c.y - 0.26 * orb.motion.x);
  let h = vec3f(rot(0.15) * raised, c.z);
  let knee = vec3f(0.17, 1.02, -0.02);
  let tip = vec3f(0.76 - orb.wob.x * 0.5, 0.86 + 0.05 * sin(orb.time * 1.6) + orb.wob.y * 0.4, 0.20);
  let folds = 0.012 * sin(h.y * 15.0 + h.x * 6.0) * smoothstep(0.62, 0.8, h.y);
  let red = smin(cone(h, vec3f(0.0, 0.52, 0.0), knee, 0.60, 0.25), cone(h, knee, tip, 0.24, 0.10), 0.10) + folds;
  let fluff = 0.050 * (noise(h * 9.0) - 0.5) + 0.030 * (noise(h * 21.0) - 0.5);
  let brim = length(vec2f(length(h.xz) - 0.665, h.y - 0.52)) - 0.140;
  let bobble = length(h - tip - vec3f(0.07, -0.07, 0.02)) - 0.185;
  return Parts(snow, smax(red, low, 0.04), smax(min(brim, bobble) - fluff, low, 0.04));
}

fn shape(q: vec3f, b: vec3f) -> f32 {
  let p = parts(centered(q), -(b.y + 0.985));
  return min(p.snow, min(p.red, p.trim));
}

fn crumb(c: vec3f, fine: f32) -> f32 {
  let coarse = 0.030 * noise(c * 6.0) + 0.016 * noise(c * 13.0 + 4.0);
  return coarse + (0.0075 * noise(c * 31.0) + 0.0038 * noise(c * 66.0)) * fine;
}

fn crumbled(h: Hit, c: vec3f, fine: f32) -> vec3f {
  let e = vec2f(0.006, -0.006);
  var slope = (e.xyy * crumb(c + e.xyy, fine) + e.yyx * crumb(c + e.yyx, fine) + e.yxy * crumb(c + e.yxy, fine) + e.xxx * crumb(c + e.xxx, fine)) / (4.0 * e.x * e.x);
  slope -= h.nq * dot(slope, h.nq);
  return normalize(transpose(toHead) * normalize(h.nq - slope * 0.85 * smoothstep(0.0, 0.05, eyes(normalize(c)))));
}

fn shade(h: Hit) -> vec4f {
  let c = centered(h.q);
  let p = parts(c, -9.0);
  let fine = smoothstep(0.034, 0.012, pixel);
  let bare = p.snow < min(p.red, p.trim);
  let n = select(h.n, crumbled(h, c, fine), bare);
  let lit = saturate((dot(n, LIGHT) + 0.70) / 1.70);
  let away = 1.0 - saturate(dot(-h.dir, n));
  let g = noise(c * 24.0) - 0.5;

  var snow = ramp(vec3f(0.50, 0.66, 0.96), vec3f(0.72, 0.85, 1.0), vec3f(0.92, 0.965, 1.0), vec3f(1.0), lit * 1.06 + g * 0.10 * fine - 0.02);
  snow = mix(snow * mix(vec3f(0.66, 0.78, 1.0), vec3f(1.0), h.ao), vec3f(0.70, 0.84, 1.0), pow(away, 2.4) * 0.6);
  let glint = hash(floor(c * 30.0) + 3.0);
  snow += step(0.972, glint) * pow(saturate(sin(orb.time * 2.2 + glint * 900.0)), 6.0) * smoothstep(0.45, 0.1, length(fract(c * 30.0) - 0.5)) * fine * 0.6;

  let red = mix(vec3f(0.50, 0.015, 0.06), vec3f(0.93, 0.10, 0.14), lit) * mix(0.62, 1.0, h.ao) * (1.0 + 0.14 * g * fine) + vec3f(1.0, 0.36, 0.34) * pow(away, 2.6) * 0.42;
  let fluff = ramp(vec3f(0.60, 0.70, 0.93), vec3f(0.80, 0.88, 1.0), vec3f(0.96, 0.98, 1.0), vec3f(1.0), lit + 0.2 * g) * mix(vec3f(0.70, 0.76, 0.94), vec3f(1.0), h.ao);
  let hat = select(1.0 - smoothstep(0.25, 0.75, orb.gear.x), 0.0, bare);
  let col = mix(snow, select(red, fluff, p.trim < p.red), hat);
  let ink = NAVY * 1.1 + 0.5 * pow(saturate(dot(reflect(h.dir, h.n), LIGHT)), 160.0);
  return vec4f(min(mix(col, ink, inked(eyes(normalize(c))) * (1.0 - hat)), vec3f(1.0)), 1.0);
}
