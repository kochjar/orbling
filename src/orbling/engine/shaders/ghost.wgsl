const STEP = 0.50;
const KEEP = 0.0;
const SHADOW = vec4f(0.05, 0.1, 0.3, 1.0);
const MOONLIT = true;

fn grow(b: vec3f) -> f32 {
  return orb.gear.x;
}

fn front() -> f32 {
  let f = spinHead * (transpose(toHead) * vec3f(0.0, 0.0, 1.0));
  return atan2(f.x, f.z);
}

fn drape(turn: f32, y: f32, low: f32) -> f32 {
  let w = turn - orb.cloth.x * low + 0.30 * sin(orb.time * 0.9 + y * 2.6 + turn) * low;
  let a = sin(w * 3.0 + 0.4);
  let c = sin(w * 5.0 + 0.9) * 0.6 + 0.4 * sin(w * 2.0 + orb.time * 0.7);
  return 0.62 * (1.0 - 2.0 * sqrt(a * a + 0.03)) + 0.38 * (1.0 - 2.0 * sqrt(c * c + 0.05));
}

fn shape(q: vec3f, body: vec3f) -> f32 {
  let time = orb.time;
  let b = spinHead * body;
  let low = smoothstep(0.22, -0.85, b.y);
  let hang = low * low;
  let c = b - vec3f(orb.cloth.z * hang + 0.045 * sin(time * 1.4 + b.y * 3.0) * low, 0.0, 0.035 * sin(time * 1.1 + b.y * 2.4 + 1.0) * low);
  let turn = atan2(c.x, c.z) - front();
  let rim = smoothstep(0.10, 0.60, length(c.xz));
  let fold = drape(turn, b.y, low) * rim;
  let wide = 0.80 + (0.10 + orb.cloth.y) * hang + 0.085 * low * fold + 0.012 * rim * smoothstep(0.75, 0.2, b.y) * sin(turn * 4.0 + b.y * 5.0);
  let hem = -0.80 + orb.cloth.y * 0.45 - 0.10 * fold - 0.055 * rim * sin(time * 1.7 + turn * 2.0) - 0.035 * rim * sin(time * 2.3 - turn * 3.0);
  return smax(length(vec3f(c.x, max(c.y - 0.17, 0.0), c.z)) - wide, hem - c.y, 0.10);
}

fn face(q: vec3f, body: vec3f) -> vec3f {
  let b = spinHead * body;
  let ahead = front();
  var d = atan2(b.x, b.z) - ahead;
  d -= 6.28318 * floor(d / 6.28318 + 0.5);
  let up = asin(clamp((b.y - 0.17) / 0.82, 0.0, 1.0));
  let lat = clamp(min(b.y, 0.17) / 0.82 + up, -1.5, 1.5);
  d = ahead + clamp(d * cos(up) / max(cos(lat), 0.35), -3.14159, 3.14159);
  let m = vec3f(sin(d) * cos(lat), sin(lat), cos(d) * cos(lat));
  return normalize(mix(toHead * (transpose(spinHead) * m), normalize(q), orb.gear.x));
}

fn shade(h: Hit) -> vec4f {
  let time = orb.time;
  let round = 1.0 - orb.gear.x;
  let b = spinHead * h.b;
  let facing = saturate(dot(-h.dir, h.n));
  let away = 1.0 - facing;
  let lit = saturate((dot(h.n, LIGHT) + 0.75) / 1.75);
  let low = smoothstep(0.05, -0.95, b.y) * round;
  let hang = smoothstep(0.22, -0.85, b.y);
  let fold = drape(atan2(b.x, b.z) - front(), b.y, hang);

  var col = ramp(vec3f(0.50, 0.64, 0.97), vec3f(0.72, 0.84, 1.0), vec3f(0.91, 0.955, 1.0), vec3f(1.0), lit * 0.98 + 0.06 * (noise(h.q * 3.0 + time * 0.2) - 0.5) - 0.10 * low + 0.05);
  col *= mix(vec3f(0.80, 0.86, 1.0), vec3f(1.0), h.ao);
  col = mix(col, vec3f(0.60, 0.74, 1.0), pow(away, 2.2) * 0.75);
  col = mix(col, vec3f(0.62, 0.76, 1.0), smoothstep(0.15, -0.75, fold) * hang * 0.55 * round);
  col = mix(col, vec3f(0.74, 0.84, 1.0), low * 0.25);
  let shine = saturate(dot(reflect(h.dir, h.n), LIGHT));
  col += 0.10 * pow(shine, 14.0);
  let ink = inked(eyes(face(h.q, h.b)));
  col = mix(col, NAVY * 1.1 + 0.5 * pow(shine, 180.0), ink);

  let mist = noise(vec3f(h.b.x * 3.0, h.b.y * 2.2 + time * 0.25, h.b.z * 3.0)) * 0.6 + noise(h.b * 7.0 + vec3f(0.0, time * 0.4, 0.0)) * 0.4;
  var a = mix(0.98, 0.20 + 0.55 * mist, smoothstep(0.30, 1.0, low)) + 0.22 * away * away * low;
  a *= mix(1.0, smoothstep(0.0, 0.42, facing + 0.18), 0.55 * round);
  col = mix(col, vec3f(0.42, 0.64, 1.0), orb.fx.z * low * 0.85 * (1.0 - ink));
  a = mix(a, max(a, 0.62 * step(0.02, a)), orb.fx.z);
  return vec4f(min(col, vec3f(1.0)), max(saturate(a), ink));
}
