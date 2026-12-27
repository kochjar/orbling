const STEP = 0.82;
const KEEP = 0.0;
const SHADOW = vec4f(0.05, 0.1, 0.3, 1.0);
const MOONLIT = true;

fn grow(b: vec3f) -> f32 {
  return orb.gear.x;
}

fn shape(q: vec3f, b: vec3f) -> f32 {
  let n = normalize(b);
  return length(b) - 1.0 - 0.008 * sin(n.x * 2.4 + orb.time * 1.2) * sin(n.y * 2.2 + orb.time) * (1.0 + orb.wob.z * 2.0);
}

fn shade(h: Hit) -> vec4f {
  let a = abs(h.nq);
  let edge = (1.0 - smoothstep(0.72, 0.995, max(a.x, max(a.y, a.z)))) * cubed();
  let rim = pow(1.0 - saturate(dot(-h.dir, h.n)), 2.2);
  let flow = h.b.y * 0.9 + 0.34 * sin(h.b.x * 1.5 + orb.time * 0.55) + 0.30 * sin(h.b.z * 1.7 - orb.time * 0.42)
    + 0.30 * (noise(h.q * 1.5 + vec3f(0.0, orb.time * 0.22, orb.seed)) - 0.5);
  let wave = fract(flow * 0.42 - orb.time * 0.10) * 2.0 - 1.0;
  let band = exp(-wave * wave * 9.0);
  let spot = h.b.xy - vec2f(-0.35, 0.35);
  var t = 0.50 + 0.30 * dot(h.n, LIGHT) + 0.136 * flow - 0.30 * band * (1.0 - 0.4 * orb.motion.x) + 0.10 * orb.fx.y;
  t += 0.16 * exp(-dot(spot, spot) * 1.6);
  t = mix(t, 0.80 + 0.18 * h.n.y, 0.55 * smoothstep(0.15, 0.75, edge)) - 0.42 * rim - 0.10 * (1.0 - h.ao);
  t += (hash(vec3f(coord, floor(orb.time * 12.0))) - 0.5) * 0.035;
  var col = ramp(vec3f(0.153, 0.341, 0.776), vec3f(0.294, 0.506, 0.902), vec3f(0.545, 0.733, 0.976), vec3f(0.929, 0.965, 1.0), t);
  let r = reflect(h.dir, h.n);
  col += vec3f(0.9, 0.96, 1.0) * (0.12 * smoothstep(0.45, 0.95, r.y) * smoothstep(0.75, 0.1, abs(r.x + 0.25)) + 0.22 * pow(saturate(dot(r, LIGHT)), 40.0));
  col = mix(col, NAVY, inked(eyes(normalize(h.q))));
  return vec4f(min(col, vec3f(1.0)), 1.0);
}
