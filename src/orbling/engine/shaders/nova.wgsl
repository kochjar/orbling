const STEP = 0.82;
const KEEP = 0.0;
const SHADOW = vec4f(0.05, 0.1, 0.3, 1.0);
const MOONLIT = true;

fn grow(b: vec3f) -> f32 {
  return orb.gear.x;
}

fn shape(q: vec3f, b: vec3f) -> f32 {
  let n = normalize(b);
  return length(b) - 1.0 - 0.010 * sin(n.x * 2.6 + orb.time * 1.3) * sin(n.y * 2.3 + orb.time * 1.1) * (1.0 + orb.wob.z * 2.0);
}

fn shade(h: Hit) -> vec4f {
  let facing = saturate(dot(-h.dir, h.n));
  let into = normalize(toHead * refract(h.dir, h.n, 0.80));
  let stride = max(-2.0 * dot(h.q, into), 0.0) / 18.0;
  let jitter = fract(52.98 * fract(dot(coord, vec2f(0.0671, 0.00584))));
  var glow = vec3f(0.0);
  for (var i = 0; i < 18; i++) {
    let x = h.q + into * stride * (f32(i) + jitter);
    let lift = -0.46 + 0.07 * sin(x.x * 1.7 + orb.time * 0.42) + 0.05 * sin(x.z * 2.1 - orb.time * 0.31);
    let rise = (x.y - lift) * mix(2.6, 1.3, step(x.y, lift));
    glow += mix(vec3f(0.12, 0.34, 1.0), vec3f(0.50, 0.80, 1.0), exp(-rise * rise * 3.0)) * exp(-rise * rise)
      * smoothstep(1.02, 0.60, length(x)) * (1.5 + 1.2 * orb.motion.x) * stride;
  }
  let e = eyes(normalize(h.q));
  var col = mix(vec3f(0.022, 0.055, 0.30), vec3f(0.085, 0.22, 0.76), saturate(0.40 - 0.62 * h.n.y));
  col += (1.0 - col) * (1.0 - exp(-glow * 1.15));
  col = mix(col, vec3f(0.50, 0.74, 1.0), pow(1.0 - facing, 2.6) * 0.75);
  let r = reflect(h.dir, h.n);
  col += vec3f(0.75, 0.88, 1.0) * (0.26 * smoothstep(0.35, 0.95, r.y) * smoothstep(0.2, 0.9, facing) * smoothstep(0.75, 0.1, abs(r.x + 0.25))
    + 0.5 * pow(saturate(dot(r, LIGHT)), 70.0));
  let k = inked(e);
  col += vec3f(0.55, 0.78, 1.0) * 0.34 * exp(-max(e, 0.0) * 20.0) * (1.0 - k);
  col = mix(col, vec3f(0.97, 0.99, 1.0), k);
  return vec4f(min(col, vec3f(1.0)), 1.0);
}
