import { PUFF, STRAND, groom, puffs } from "../meshes";

type Gl = WebGL2RenderingContext;

export class Block {
  private buffer: WebGLBuffer;

  constructor(
    private gl: Gl,
    private slot: number,
  ) {
    this.buffer = gl.createBuffer();
  }

  write(values: Float32Array) {
    const { gl, buffer, slot } = this;
    gl.bindBufferBase(gl.UNIFORM_BUFFER, slot, buffer);
    gl.bufferData(gl.UNIFORM_BUFFER, values, gl.DYNAMIC_DRAW);
  }
}

export type Pad = { frame: WebGLFramebuffer; picture: WebGLTexture };

export function makePad(gl: Gl, size: number, fur: boolean): Pad {
  const picture = gl.createTexture();
  const frame = gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, picture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, size, size);
  for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
  for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
  if (fur) {
    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, size, size);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  }
  return { frame, picture };
}

export function makePuffs(gl: Gl) {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_3D, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, PUFF, PUFF, PUFF, 0, gl.RED, gl.UNSIGNED_BYTE, puffs());
  for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, filter, gl.LINEAR);
}

export function makeCoat(gl: Gl) {
  const coat = gl.createVertexArray();
  gl.bindVertexArray(coat);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, groom(), gl.STATIC_DRAW);
  STRAND.parts.forEach(({ size, offset }, slot) => {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, gl.FLOAT, false, STRAND.bytes, offset);
    gl.vertexAttribDivisor(slot, 1);
  });
  gl.bindVertexArray(null);
  return coat;
}
