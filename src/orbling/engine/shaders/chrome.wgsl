const STEP = 0.72;
const KEEP = 0.0;
const SHADOW = vec4f(0.05, 0.1, 0.3, 1.0);
const MOONLIT = true;

fn grow(b: vec3f) -> f32 {
  let gear = orb.gear.x;
  return smoothstep(0.0, 1.0, gear * 2.1 - (0.55 + 0.5 * b.y) + 0.10 * sin(b.x * 4.0 + orb.time * 7.0) * (1.0 - gear));
}

fn shape(q: vec3f, b: vec3f) -> f32 {
  let n = normalize(b);
  let ripple = 0.016 * sin(n.x * 2.4 + orb.time * 1.2) * sin(n.y * 2.6 + orb.time * 0.9) * (1.0 + orb.wob.z * 1.8);
  return length(b) - 1.0 - ripple - 0.020 * orb.motion.x * sin(n.y * 8.0 - orb.time * 8.0 + n.x * 2.0);
}

fn sky(r: vec3f, shift: f32) -> vec3f {
  let y = r.y + 0.10 * sin(r.x * 2.6 + orb.time * 0.35) + 0.16 + shift;
  let low = mix(vec3f(0.76, 0.89, 1.0), vec3f(0.55, 0.76, 1.0), smoothstep(-1.0, -0.20, y));
  let high = mix(vec3f(0.93, 0.975, 1.0), vec3f(0.50, 0.72, 1.0), smoothstep(0.10, 1.35, y));
  let line = (y + 0.12) * 6.5;
  return mix(mix(low, high, smoothstep(-0.10, 0.06, y)), vec3f(0.38, 0.62, 0.97), exp(-line * line) * 0.85);
}

fn shade(h: Hit) -> vec4f {
  let time = orb.time;
  let slow = noise3(h.q * 1.7 + vec3f(0.0, time * 0.16, 0.0) + 3.0, vec2f(14.0, 28.0)) - 0.5;
  let quick = vec3f(noise(h.q * 3.6 + time * 0.2), noise(h.q * 3.6 + 9.0), noise(h.q * 3.6 + 21.0 - time * 0.2)) - 0.5;
  let e = eyes(normalize(h.q));
  let bumps = transpose(toHead) * (slow + 0.35 * quick) * 0.34 * mix(0.3, 1.0, smoothstep(0.0, 0.30, e));
  let n = normalize(h.n + bumps);
  let r = reflect(h.dir, n);
  var col = vec3f(sky(r, -0.012).r, sky(r, 0.0).g, sky(r, 0.016).b);
  col *= mix(vec3f(0.80, 0.88, 1.0), vec3f(1.05), saturate(dot(h.n, LIGHT) * 0.5 + 0.62));
  col = mix(col, vec3f(0.70, 0.85, 1.0), pow(1.0 - saturate(dot(-h.dir, h.n)), 3.0) * 0.55);
  let calm = reflect(h.dir, normalize(mix(h.n, n, 0.18)));
  let lamp = smoothstep(0.52, 0.24, length((calm.xz - vec2f(-0.34, 0.30)) * vec2f(0.85, 1.15))) * step(0.0, calm.y);
  col = mix(col, vec3f(0.975, 0.99, 1.0), lamp * 0.85);
  let ink = NAVY * 1.1 + 0.6 * pow(saturate(dot(reflect(h.dir, h.n), LIGHT)), 180.0);
  return vec4f(min(mix(col, ink, inked(e)), vec3f(1.0)), 1.0);
}
