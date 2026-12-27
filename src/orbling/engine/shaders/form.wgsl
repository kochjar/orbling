fn map(p: vec3f) -> f32 {
  let b = toBody(p);
  return form(toHead * b, b) * scale;
}

fn normal(p: vec3f) -> vec3f {
  let e = vec2f(0.004, -0.004);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

fn surface(p: vec3f, dir: vec3f) -> Hit {
  let n = normal(p);
  let b = toBody(p);
  let q = toHead * b;
  let w = boxy(q);
  let ao = saturate(map(p + n * 0.16) / (0.16 * scale) * 0.6 + map(p + n * 0.4) / (0.4 * scale) * 0.4);
  return Hit(p, q * w, b * w, n, toHead * n, dir, ao);
}
