export type Glsl = { vertex?: string; fragment: string };

export const SLOTS: Record<string, number> = { OrbBlock: 0, LobesBlock: 1, HairBlock: 2, FinishBlock: 3 };
const PATIENCE = 500;
const TRIES = 3;
const FULL_SCREEN = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

export class Program {
  private program: WebGLProgram | null = null;
  private tries: WebGLProgram[] = [];
  private asked = 0;
  private failed = false;

  constructor(
    private gl: WebGL2RenderingContext,
    private source: Glsl,
  ) {
    this.link();
  }

  get ready() {
    if (this.program || this.failed) return !!this.program;
    const linked = this.tries.find((program) => this.isLinked(program));
    if (linked) this.accept(linked);
    else if (this.tries.length < TRIES && performance.now() - this.asked > PATIENCE) this.link();
    return !!this.program;
  }

  use() {
    this.gl.useProgram(this.program);
  }

  private isLinked(program: WebGLProgram) {
    const parallel = this.gl.getExtension("KHR_parallel_shader_compile");
    return !parallel || this.gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR);
  }

  private accept(program: WebGLProgram) {
    const { gl } = this;
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
      this.program = program;
      const blocks = gl.getProgramParameter(program, gl.ACTIVE_UNIFORM_BLOCKS);
      for (let i = 0; i < blocks; i++) gl.uniformBlockBinding(program, i, SLOTS[gl.getActiveUniformBlockName(program, i)!]);
    } else {
      this.failed = true;
      console.error("orbling: a shader did not compile", gl.getProgramInfoLog(program));
    }
  }

  private link() {
    const { gl, source } = this;
    const program = gl.createProgram();
    this.attach(program, gl.VERTEX_SHADER, source.vertex ?? FULL_SCREEN);
    this.attach(program, gl.FRAGMENT_SHADER, source.fragment);
    gl.linkProgram(program);
    gl.flush();
    this.tries.push(program);
    this.asked = performance.now();
  }

  private attach(program: WebGLProgram, type: GLenum, code: string) {
    const { gl } = this;
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
}
