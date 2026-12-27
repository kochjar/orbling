const STEP = 0.82;
const KEEP = 0.0;
const SHADOW = vec4f(0.0);
const MOONLIT = false;

fn grow(b: vec3f) -> f32 {
  return orb.gear.x;
}

fn shape(q: vec3f, b: vec3f) -> f32 {
  return length(b) - 1.0;
}

fn shade(h: Hit) -> vec4f {
  let gear = orb.gear.x;
  let cube = cubed();
  let m = normalize(mix(h.nq, h.n, gear));
  let w = pixel * mix(0.8, 5.0, max(cube, gear)) / max(dot(-h.dir, h.n), 0.12);
  let face = smoothstep(-w, w, m.z - mix(0.16, 0.62, max(cube, gear)));
  let top = smoothstep(-w, w, m.y - max(abs(m.x), abs(m.z))) * cube;
  let side = mix(vec3f(0.315, 0.505, 0.905), vec3f(0.60, 0.76, 0.99), top);
  let col = mix(side, vec3f(0.435, 0.625, 0.965), face);
  let e = eyes(normalize(h.q));
  return vec4f(mix(col, NAVY, 1.0 - smoothstep(-pixel * 0.7, pixel * 0.7, e)), 1.0);
}
