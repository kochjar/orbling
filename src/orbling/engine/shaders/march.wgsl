struct Trace { at: f32, cover: f32 }

fn trace(ray: Ray) -> Trace {
  let end = min(leave(ray), 10.8);
  var t = 6.6;
  var nearest = 1e3;
  var at = t;
  for (var i = 0; i < 72 && t <= end; i++) {
    let d = map(ray.origin + ray.dir * t);
    if (d < nearest) {
      nearest = d;
      at = t;
    }
    if (d < 0.0016) { return Trace(t, 1.0); }
    t += d;
  }
  return Trace(at, 1.0 - smoothstep(0.0, pixel * 1.3, nearest));
}

fn moonlit(c: vec4f, h: Hit) -> vec4f {
  let lum = dot(c.rgb, vec3f(0.3, 0.59, 0.11));
  let rim = pow(1.0 - saturate(dot(h.n, -h.dir)), 2.4) * smoothstep(0.80, 0.25, lum) * smoothstep(0.0, 0.15, c.b - c.r);
  return vec4f(mix(c.rgb, vec3f(0.60, 0.79, 1.0), rim * 0.85 * c.a), c.a);
}

fn paint() -> vec4f {
  let ray = camera();
  let shadow = ground(ray) * SHADOW.a;
  let floor = vec4f(SHADOW.rgb * shadow, shadow);
  let hit = trace(ray);
  if (hit.cover <= 0.0) { return floor; }
  let h = surface(ray.origin + ray.dir * hit.at, ray.dir);
  var c = shade(h);
  if (MOONLIT && orb.fx.z > 0.5) { c = moonlit(c, h); }
  let a = c.a * hit.cover;
  return vec4f(c.rgb * a, a) + floor * (1.0 - a);
}
