import { homography, NO_FILTERS, type Corners, type Filters } from "../crop";
import { estimatePaper, type Paper } from "../paper";

const VERTEX = `#version 300 es
in vec2 pos; out vec2 uv;
void main() { uv = vec2(pos.x * .5 + .5, .5 - pos.y * .5); gl_Position = vec4(pos, 0., 1.); }`;

// 사진을 펴고 보정까지 한 번에 처리한다. 값은 모두 -1~1. 종이 하얗게는 추정한 종이 색(paper.ts)으로 나눈다.
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D photo; uniform mat3 h; uniform vec2 texel;
uniform float brightness, contrast, saturation, sharpness, warmth, paper;
uniform vec3 paperK[6], paperMin, paperMax;
vec3 at(vec2 p) { vec3 q = h * vec3(p, 1.); return texture(photo, q.xy / q.z).rgb; }
void main() {
  vec3 c = at(uv);
  if (sharpness > 0.) {
    vec3 blur = (at(uv + vec2(texel.x, 0.)) + at(uv - vec2(texel.x, 0.)) + at(uv + vec2(0., texel.y)) + at(uv - vec2(0., texel.y))) * .25;
    c += (c - blur) * sharpness * 2.5;
  }
  if (paper > 0.) {
    vec2 p = uv * 2. - 1.;
    vec3 k = paperK[0] + paperK[1] * p.x + paperK[2] * p.y + paperK[3] * p.x * p.x + paperK[4] * p.x * p.y + paperK[5] * p.y * p.y;
    // 종이의 잔결까지 하얗게 되도록 조금 더 밝힌다
    c = mix(c, c / clamp(exp(k), paperMin, paperMax) * 1.06, paper);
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
  private paper: { key: string; value: Paper | null } | null = null;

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

  /** 이 크롭에서 찾은 종이. 작게 펴 본 결과로 계산하고 크롭이 바뀔 때만 다시 한다. */
  private findPaper(corners: Corners, size: { width: number; height: number }) {
    const key = JSON.stringify([corners, size.width / size.height]);
    if (this.paper?.key !== key) {
      const scale = Math.min(1, 224 / Math.max(size.width, size.height));
      const width = Math.max(8, Math.round(size.width * scale));
      const height = Math.max(8, Math.round(size.height * scale));
      this.render(corners, { width, height }, NO_FILTERS);
      const raw = new Uint8Array(width * height * 4);
      this.gl.readPixels(0, 0, width, height, this.gl.RGBA, this.gl.UNSIGNED_BYTE, raw);
      // WebGL은 아래쪽 줄부터 준다
      const pixels = new Uint8Array(raw.length);
      for (let y = 0; y < height; y++) pixels.set(raw.subarray((height - 1 - y) * width * 4, (height - y) * width * 4), y * width * 4);
      this.paper = { key, value: estimatePaper(pixels, width, height) };
    }
    return this.paper.value;
  }

  /** 마지막으로 그릴 때 종이 하얗게가 켜져 있었지만 종이를 찾지 못했는지 */
  paperMissing = false;

  render(corners: Corners, size: { width: number; height: number }, filters: Filters) {
    const { gl, program, canvas } = this;
    if (gl.isContextLost()) throw new Error("사진 편집이 중단됐어요. 사진을 다시 골라 주세요.");
    const paper = filters.paper > 0 ? this.findPaper(corners, size) : null;
    this.paperMissing = filters.paper > 0 && !paper;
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
    gl.uniform1f(at("paper"), paper ? filters.paper / 100 : 0);
    if (paper) {
      const { k, min, max } = paper;
      gl.uniform3fv(at("paperK"), k[0].flatMap((_, i) => [k[0][i], k[1][i], k[2][i]]));
      gl.uniform3fv(at("paperMin"), min);
      gl.uniform3fv(at("paperMax"), max);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return canvas;
  }

  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
