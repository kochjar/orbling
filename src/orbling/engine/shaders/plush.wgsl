const STEP = 0.6;
const SHADOW = vec4f(0.05, 0.1, 0.3, 1.0);
const MOONLIT = true;

struct Fur { @location(0) color: vec4f, @builtin(frag_depth) depth: f32 }

var<private> depth: f32;

fn button(q: vec3f, b: vec3f) -> f32 {
  let l = length(q);
  var height = l - 0.90;
  if (orb.gear.x > 0.001) { height = mix(height, cogs(b) + 0.064, orb.gear.x); }
  return length(max(vec2f(eyes(q / l) * 0.92 + 0.05, abs(height)), vec2f(0.0))) - 0.05;
}

fn onEye(q: vec3f, b: vec3f) -> f32 {
  return step(button(q, b), 0.012);
}

fn form(q: vec3f, b: vec3f) -> f32 {
  let w = boxy(q);
  let fur = length(q * w) - 0.76;
  let gear = orb.gear.x;
  let d = mix(fur, cogs(b) + clamp(fur - length(b) + 1.0, -0.13, 0.26) * 0.36, gear);
  return min(select(fur, d, gear > 0.001), button(q * w, b * w));
}

fn shade(h: Hit) -> vec4f {
  let eye = onEye(h.q, h.b);
  let away = normalize(h.p - vec3f(0.0, orb.body.z, 0.0));
  let toEye = h.p - vec3f(0.0, 0.5, 8.5);
  let outward = normalize(h.p - vec3f(0.0, orb.body.y - 1.0 + orb.body.z, 0.0));
  depth = saturate((length(toEye) - 6.0) / 5.0 - 0.11 * eye * smoothstep(-0.10, 0.06, -dot(outward, h.dir)));
  let skin = mix(vec3f(0.24, 0.39, 0.78), vec3f(0.40, 0.58, 0.93), saturate(dot(away, LIGHT) * 0.5 + 0.5));
  let r = reflect(h.dir, normalize(mix(away, h.n, 0.5)));
  let edge = saturate(1.0 + dot(h.dir, away));
  let bead = NAVY * (1.0 + 0.7 * edge * edge) + 0.75 * smoothstep(0.955, 0.985, dot(r, LIGHT)) * smoothstep(0.35, 0.8, orb.fx.x) + 0.10 * pow(saturate(dot(r, LIGHT)), 6.0);
  return vec4f(mix(skin, bead, eye), 1.0);
}

@fragment fn fs_main(@builtin(position) position: vec4f) -> Fur {
  depth = 1.0;
  let color = painted(position);
  return Fur(color, depth);
}
