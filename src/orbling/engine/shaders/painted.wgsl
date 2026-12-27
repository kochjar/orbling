fn painted(position: vec4f) -> vec4f {
  let at = position.xy - orb.origin;
  coord = vec2f(at.x, orb.size.y - at.y);
  setup();
  let c = paint();
  if ((orb.tint.x == 0.0 && orb.tint.y == 1.0) || c.a <= 0.002) { return c; }
  return vec4f(tinted(c.rgb / c.a) * c.a, c.a);
}
