const STEP = 0.8;
const KEEP = 0.0;
const SKIN = 0.17;
const STRIDE = 0.036;

struct Lobes { at: array<vec4f, 13> }

@group(0) @binding(1) var<uniform> lobes: Lobes;
@group(0) @binding(2) var puffs: texture_3d<f32>;
@group(0) @binding(3) var wrap: sampler;

struct Face { dir: vec3f, ink: f32 }

fn grow(b: vec3f) -> f32 {
  let gear = orb.gear.x;
  return smoothstep(0.0, 1.0, gear * 2.1 - (0.55 + 0.5 * b.y) + 0.16 * (noise(b * 3.0 + orb.time * 0.5) - 0.5) * (1.0 - gear));
}

fn shape(q: vec3f, b: vec3f) -> f32 {
  var d = length(q - lobes.at[0].xyz) - lobes.at[0].w;
  for (var i = 1; i < 13; i++) {
    d = smin(d, length(q - lobes.at[i].xyz) - lobes.at[i].w, 0.055);
  }
  return smin(d, length(q - vec3f(0.0, 0.02, 0.28)) - 0.66, 0.16);
}

fn soft(q: vec3f, d: f32, calm: f32, fine: bool) -> f32 {
  let time = orb.time;
  var w = mat3x3f(0.80, 0.36, -0.48, -0.48, 0.86, -0.16, 0.36, 0.36, 0.86) * (q + vec3f(time * 0.012, -time * 0.022, time * 0.008));
  w += 0.05 * sin(w.yzx * 3.1 + time * 0.2);
  var v = 0.030 * (textureSampleLevel(puffs, wrap, w * 0.80, 0.0).r - 0.5) * calm;
  if (fine) {
    let z = w + 0.13 * noise3(w * 4.0, vec2f(7.0, 13.0));
    v += 0.056 * (noise(z * 9.0) - 0.5) * mix(0.5, 1.0, calm) + 0.020 * (noise(z * 21.0) - 0.5) * mix(0.6, 1.0, calm) + 0.005 * (noise(z * 46.0) - 0.5);
  }
  return d - v * (1.0 - 0.45 * orb.gear.x);
}

fn formAt(x: vec3f) -> f32 {
  return form(x, transpose(toHead) * x);
}

fn faceOf(ray: Ray) -> Face {
  let near = toHead * toBody(ray.origin + ray.dir * 6.4);
  let dir = normalize(toHead * toBody(ray.origin + ray.dir * 8.4) - near);
  let b = dot(near, dir);
  let h = b * b - dot(near, near) + 0.74;
  let n = normalize(near + dir * (-b - sqrt(max(h, 1e-4))));
  return Face(n, (1.0 - smoothstep(-0.008, 0.014, eyes(n) + (noise(n * 9.0) - 0.5) * 0.004)) * step(0.002, h));
}

fn entry(ray: Ray, end: f32) -> f32 {
  var t = 6.4;
  for (var i = 0; i < 80 && t <= end; i++) {
    let d = map(ray.origin + ray.dir * t) - SKIN * scale;
    if (d < 0.003) { return t; }
    t += max(d, 0.02);
  }
  return -1.0;
}

fn haze(q: vec3f, d: f32) -> f32 {
  let time = orb.time;
  let drift = noise(q * 3.4 + vec3f(time * 0.10, -time * 0.07, time * 0.05)) * 0.65 + noise(q * 8.0 + vec3f(-time * 0.12, time * 0.06, 0.0)) * 0.35;
  return smoothstep(0.15, 0.0, d) * smoothstep(0.42, 0.72, drift) * (1.0 - orb.gear.x) * (1.0 + 2.2 * orb.motion.x);
}

fn lit(q: vec3f, b: vec3f, fine: f32, calm: f32, d: f32, dir: vec3f, seen: f32) -> vec3f {
  let light = toHead * LIGHT;
  let base = soft(q, d, calm, false);
  let near = q + light * 0.13;
  let slope = saturate((soft(near, formAt(near), calm, false) - base) / 0.13 * 0.5 + 0.5);
  var shade = 1.0;
  if (seen < 0.9) {
    shade = exp(-smoothstep(0.10, -0.22, formAt(q + light * 0.34)) - 0.7 * smoothstep(0.08, -0.34, formAt(q + light * 0.62)));
  }
  let glow = slope * 0.62 + shade * 0.30 + saturate(b.y * 0.46 + 0.54) * 0.28 - 0.12 - (fine - base) * 4.6;
  let col = ramp(vec3f(0.47, 0.64, 0.96), vec3f(0.68, 0.82, 1.0), vec3f(0.88, 0.945, 1.0), vec3f(1.0), smoothstep(0.12, 1.02, glow));
  let rim = dot(normalize(b * vec3f(0.85, 1.0, 1.0)), -dir);
  return min(mix(col, vec3f(0.72, 0.85, 1.0), smoothstep(0.55, 0.0, rim) * 0.50), vec3f(1.0));
}

fn vapor(ray: Ray, start: f32, end: f32) -> vec4f {
  var t = start + STRIDE * fract(52.9829189 * fract(dot(coord, vec2f(0.06711056, 0.00583715))));
  var col = vec3f(0.0);
  var a = 0.0;
  for (var i = 0; i < 74 && t <= end && a <= 0.975; i++) {
    let b = toBody(ray.origin + ray.dir * t);
    let q = toHead * b;
    let d = form(q, b);
    if (d > SKIN * 1.05) {
      t += max((d - SKIN) * scale, STRIDE);
      if (t > 10.4) { break; }
      continue;
    }
    let calm = mix(1.0, smoothstep(0.0, 0.20, eyes(normalize(q))), smoothstep(0.10, 0.50, q.z));
    var fine = d;
    var density = 0.0;
    if (d <= 0.107) {
      fine = soft(q, d, calm, true);
      density = smoothstep(0.050, -0.075, fine);
    }
    if (density < 0.02 && a < 0.9) {
      let veil = (1.0 - exp(-haze(q, d) * STRIDE * 4.2)) * (1.0 - a);
      col += vec3f(0.84, 0.92, 1.0) * veil;
      a += veil;
    }
    if (density > 0.003) {
      let puff = (1.0 - exp(-density * STRIDE * 46.0)) * (1.0 - a);
      col += lit(q, b, fine, calm, d, ray.dir, a) * puff;
      a += puff;
    }
    t += STRIDE * mix(1.25, 0.85, density);
  }
  if (a > 0.9) { return vec4f(col / a, 1.0); }
  return vec4f(col, a);
}

fn paint() -> vec4f {
  let ray = camera();
  let end = min(leave(ray), 10.8);
  let start = entry(ray, end);
  var c = vec4f(0.0);
  if (start > 0.0) {
    c = vapor(ray, start, end);
    let face = faceOf(ray);
    let ink = face.ink * smoothstep(0.45, 0.9, c.a);
    c = vec4f(mix(c.rgb, NAVY * 1.1 + 0.05 * saturate(face.dir.y + 0.4), ink), mix(c.a, 1.0, ink));
  }
  let shadow = ground(ray) * 0.8;
  return vec4f(min(c.rgb, vec3f(c.a)), c.a) + vec4f(vec3f(0.05, 0.1, 0.3) * shadow, shadow) * (1.0 - c.a);
}
