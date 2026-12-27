const STEP = 0.72;
const KEEP = 0.0;
const SHADOW = vec4f(0.10, 0.24, 0.66, 0.85);
const MOONLIT = false;
const DOME = 0.88;
const PUPIL = 0.50;

struct Eye { at: vec3f, right: vec3f, up: vec3f, front: vec3f, size: f32 }

fn grow(b: vec3f) -> f32 {
  return orb.gear.x;
}

fn jiggled(at: vec3f) -> vec3f {
  let shake = 0.35 + 1.5 * orb.wob.z;
  let y = at.y * 2.6;
  return at + vec3f(sin(y - orb.time * 7.0) * 0.030, 0.0, cos(y - orb.time * 6.1) * 0.016) * shake * smoothstep(-1.1, 0.2, at.y);
}

fn shape(q: vec3f, b: vec3f) -> f32 {
  let n = normalize(b);
  let shake = 1.0 + orb.wob.z * 2.6;
  let sag = 0.075 * n.y - 0.055 * smoothstep(0.1, 0.8, 1.0 - abs(n.y + 0.45));
  let lumps = 0.016 * sin(n.x * 3.1 + orb.time * 2.3) * sin(n.y * 3.4 - orb.time * 3.1);
  return length(b) - 1.0 + sag * (1.0 - orb.gear.x) + lumps * shake;
}

fn eyeAt(side: f32) -> Eye {
  let a = side * orb.eye.z;
  let front = normalize(vec3f(sin(a), 0.10 - side * 0.045, cos(a)));
  let right = normalize(cross(vec3f(0.0, 1.0, 0.0), front));
  let stare = select(orb.look.y, orb.look.w, side > 0.0);
  let size = orb.eye.x * select(1.0, 0.80, side > 0.0) * (1.0 + 0.55 * max(stare - 1.0, 0.0));
  let deep = mix(1.02, 0.95, orb.gear.x) / boxy(front);
  return Eye(front * deep, right, cross(front, right), front, size);
}

fn within(eye: Eye, v: vec3f) -> vec3f {
  return vec3f(dot(v, eye.right), dot(v, eye.up), dot(v, eye.front));
}

fn domeAt(q: vec3f, side: f32) -> f32 {
  let eye = eyeAt(side);
  if (eye.size < 0.01) { return 9.0; }
  let r = eye.size * vec3f(1.0, 1.0, DOME);
  let l = within(eye, q - eye.at);
  let k = length(l / r);
  return k * (k - 1.0) / max(length(l / (r * r)), 1e-4);
}

fn map(p: vec3f) -> f32 {
  let b = jiggled(toBody(p));
  let q = toHead * b;
  return min(form(q, b), min(domeAt(q, -1.0), domeAt(q, 1.0))) * scale;
}

