const STEP = 1.0;

struct Hair { whirl: f32, thick: f32 }
struct Strand { @location(0) at: vec3f, @location(1) tuft: vec3f, @location(2) traits: vec4f }
struct Tip { p: vec3f, n: vec3f }
struct Blade { @builtin(position) position: vec4f, @location(0) color: vec3f, @location(1) side: f32 }

@group(0) @binding(1) var<uniform> hair: Hair;

fn hash3(p: vec3f) -> vec3f {
  return vec3f(hash(p), hash(p + 31.7), hash(p + 77.3));
}

fn cogNormal(g: vec3f) -> vec3f {
  let e = vec2f(0.01, -0.01);
  return normalize(e.xyy * cogs(g + e.xyy) + e.yyx * cogs(g + e.yyx) + e.yxy * cogs(g + e.yxy) + e.xxx * cogs(g + e.xxx));
}

fn grown(strand: Strand, s: f32) -> vec3f {
  let n = strand.at;
  let traits = strand.traits;
  let soft = orb.eye.w;
  let time = orb.time;
  let clear = select(1.0, smoothstep(0.0, 0.30, eyes(n)), n.z > 0.0);
  let len = (0.28 + 0.12 * traits.x + 0.10 * (traits.w - 0.5)) * mix(1.0, 0.82, soft) * mix(0.34, 1.0, clear) * (1.0 + 0.62 * orb.motion.x);
  let mess = hash3(n * 37.0 + traits.xyz) - 0.5;
  let dir = normalize(n + mess * mix(0.55, 0.28, soft) + (strand.tuft - n) * 1.7 * traits.w);
  var curl = (noise3(n * 1.9 + 2.0, vec2f(10.0, 20.0)) - 0.5) * 1.5 + (hash3(strand.tuft * 19.0) - 0.5) * 0.75;
  curl -= n * dot(curl, n);
  let phase = traits.y * 6.28;
  let u = normalize(cross(n, vec3f(0.3, 0.9, 0.2)));
  var q = n * 0.74 + dir * len * s + curl * len * s * s * 0.62;
  q += (u * sin(s * 5.5 + phase) + cross(n, u) * cos(s * 4.7 + phase * 1.7)) * len * 0.10 * s * (1.0 - 0.5 * soft);
  q -= cross(vec3f(0.0, 1.0, 0.0), n) * hair.whirl * len * s * s;
  q += 0.030 * orb.motion.x * s * vec3f(sin(time * 46.0 + traits.y * 6.0), 0.0, cos(time * 41.0 + traits.x * 6.0));
  q += 0.018 * s * s * vec3f(sin(time * 1.4 + n.y * 4.0 + n.x * 2.0), sin(time * 1.1 + n.z * 4.0), 0.0);
  var b = transpose(toHead) * (q / boxy(q));
  b.y -= sink + len * s * s * (0.30 + orb.wob.y * 0.35);
  b.x -= orb.wob.x * len * s * s * 0.5;
  return b;
}

fn onGear(at: vec3f, n: vec3f) -> Tip {
  let gear = orb.gear.x;
  if (gear <= 0.001) { return Tip(at, n); }
  var t = 1.25;
  for (var i = 0; i < 6; i++) { t -= (cogs(n * t) + 0.085) * 0.9; }
  let g = n * t;
  let up = cogNormal(g);
  var w = at - n * 0.74;
  w += (up - n) * dot(w, n);
  return Tip(mix(at, g + w * 0.30, gear), normalize(mix(n, up, gear)));
}

fn toWorld(at: vec3f) -> vec3f {
  var b = at * orb.body.xyx + vec3f(0.0, orb.body.y, 0.0);
  b.x += orb.wob.x * b.y * b.y * 0.16;
  b = vec3f(transpose(rot(-orb.body.w)) * b.xy, b.z);
  b.y += orb.body.z - 1.0;
  let below = -0.97 - b.y;
  if (below <= 0.0) { return b; }
  return vec3f(b.x, -0.97 - 0.05 * (1.0 - exp(-below * 9.0)), b.z) + vec3f(normalize(b.xz + 1e-3) * below * 0.45, 0.0).xzy;
}

@vertex fn vs_main(@builtin(vertex_index) corner: u32, strand: Strand) -> Blade {
  setup();
  let traits = strand.traits;
  let soft = orb.eye.w;
  let s = f32(corner / 2u) / 6.0;
  let side = f32(corner & 1u) * 2.0 - 1.0;
  let n = strand.at;
  let squared = pow(abs(n), vec3f(5.0)) * sign(n);
  let up = normalize(transpose(toHead) * normalize(mix(n, normalize(squared), 0.8 * cubed())));
  let root = onGear(grown(strand, s), up);
  var p = toWorld(root.p);
  let along = toWorld(onGear(grown(strand, s + 0.04), up).p) - p;

  let origin = vec3f(0.0, 0.5, 8.5);
  let f = normalize(vec3f(0.0, -0.02, 0.0) - origin);
  let r = normalize(cross(f, vec3f(0.0, 1.0, 0.0)));
  let to = normalize(p - origin);
  p += normalize(cross(along, to)) * side * hair.thick * (0.75 + 0.5 * traits.z) * pow(max(1.0 - s, 0.0), 0.55);
  let e = p - origin;
  let z = dot(e, f);

  let tuft = normalize(transpose(toHead) * strand.tuft);
  let dir = normalize(along);
  let lean = normalize(root.n + (root.n - tuft) * 2.2 * mix(1.0, 0.45, soft) * traits.w * s + 0.30 * mix(1.0, 0.25, soft) * dir);
  let light = saturate((dot(lean, LIGHT) + 0.75) / 1.75);
  let tone = mix(saturate(s * 0.90 + 0.16 * (traits.z - 0.5)), 0.34 + 0.42 * s, soft * 0.85);
  var col = mix(vec3f(0.31, 0.48, 0.87), vec3f(0.53, 0.71, 0.98), saturate(tone * 2.0));
  col = mix(col, vec3f(0.87, 0.94, 1.0), saturate(tone * 2.0 - 1.0));
  col *= mix(vec3f(0.66, 0.73, 0.94), vec3f(1.12, 1.10, 1.07), light);
  let rim = 1.0 - abs(dot(root.n, to));
  col += vec3f(0.55, 0.72, 0.95) * 0.20 * rim * rim * s;
  let gloss = dot(dir, normalize(LIGHT - to));
  col += 0.07 * pow(max(0.0, 1.0 - gloss * gloss), 12.0) * s;

  var out: Blade;
  out.position = vec4f(vec2f(dot(e, r), dot(e, cross(r, f))) * orb.form.y / z, (length(e) - 6.0) / 5.0, 1.0);
  out.color = col;
  out.side = side;
  return out;
}

@fragment fn fs_main(blade: Blade) -> @location(0) vec4f {
  let col = blade.color * (1.0 - 0.10 * blade.side * blade.side);
  if (orb.tint.x == 0.0 && orb.tint.y == 1.0) { return vec4f(col, 1.0); }
  return vec4f(tinted(col), 1.0);
}
