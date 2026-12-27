const STEP = 0.82;
const KEEP = 0.0;
const SHADOW = vec4f(0.05, 0.1, 0.3, 1.0);
const MOONLIT = true;

fn grow(b: vec3f) -> f32 {
  return orb.gear.x;
}

fn shape(q: vec3f, b: vec3f) -> f32 {
  let n = normalize(b);
  return length(b) - 1.0 - 0.034 * sin(n.x * 3.0 + orb.time * 1.7) * sin(n.y * 2.7 + orb.time * 1.3) * (1.0 + orb.wob.z * 1.1);
}

fn shade(h: Hit) -> vec4f {
  let time = orb.time;
  let away = 1.0 - saturate(dot(-h.dir, h.n));
  let thick = fbm(h.b * 1.5 + vec3f(time * 0.10, -time * 0.22, 0.0) + fbm(h.b * 2.0 + time * 0.12) * 1.6);
  let phase = thick * 7.5 + away * 5.5 + h.b.y * 1.2 + orb.fx.y * 3.0;
  var film = 0.5 + 0.5 * cos(phase * vec3f(1.0, 1.12, 1.28) + vec3f(3.4, 2.4, 0.6));
  film = mix(vec3f(dot(film, vec3f(0.33))), film, 1.45);
  let back = normalize(vec3f(-h.n.x, -h.n.y, h.n.z));
  let shine = window(reflect(h.dir, h.n));
  let through = smoothstep(0.80, 0.95, dot(back, LIGHT));
  var col = mix(vec3f(0.30, 0.60, 1.0), film * vec3f(1.05, 0.90, 1.25), 0.50);
  col = mix(col, vec3f(0.22, 0.46, 1.0), 0.20);
  col = mix(col, vec3f(0.42, 0.66, 1.0) + film * 0.24, 0.72 * orb.fx.z) + shine * 0.9 + through * 0.35;
  let body = saturate(0.24 + 0.44 * orb.fx.z + pow(away, 2.1) * 0.95 + shine * 0.8 + through * 0.3 + 0.18 * film.b);
  let near = inked(eyes(normalize(h.q)));
  col = mix(col, NAVY, near);
  return vec4f(min(col, vec3f(1.2)), max(body, near));
}
