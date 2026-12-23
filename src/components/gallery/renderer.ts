import type { Quad, View } from "./geometry";
import type { PhotoTexture } from "./textures";

const COLUMNS = 24;
/** Espaço em volta de cada foto para a sombra. */
const PAD = 34;
/** Quanto a tela passa da galeria, em cima e embaixo, para a sombra não ser cortada. Ver .canvas. */
const BLEED = 32;

const VERTEX = `#version 300 es
in vec2 corner;
uniform vec2 half_, size, eye;
uniform float height, turn, curve, far, pad;
out vec2 at;
void main() {
  vec2 p = corner * (half_ + pad);
  at = p;
  float a = turn + p.x / curve;
  vec3 q = vec3(eye.x + curve * sin(a), height + p.y, -curve * (1.0 - cos(a)));
  float w = max(0.02, (far + q.z) / far);
  vec2 clip = (eye * w + q.xy - eye) * 2.0 / size - w;
  gl_Position = vec4(clip.x, -clip.y, 0.0, w);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 at;
uniform vec2 half_, crop, shift;
uniform sampler2D small, full;
uniform float sharp, alpha, radius, ring;
out vec4 color;
float box(vec2 p, float r) {
  vec2 d = abs(p) - half_ + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}
void main() {
  float d = box(at, radius);
  float inside = clamp(0.5 - d / max(fwidth(d), 0.0001), 0.0, 1.0);
  vec2 uv = shift + (at / half_ * 0.5 + 0.5) * crop;
  vec3 photo = mix(texture(small, uv).rgb, texture(full, uv).rgb, sharp);
  float soft = 1.0 - smoothstep(-16.0, 26.0, box(at - vec2(0.0, 9.0), radius));
  vec4 under = vec4(0.106, 0.184, 0.286, 1.0) * soft * soft * 0.3;
  float line = ring * (1.0 - smoothstep(1.0, 2.0, abs(d - 4.0)));
  under = mix(under, vec4(0.169, 0.353, 0.522, 1.0), line);
  color = mix(under, vec4(photo, 1.0), inside) * alpha;
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("WebGL indisponível");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "shader inválido");
  }
  return shader;
}

/** Parte da foto que aparece: corte leve, com preferência pela metade de cima. */
function cropFor(quad: Quad, aspect: number) {
  const wanted = quad.w / quad.h;
  const w = Math.min(1, wanted / aspect);
  const h = Math.min(1, aspect / wanted);
  return { w, h, x: (1 - w) / 2, y: (1 - h) * 0.28 };
}

/** Desenha fotos com cantos redondos, sombra e perspectiva, uma por vez. */
export class Renderer {
  readonly gl: WebGL2RenderingContext;
  private readonly at: Record<string, WebGLUniformLocation | null> = {};
  private width = 0;
  private height = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
    if (!gl) throw new Error("WebGL indisponível");
    this.gl = gl;
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? "programa inválido");
    }
    gl.useProgram(program);
    for (const name of [
      "half_", "size", "eye", "height", "turn", "curve", "far", "pad", "crop", "shift",
      "small", "full", "sharp", "alpha", "radius", "ring",
    ]) {
      this.at[name] = gl.getUniformLocation(program, name);
    }

    // Uma tira de colunas: a parede curva dobra cada foto
    const strip: number[] = [];
    for (let i = 0; i <= COLUMNS; i += 1) {
      const x = (i / COLUMNS) * 2 - 1;
      strip.push(x, -1, x, 1);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(this.at.small, 0);
    gl.uniform1i(this.at.full, 1);
    gl.uniform1f(this.at.pad, PAD);
  }

  resize(width: number, height: number, ratio: number) {
    this.width = width;
    this.height = height + BLEED * 2;
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  begin(view: View) {
    const { gl, at } = this;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(at.size, this.width, this.height);
    gl.uniform2f(at.eye, view.x, view.y + BLEED);
    gl.uniform1f(at.far, view.distance);
    gl.uniform1f(at.curve, view.radius);
  }

  draw(quad: Quad, texture: PhotoTexture, radius: number, alpha: number, ring: boolean) {
    const { gl, at } = this;
    const crop = cropFor(quad, texture.aspect);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture.small);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, texture.full ?? texture.small);
    gl.uniform1f(at.sharp, texture.full ? texture.sharp : 0);
    gl.uniform2f(at.half_, quad.w / 2, quad.h / 2);
    gl.uniform1f(at.height, quad.y + BLEED);
    gl.uniform1f(at.turn, quad.turn);
    gl.uniform2f(at.crop, crop.w, crop.h);
    gl.uniform2f(at.shift, crop.x, crop.y);
    gl.uniform1f(at.alpha, alpha);
    gl.uniform1f(at.radius, radius);
    gl.uniform1f(at.ring, ring ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLUMNS + 1) * 2);
  }

  /** Devolve o contexto na hora, sem esperar a coleta de lixo. */
  destroy() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
