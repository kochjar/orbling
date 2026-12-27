const STEP = 0.7;
const KEEP = 0.62;
const SHADOW = vec4f(0.05, 0.1, 0.3, 1.0);
const MOONLIT = true;
const THUMBS = array(
  normalize(vec3f(0.72, 0.60, 0.42)),
  normalize(vec3f(-0.80, -0.38, 0.48)),
  normalize(vec3f(0.40, -0.62, 0.66)),
  normalize(vec3f(-0.42, 0.86, 0.30)),
  normalize(vec3f(0.55, 0.10, -0.83)),
  normalize(vec3f(-0.62, 0.10, -0.78)),
);

fn grow(b: vec3f) -> f32 {
  return smoothstep(0.0, 1.0, orb.gear.x * 1.9 - 0.9 * (0.5 + 0.5 * cos(atan2(b.y, b.x) - 1.2)));
}

fn print(m: vec3f, thumb: i32) -> vec2f {
  let d = THUMBS[thumb];
  if (dot(m, d) < 0.2) { return vec2f(9.0); }
  let r = normalize(cross(vec3f(0.31, 0.92, 0.24), d));
  return vec2f(dot(m, r), dot(m, cross(d, r))) * vec2f(1.18, 0.88);
}

fn pressed(m: vec3f) -> f32 {
  var depth = 0.0;
  for (var i = 0; i < 6; i++) {
    let r = length(print(m, i));
    depth += smoothstep(0.40, 0.04, r) - 0.22 * smoothstep(0.16, 0.0, abs(r - 0.43));
  }
  return depth;
}

fn shape(q: vec3f, b: vec3f) -> f32 {
  let n = normalize(q);
  let e = eyes(n);
  let tick = floor(orb.time * 6.0) * 0.37;
  let lumps = 0.050 * (noise(q * 1.3 + orb.seed + tick * 0.06) - 0.5) + 0.034 * (noise(q * 3.1 + orb.seed + tick * 0.05) - 0.5);
  return length(q) - 1.0 + lumps + 0.046 * pressed(n) + 0.034 * smoothstep(0.05, 0.0, e) - 0.040 * smoothstep(0.004, -0.085, e);
}

fn whorls(q: vec3f) -> f32 {
  let m = normalize(q);
  var h = 0.0;
  for (var i = 0; i < 6; i++) {
    let e = print(m, i);
    let r = length(e);
    if (r > 0.5) { continue; }
    let turn = f32(i);
    let w = length((e + vec2f(0.03, 0.11)) * vec2f(1.0, 0.72)) + 0.022 * (noise(vec3f(e * 7.0, turn * 5.0)) - 0.5);
    h += sin(w * 118.0) * 0.0030 * smoothstep(0.40, 0.20, r) * (0.45 + 0.55 * noise(q * 5.0 + turn));
  }
  return h;
}

fn relief(q: vec3f, fine: f32) -> f32 {
  var h = 0.026 * (noise(q * 5.2 + 3.0) - 0.5) + 0.012 * (noise(q * 11.0) - 0.5);
  if (fine > 0.0) {
    let scratch = noise(vec3f(q.x * 3.0 + q.y * 2.0, q.y * 34.0 - q.x * 11.0, q.z * 3.0));
    h += fine * (whorls(q) + 0.0055 * (noise(q * 27.0) - 0.5) + 0.0026 * (noise(q * 61.0) - 0.5)
      - 0.0045 * smoothstep(0.70, 0.95, scratch) * smoothstep(0.45, 0.7, noise(q * 2.3 + 8.0)));
  }
  let g = q * 8.5;
  let cell = floor(g);
  if (hash(cell + 5.0) > 0.80) {
    let pit = cell + 0.3 + 0.4 * vec3f(hash(cell), hash(cell + 31.7), hash(cell + 77.3));
    h -= 0.011 * smoothstep(0.16 + 0.16 * hash(cell + 2.0), 0.03, length(g - pit));
  }
  return h;
}

fn shade(h: Hit) -> vec4f {
  let fine = smoothstep(0.034, 0.012, pixel);
  let ink = 1.0 - smoothstep(-0.008, 0.010, eyes(normalize(h.q)) + (noise(h.q * 18.0) - 0.5) * 0.012);
  let e = vec2f(0.0045, -0.0045);
  var slope = (e.xyy * relief(h.q + e.xyy, fine) + e.yyx * relief(h.q + e.yyx, fine) + e.yxy * relief(h.q + e.yxy, fine) + e.xxx * relief(h.q + e.xxx, fine)) / (4.0 * e.x * e.x);
  slope -= h.nq * dot(slope, h.nq);
  let n = normalize(transpose(toHead) * normalize(h.nq - slope * mix(1.0, 0.45, ink)));
  var lit = saturate((dot(n, LIGHT) + 0.42) / 1.42);
  lit = mix(lit, lit * lit * (3.0 - 2.0 * lit), 0.35);
  let base = mix(vec3f(0.42, 0.605, 0.915), NAVY * 1.45, ink);
  var col = base * mix(vec3f(0.40, 0.48, 0.76), vec3f(1.24, 1.19, 1.10), lit) * mix(vec3f(0.50, 0.56, 0.80), vec3f(1.0), saturate(h.ao * 1.05));
  col += base * vec3f(0.30, 0.36, 0.42) * pow(1.0 - saturate(dot(-h.dir, n)), 2.5) * (0.35 + 0.65 * lit);
  let shine = saturate(dot(reflect(h.dir, n), LIGHT));
  col += vec3f(0.92, 0.96, 1.0) * (0.10 * pow(shine, 5.0) + 0.035 * pow(shine, 26.0)) * mix(1.0, 0.8, ink);
  return vec4f(col, 1.0);
}
