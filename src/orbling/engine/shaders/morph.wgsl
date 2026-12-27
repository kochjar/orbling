fn form(q: vec3f, b: vec3f) -> f32 {
  let w = boxy(q);
  let d = shape(q * w, b * w);
  if (orb.gear.x <= 0.001) { return d; }
  return mix(d, cogs(b) + clamp(d - length(b) + 1.0, -0.13, 0.26) * KEEP, grow(b));
}
