const STEP = 0.80;
const KEEP = 0.12;
const SHADOW = vec4f(0.05, 0.1, 0.3, 1.0);
const MOONLIT = true;

fn grow(b: vec3f) -> f32 {
  return smoothstep(0.0, 1.0, orb.gear.x * 2.1 - (0.55 + 0.5 * b.y));
}

fn shape(q: vec3f, b: vec3f) -> f32 {
  let n = normalize(q);
  return length(q) - 1.0 - 0.014 * sin(n.x * 2.7 + 0.6) * sin(n.y * 3.1 + 2.1) - 0.010 * sin(n.z * 4.3 + n.x * 2.0);
}

fn inside(x: vec3f) -> f32 {
  return form(x, transpose(toHead) * x);
}

fn wall(x: vec3f) -> vec3f {
  let e = vec2f(0.02, -0.02);
  return normalize(e.xyy * inside(x + e.xyy) + e.yyx * inside(x + e.yyx) + e.yxy * inside(x + e.yxy) + e.xxx * inside(x + e.xxx));
}

fn room(v: vec3f) -> vec3f {
  var c = mix(vec3f(0.16, 0.43, 0.84), vec3f(0.80, 0.93, 1.0), smoothstep(-0.55, 0.45, v.y + 0.25 * v.x));
  c = mix(c, vec3f(1.0), smoothstep(0.35, 0.62, dot(v, normalize(vec3f(-0.50, 0.76, 0.10)))));
  c = mix(c, vec3f(0.10, 0.35, 0.78), smoothstep(0.45, 0.80, dot(v, normalize(vec3f(0.85, 0.10, -0.35)))) * 0.55);
  return mix(c, vec3f(0.90, 0.975, 1.0), smoothstep(0.60, 0.95, -v.z) * 0.35);
}

fn seenThrough(q: vec3f, m: vec3f, dir: vec3f, height: f32) -> vec3f {
  let ray = refract(toHead * dir, m, 0.764);
  var t = 0.05;
  for (var i = 0; i < 26 && t <= 3.0; i++) {
    let d = -inside(q + ray * t);
    if (d < 0.004) { break; }
    t += max(d * 0.9, 0.012);
  }
  let back = wall(q + ray * t);
  let out = refract(ray, -back, 1.30);
  let trapped = smoothstep(0.12, 0.0, dot(out, out));
  var col = room(normalize(transpose(toHead) * mix(out + ray * 0.001, reflect(ray, -back), trapped)));
  col *= exp(-t * vec3f(0.24, 0.068, 0.010)) * mix(vec3f(0.72, 0.86, 1.0), vec3f(1.06, 1.03, 1.0), smoothstep(-1.0, 0.40, height));
  let mid = q + ray * max(-dot(q, ray), 0.0);
  let core = mid - vec3f(0.10, -0.12, 0.0);
  let cloudy = fbm(mid * vec3f(2.2, 1.5, 2.2) + orb.seed) * 0.65 + noise(mid * 6.0 + 3.0) * 0.35;
  return mix(col, vec3f(0.93, 0.98, 1.0), saturate(exp(-dot(core, core) * 2.4) * smoothstep(0.22, 0.70, cloudy)) * 0.50);
}

fn shade(h: Hit) -> vec4f {
  let q = h.q / boxy(h.q);
  let e = eyes(normalize(q));
  let fine = smoothstep(0.034, 0.012, pixel);
  let a = abs(h.nq);
  let edge = (1.0 - smoothstep(0.70, 0.97, max(a.x, max(a.y, a.z)))) * cubed();
  let uneven = (noise3(q * 2.3, vec2f(11.0, 23.0)) - 0.5) * 0.62 + (noise3(q * 5.2 + 4.0, vec2f(11.0, 23.0)) - 0.5) * 0.26;
  let m = normalize(h.nq + uneven * mix(0.35, 1.0, smoothstep(0.0, 0.25, e)));
  let n = normalize(transpose(toHead) * m);
  let away = 1.0 - saturate(dot(-h.dir, n));
  let r = reflect(h.dir, n);
  let shine = saturate(dot(r, LIGHT));

  var col = seenThrough(q, m, h.dir, h.b.y);
  col = mix(col, room(r) * vec3f(0.92, 0.97, 1.0), (0.03 + 0.97 * pow(away, 4.0)) * 0.80);

  let patches = fbm(q * 2.6 + 5.0) * 0.34 + noise(q * 9.0 + 2.0) * 0.22 + noise(q * 23.0) * 0.24 + noise(q * 47.0) * 0.20 * fine;
  let cover = patches + 0.20 * smoothstep(0.30, 1.0, h.b.y) + 0.26 * edge + 0.20 * away * away + 0.34 * orb.motion.x;
  let frost = smoothstep(0.60, 0.92, cover) * smoothstep(0.0, 0.18, e);
  let grain = noise3(q * 24.0, vec2f(7.0, 15.0)) - 0.5;
  let rough = normalize(transpose(toHead) * normalize(h.nq + grain * 0.9 * fine));
  col = mix(col, mix(vec3f(0.50, 0.73, 0.98), vec3f(0.98, 0.995, 1.0), saturate(dot(rough, LIGHT) * 0.75 + 0.36)), frost * 0.80);
  col = mix(col, vec3f(0.93, 0.98, 1.0), smoothstep(0.25, 0.95, edge) * (0.10 + 0.42 * saturate(dot(n, LIGHT))));

  let lamp = dot(reflect(h.dir, normalize(mix(h.n, n, 0.55))), LIGHT);
  col += (0.75 * smoothstep(0.925, 0.975, lamp) + 0.16 * pow(shine, 14.0)) * (1.0 - 0.6 * frost);
  let glint = hash(floor(q * 46.0));
  col += frost * fine * smoothstep(0.975, 1.0, glint) * (0.5 + 0.5 * sin(orb.time * 2.0 + glint * 900.0)) * 0.5;
  return vec4f(min(mix(col, NAVY * 1.1 + 0.6 * pow(shine, 180.0), inked(e)), vec3f(1.0)), 1.0);
}
