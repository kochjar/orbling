const STEP = 0.55;
const KEEP = 0.75;
const SHADOW = vec4f(0.05, 0.1, 0.3, 1.0);
const MOONLIT = true;
const WINDS = array(normalize(vec3f(0.25, 1.0, 0.2)), normalize(vec3f(1.0, 0.35, -0.3)), normalize(vec3f(-0.5, 0.4, 1.0)));

struct Strand { height: f32, twist: f32, id: f32 }

fn grow(b: vec3f) -> f32 {
  return smoothstep(0.0, 1.0, orb.gear.x * 2.3 - 0.15 - (0.5 - 0.5 * b.y + 0.12 * sin(atan2(b.y, b.x) + b.z * 3.0)));
}

fn strand(n: vec3f) -> Strand {
  var top = Strand(-1.0, 0.0, 0.0);
  for (var i = 0; i < 3; i++) {
    let axis = WINDS[i];
    let turn = f32(i);
    let lat = asin(clamp(dot(n, axis), -1.0, 1.0));
    let row = lat * 7.0 + noise(n * 1.5 + turn * 9.0) * 0.6;
    let across = fract(row) - 0.5;
    let height = sqrt(max(0.0, 1.0 - across * across * 4.4)) * 0.5 + noise(n * 1.45 + turn * 17.0 + floor(row) * 0.21);
    if (height > top.height) {
      let u = normalize(cross(axis, vec3f(0.3, 0.2, 0.9)));
      let angle = atan2(dot(n, cross(axis, u)), dot(n, u));
      top = Strand(height, sin(angle * 34.0 * cos(lat) + across * 9.0 - orb.motion.y), turn + floor(row) * 0.37);
    }
  }
  return top;
}

fn shape(q: vec3f, b: vec3f) -> f32 {
  let n = normalize(q);
  let s = strand(n);
  let calm = smoothstep(0.01, 0.10, eyes(n));
  return length(q) - (0.86 + mix(0.11, (0.13 + 0.05 * orb.motion.x) * s.height + 0.012 * s.twist, calm));
}

fn shade(h: Hit) -> vec4f {
  let m = normalize(h.q);
  let s = strand(m);
  let dye = hash(vec3f(floor(s.id * 10.0), 2.0, 3.0));
  let lit = saturate((dot(h.n, LIGHT) + 0.45) / 1.45);
  var col = ramp(vec3f(0.42, 0.64, 0.98), vec3f(0.55, 0.75, 1.0), vec3f(0.72, 0.86, 1.0), vec3f(0.90, 0.95, 1.0), dye * 0.85 + 0.12 * sin(orb.time * 0.8 + m.y * 3.0));
  col = mix(col, vec3f(1.0, 0.68, 0.55), step(0.90, dye) * (0.65 + 0.35 * orb.fx.y));
  col *= mix(vec3f(0.56, 0.63, 0.90), vec3f(1.10, 1.08, 1.05), lit) * (0.90 + 0.12 * s.twist);
  col *= mix(0.68, 1.04, saturate((s.height - 0.45) * 1.6)) * mix(0.72, 1.0, h.ao);
  let e = eyes(m);
  col = mix(col, vec3f(0.80, 0.90, 1.0), 0.35 * smoothstep(0.15, 0.01, e));
  col += pow(1.0 - saturate(dot(-h.dir, h.n)), 3.0) * 0.16;
  return vec4f(mix(col, NAVY + 0.04 * lit, 1.0 - smoothstep(-0.004, 0.014, e)), 1.0);
}