fn normal(p: vec3f) -> vec3f {
  let e = vec2f(0.004, -0.004);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

fn surface(p: vec3f, dir: vec3f) -> Hit {
  let n = normal(p);
  let b = jiggled(toBody(p));
  let ao = saturate(map(p + n * 0.10) / (0.10 * scale) * 0.6 + map(p + n * 0.3) / (0.3 * scale) * 0.4);
  return Hit(p, toHead * b, b, n, toHead * n, dir, ao);
}

fn gummy(h: Hit) -> vec3f {
  let dark = orb.fx.z;
  let facing = saturate(dot(-h.dir, h.n));
  let r = reflect(h.dir, h.n);
  let ray = refract(h.dir, h.n, 0.74);
  let far = max(-2.0 * dot(h.b, ray), 0.05);
  let exit = normalize(h.b + ray * far);
  let through = pow(saturate(dot(exit, -LIGHT) * 0.5 + 0.5), 2.0);
  let inner = exp(-far * vec3f(0.80, 0.33, 0.03));
  var col = inner * mix(vec3f(0.36, 0.60, 0.97), vec3f(1.15, 1.16, 1.08), through);
  col += vec3f(0.10, 0.30, 0.42) * smoothstep(0.25, 1.0, dot(h.n, -LIGHT)) + vec3f(0.05, 0.12, 0.20) * saturate(-h.b.y);
  col = mix(col, vec3f(0.62, 0.82, 1.0), pow(1.0 - facing, 2.6) * 0.55);
  col *= mix(0.62, 1.0, h.ao);
  col += dark * vec3f(0.03, 0.06, 0.10);
  let gloss = pow(saturate(dot(r, LIGHT)), 40.0) * 0.35;
  let lamp = cubed() * smoothstep(0.95, 0.98, dot(r, normalize(vec3f(0.75, 0.2, 0.6))));
  let side = abs(h.nq);
  let plane = cubed() * smoothstep(0.90, 0.985, max(side.x, max(side.y, side.z)));
  return col + (window(r) - 0.28 * lamp) * mix(0.80, 0.16, plane) + gloss;
}

fn plastic(h: Hit, eye: Eye, l: vec3f, pupil: vec2f) -> vec3f {
  let r = reflect(h.dir, h.n);
  let facing = saturate(dot(-h.dir, h.n));
  let bent = within(eye, toHead * refract(h.dir, h.n, 0.80));
  let plate = eye.size * DOME * 0.12;
  let at = (l.xy + bent.xy * max(l.z - plate, 0.0) / max(-bent.z, 0.35)) / eye.size;
  let swing = toHead * vec3f(pupil, 0.0);
  let spot = vec2f(dot(swing, eye.right), dot(swing, eye.up)) * (0.90 - PUPIL);
  let soft = pixel / (scale * eye.size);
  var col = mix(vec3f(0.80, 0.86, 0.95), vec3f(1.0), smoothstep(-0.9, 0.5, h.n.y + 0.4 * h.n.z));
  col *= 1.0 - 0.30 * smoothstep(PUPIL + 0.20, PUPIL - 0.05, length(at - spot - vec2f(0.05, -0.09)));
  col = mix(col, vec3f(0.018, 0.028, 0.070), smoothstep(PUPIL + soft, PUPIL - soft, length(at - spot)));
  col = mix(col, vec3f(0.50, 0.66, 0.92), smoothstep(0.55, 0.10, facing) * 0.75);
  col = mix(col, vec3f(0.36, 0.60, 0.97), smoothstep(0.34, 0.02, facing));
  let shine = smoothstep(0.945, 0.965, dot(r, normalize(vec3f(-0.42, 0.62, 0.66)))) + 0.5 * smoothstep(0.985, 0.992, dot(r, normalize(vec3f(0.42, -0.10, 0.90))));
  return min(mix(col, vec3f(1.0), saturate(shine) * 0.95), vec3f(1.0));
}

fn lidded(h: Hit, side: f32, pupil: vec2f) -> vec3f {
  let eye = eyeAt(side);
  let l = within(eye, h.q - eye.at);
  let u = l.xy / eye.size;
  let stare = select(orb.look.y, orb.look.w, side > 0.0);
  let tilt = select(orb.brow.x, orb.brow.y, side > 0.0);
  let open = saturate((stare * orb.fx.x - 0.22) / 0.78) * select(1.0, 0.78, side > 0.0);
  let top = mix(-0.34, 1.35, open) + tilt * u.x * 1.6 + u.x * u.x * mix(0.42, -0.20, open);
  let low = mix(-0.34, -1.45, saturate(open * 2.5)) + u.x * u.x * 0.42;
  let soft = pixel / (scale * eye.size);
  let shown = smoothstep(-soft, soft, top - u.y) * smoothstep(-soft, soft, u.y - low);
  if (open > 0.97 && abs(tilt) < 0.02) { return plastic(h, eye, l, pupil); }
  var skin = gummy(h) * 1.06;
  let crease = smoothstep(0.085 + soft, 0.085 - soft, abs(u.y - top)) * smoothstep(0.98, 0.86, length(u));
  skin = mix(skin, mix(vec3f(0.10, 0.24, 0.66), NAVY, saturate(1.0 - open * 4.0)), crease * mix(1.0, 0.55, saturate(open * 3.0)));
  let shade = 1.0 - 0.32 * smoothstep(0.32, 0.0, top - u.y);
  return mix(skin, plastic(h, eye, l, pupil) * shade, shown);
}

fn shade(h: Hit) -> vec4f {
  let body = form(h.q, h.b);
  let left = domeAt(h.q, -1.0);
  let right = domeAt(h.q, 1.0);
  let soft = pixel / scale;
  let near = smoothstep(soft, -soft, min(left, right) - body);
  let jelly = min(gummy(h), vec3f(1.0));
  if (near <= 0.0) { return vec4f(jelly, 0.97); }
  if (left < right) { return vec4f(mix(jelly, lidded(h, -1.0, orb.pupils.xy), near), 1.0); }
  return vec4f(mix(jelly, lidded(h, 1.0, orb.pupils.zw), near), 1.0);
}
