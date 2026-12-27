fn gamut(l: f32, ab: vec2f) -> vec3f {
  var g = vec3f(l + 0.3963 * ab.x + 0.2158 * ab.y, l - 0.1056 * ab.x - 0.0639 * ab.y, l - 0.0895 * ab.x - 1.2915 * ab.y);
  g = g * g * g;
  return vec3f(dot(g, vec3f(4.0767, -3.3077, 0.231)), dot(g, vec3f(-1.2684, 2.6098, -0.3413)), dot(g, vec3f(-0.0042, -0.7034, 1.7076)));
}

fn fits(u: vec3f) -> bool {
  return min(u.x, min(u.y, u.z)) > -0.004 && max(u.x, max(u.y, u.z)) < 1.004;
}

fn tinted(c: vec3f) -> vec3f {
  let k = pow(saturate(c), vec3f(2.2));
  let m = pow(vec3f(dot(k, vec3f(0.4122, 0.5363, 0.0515)), dot(k, vec3f(0.2119, 0.6807, 0.1074)), dot(k, vec3f(0.0883, 0.2817, 0.63))), vec3f(1.0 / 3.0));
  var l = dot(m, vec3f(0.2105, 0.7936, -0.0041));
  let ab = vec2f(dot(m, vec3f(1.978, -2.4286, 0.4506)), dot(m, vec3f(0.0259, 0.7828, -0.8087)));
  let w = smoothstep(0.015, -0.03, ab.y);
  let turned = transpose(rot(orb.tint.x - orb.tint.w * max(0.0, 0.62 - l))) * ab * orb.tint.y;
  l = mix(l, pow(max(l, 0.001), orb.tint.z), smoothstep(0.15, 0.5, l));
  var u = gamut(l, turned);
  if (!fits(u)) {
    var lo = 0.0;
    var hi = 1.0;
    for (var i = 0; i < 9; i++) {
      let mid = (lo + hi) * 0.5;
      if (fits(gamut(l, turned * mid))) { lo = mid; } else { hi = mid; }
    }
    u = gamut(l, turned * lo);
  }
  return mix(c, pow(saturate(u), vec3f(1.0 / 2.2)), w);
}
