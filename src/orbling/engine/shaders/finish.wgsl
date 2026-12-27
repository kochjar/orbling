struct Finish {
  dots: array<vec4f, 3>,
  dye: vec4f,
  edge: vec4f,
  soft: vec4f,
  ball: vec4f,
  size: f32,
  em: f32,
  middle: f32,
  show: f32,
  neck: f32,
  crisp: f32,
  origin: vec2f,
  form: f32,
}

@group(0) @binding(0) var<uniform> finish: Finish;
@group(0) @binding(1) var picture: texture_2d<f32>;
@group(0) @binding(2) var linear: sampler;

fn sampled(at: vec2f) -> vec4f {
  return textureSampleLevel(picture, linear, at / finish.size, 0.0);
}

fn over(top: vec4f, under: vec4f) -> vec4f {
  return top + under * (1.0 - top.a);
}

fn norm(a: f32, b: f32) -> f32 {
  return pow(pow(a, 8.0) + pow(b, 8.0) + 1e-9, 0.125);
}

fn bodyAt(u: vec2f) -> f32 {
  let form = finish.form;
  if (form > 0.0) { return mix(length(u), norm(abs(u.x), abs(u.y)) / 0.93, form); }
  return mix(length(u), norm(max(0.855 * abs(u.x) - 0.519 * u.y, 0.0) / 0.6, max(u.y, 0.0) / 0.66), -form);
}

fn dotsAt(p: vec2f) -> f32 {
  var d = 9.0;
  for (var i = 0; i < 3; i++) {
    let blob = finish.dots[i];
    let u = (p - blob.xy) / blob.zw;
    let edge = (select(length(u), bodyAt(u), i == 1) - 1.0) * min(blob.z, blob.w);
    let k = max(finish.neck, 1e-4);
    let h = max(k - abs(d - edge), 0.0) / k;
    d = min(d, edge) - h * h * k * 0.25;
  }
  return d;
}

fn dough(p: vec2f) -> vec4f {
  let cover = saturate(0.5 - dotsAt(p) * finish.em);
  if (cover <= 0.0) { return vec4f(0.0); }
  var col = vec4f(finish.dye.rgb, 1.0);
  if (max(abs(p.x), abs(p.y)) < 0.5) {
    let center = vec2f(finish.size * 0.5, finish.middle);
    col = over(sampled(center + p * 0.4 * finish.em) * finish.dye.a, col);
  }
  return vec4f(col.rgb, 1.0) * cover;
}

fn glow(c: vec4f, at: vec2f) -> vec4f {
  let r = length(at - vec2f(finish.size * 0.5, finish.middle - 0.42 * finish.em)) / finish.em;
  let t = saturate((r - 0.5) / 0.48);
  var col = finish.soft.rgb;
  var a = 0.0;
  if (finish.crisp > 0.0) {
    col = finish.edge.rgb;
    a = saturate((t - finish.crisp) * 0.48 * finish.em + 1.0);
  } else {
    let warm = saturate((t - 0.45) / 0.35);
    col = mix(finish.soft.rgb, finish.edge.rgb, warm);
    a = (mix(mix(0.0, 0.3, saturate(t / 0.45)), 0.72, warm) + 0.23 * saturate((t - 0.8) / 0.2)) * finish.edge.a;
  }
  return vec4f(mix(c.rgb, col * c.a, a), c.a);
}

@fragment fn fs_main(@builtin(position) position: vec4f) -> @location(0) vec4f {
  let at = position.xy - finish.origin;
  let half = finish.size * 0.5;
  let center = vec2f(half + finish.ball.z * finish.em, finish.middle);
  var c = vec4f(0.0);
  if (finish.show > 0.0) { c = dough((at - vec2f(half, finish.middle)) / finish.em) * finish.show; }
  if (finish.ball.w > 0.003) {
    let p = (at - center) / finish.ball.xy + vec2f(half, finish.middle);
    if (all(p > vec2f(0.0)) && all(p < vec2f(finish.size))) { c = over(sampled(p) * finish.ball.w, c); }
  }
  if (finish.edge.a <= 0.004) { return c; }
  return glow(c, at);
}
