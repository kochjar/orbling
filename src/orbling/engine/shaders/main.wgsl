@fragment fn fs_main(@builtin(position) position: vec4f) -> @location(0) vec4f {
  return painted(position);
}
