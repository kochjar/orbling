const STEP = 0.82;
const KEEP = 0.0;
const SHADOW = vec4f(0.22, 0.34, 0.72, 0.42);
const MOONLIT = true;
const PANE = normalize(vec3f(-0.70, 0.72, -0.08));

fn grow(b: vec3f) -> f32 {
  return orb.gear.x;
}

fn shape(q: vec3f, b: vec3f) -> f32 {
  let n = normalize(b);
  let wobble = 1.0 + orb.wob.z * 1.8;
  return length(b) - 1.0 - 0.022 * sin(n.x * 2.6 + orb.time * 1.5) * sin(n.y * 2.3 + orb.time * 1.1) * wobble - 0.012 * sin(n.y * 5.0 - orb.time * 2.1) * wobble;
}

fn film(depth: f32, facing: f32) -> vec3f {
  let p = fract(depth * 1.05 + (1.0 - facing) * 0.55) * 4.0;
  let colors = array(vec3f(0.44, 0.68, 1.0), vec3f(0.66, 0.63, 1.0), vec3f(0.95, 0.70, 0.88), vec3f(0.52, 0.87, 0.95));
  let i = u32(p) % 4u;
  return mix(colors[i], colors[(i + 1u) % 4u], smoothstep(0.0, 1.0, fract(p)));
}

fn swirl(b: vec3f, facing: f32, side: f32) -> vec3f {
  let time = orb.time;
  var w = vec3f(b.x * 1.1, b.y * 1.9 - time * 0.10, b.z * 1.1 + side);
  w += 0.75 * vec3f(noise(w * 1.3 + time * 0.09), noise(w * 1.3 + 5.0 - time * 0.07), noise(w * 1.3 + 9.0));
  return film(max(0.95 + 0.42 * (0.5 - 0.5 * b.y) + 1.05 * (fbm(w) - 0.5), 0.12), facing);
}

fn pane(r: vec3f, size: vec2f, soft: f32) -> f32 {
  if (dot(r, PANE) < 0.1) { return 0.0; }
  let u = normalize(cross(vec3f(0.0, 1.0, 0.0), PANE));
  var e = vec2f(dot(r, u), dot(r, cross(PANE, u)));
  e.x += e.y * e.y * 0.35;
  let k = abs(e) - size;
  return smoothstep(soft, -soft, length(max(k, vec2f(0.0))) + min(max(k.x, k.y), 0.0) - 0.05);
}

fn shade(h: Hit) -> vec4f {
  let dark = orb.fx.z;
  let facing = saturate(dot(-h.dir, h.n));
  let hue = mix(swirl(h.b, facing, 0.0), swirl(h.b + h.dir * 2.0 * facing, facing, 4.0), 0.25);
  let ink = hue * hue * mix(vec3f(0.74, 0.80, 0.98), vec3f(1.0), dark);
  let band = smoothstep(0.30, 0.75, fbm(h.b * 1.4 + vec3f(orb.time * 0.07, -orb.time * 0.10, 0.0)));
  let rim = smoothstep(0.50, 0.06, facing);
  let line = smoothstep(0.26, 0.0, facing);
  var a = 0.09 + 0.27 * band + 0.14 * (1.0 - facing) + 0.42 * rim * rim + 0.34 * line + 0.10 * dark;
  var col = mix(hue, mix(vec3f(0.42, 0.60, 0.97), ink, 0.45), max(rim * 0.75, line) * (1.0 - dark * 0.6));
  col = mix(col, vec3f(0.46, 0.68, 1.0), dark * 0.62);

  let r = reflect(h.dir, h.n);
  let bar = smoothstep(0.018, 0.008, abs(dot(r, normalize(cross(vec3f(0.0, 1.0, 0.0), PANE)))));
  let front = pane(r, vec2f(0.21, 0.24), 0.05) * (1.0 - 0.65 * bar);
  let back = pane(reflect(h.dir, normalize(vec3f(-h.n.x, -h.n.y, h.n.z))), vec2f(0.15, 0.18), 0.07) * 0.55;
  let dot1 = smoothstep(0.988, 0.996, dot(r, normalize(vec3f(0.86, 0.52, -0.02))));
  let shine = saturate(front * 0.95 + back + dot1 * 0.8);
  col = mix(col, vec3f(1.0), shine);
  a = max(saturate(a), shine * 0.92);

  let near = inked(eyes(normalize(h.q)));
  let eyeColor = mix(NAVY * 1.1 + 0.6 * pow(saturate(dot(r, LIGHT)), 160.0), vec3f(0.93, 0.97, 1.0), dark);
  return vec4f(mix(col, eyeColor, near), max(a, near));
}
