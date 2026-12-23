import { homography, type Corners } from "../crop";

export type Filters = { brightness: number; contrast: number; saturation: number; sharpness: number; warmth: number };
export const NO_FILTERS: Filters = { brightness: 0, contrast: 0, saturation: 0, sharpness: 0, warmth: 0 };

const VERTEX = `#version 300 es
in vec2 pos; out vec2 uv;
void main() { uv = vec2(pos.x * .5 + .5, .5 - pos.y * .5); gl_Position = vec4(pos, 0., 1.); }`;

// 사진을 펴고 보정까지 한 번에 처리한다. 값은 모두 -1~1.
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D photo; uniform mat3 h; uniform vec2 texel;
uniform float brightness, contrast, saturation, sharpness, warmth;
vec3 at(vec2 p) { vec3 q = h * vec3(p, 1.); return texture(photo, q.xy / q.z).rgb; }
void main() {
  vec3 c = at(uv);
  if (sharpness > 0.) {
    vec3 blur = (at(uv + vec2(texel.x, 0.)) + at(uv - vec2(texel.x, 0.)) + at(uv + vec2(0., texel.y)) + at(uv - vec2(0., texel.y))) * .25;
    c += (c - blur) * sharpness * 2.5;
  }
  c *= exp2(brightness * .8);
  c = (c - .5) * (contrast > 0. ? 1. + contrast : 1. + contrast * .6) + .5;
  c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1. + saturation);
  c *= vec3(1. + warmth * .16, 1. + warmth * .02, 1. - warmth * .16);
  color = vec4(clamp(c, 0., 1.), 1.);
}`;

export class Warper {
  readonly canvas = document.createElement("canvas");
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;

  constructor(source: HTMLCanvasElement) {
    const gl = this.canvas.getContext("webgl2", { preserveDrawingBuffer: true });
    if (!gl) throw new Error("이 브라우저에서는 사진을 편집할 수 없어요. 최신 Safari나 Chrome으로 열어 주세요.");
    this.gl = gl;
    this.program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(this.program, shader);
    }
    gl.bindAttribLocation(this.program, 0, "pos");
    gl.linkProgram(this.program);
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) throw new Error("사진 편집기를 준비하지 못했어요.");
    gl.useProgram(this.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  render(corners: Corners, size: { width: number; height: number }, filters: Filters) {
    const { gl, program, canvas } = this;
    if (gl.isContextLost()) throw new Error("사진 편집이 중단됐어요. 사진을 다시 골라 주세요.");
    // 크기를 다시 넣으면 버퍼가 새로 만들어지므로 바뀔 때만 넣는다
    if (canvas.width !== size.width) canvas.width = size.width;
    if (canvas.height !== size.height) canvas.height = size.height;
    gl.viewport(0, 0, size.width, size.height);
    const at = (name: string) => gl.getUniformLocation(program, name);
    gl.uniformMatrix3fv(at("h"), false, homography(corners));
    // 미리보기와 저장본의 해상도가 달라도 선명도가 같아 보이게 결과 크기에 비례한 간격을 쓴다
    const long = Math.max(size.width, size.height);
    gl.uniform2f(at("texel"), long / size.width / 1400, long / size.height / 1400);
    for (const [name, value] of Object.entries(filters)) gl.uniform1f(at(name), value / 100);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return canvas;
  }

  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
