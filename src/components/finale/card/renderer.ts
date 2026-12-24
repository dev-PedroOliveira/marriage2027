import type { CardFaces } from "./faces";
import type { Pose } from "./motion";
import { FRAGMENT, VERTEX } from "./shaders";

const COLUMNS = 72;
const ROWS = 52;

/** Onde a carta está no canvas, em pixels de CSS. */
export interface CardBox {
  x: number;
  y: number;
  width: number;
}

/** Duas folhas de pontos, a da frente e a do verso. */
function mesh() {
  const points: number[] = [];
  const triangles: number[] = [];
  for (const side of [1, -1]) {
    const first = points.length / 3;
    for (let j = 0; j <= ROWS; j++) {
      for (let i = 0; i <= COLUMNS; i++) points.push(i / COLUMNS, j / ROWS, side);
    }
    for (let j = 0; j < ROWS; j++) {
      for (let i = 0; i < COLUMNS; i++) {
        const at = first + j * (COLUMNS + 1) + i;
        const below = at + COLUMNS + 1;
        triangles.push(at, at + 1, below, at + 1, below + 1, below);
      }
    }
  }
  return { points: new Float32Array(points), triangles: new Uint16Array(triangles) };
}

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

const UNIFORMS = ["box", "size", "pose", "front", "back", "creases", "mirror"] as const;

/** Desenha as quatro cartas em um canvas só. */
export class CardRenderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly at = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  private readonly count: number;
  private cards: { front: WebGLTexture; back: WebGLTexture }[] = [];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    /** Relevo do papel. Sem ele, as cartas ficam lisas. */
    creases: HTMLImageElement | null,
  ) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (!gl) throw new Error("WebGL2 indisponível");
    this.gl = gl;
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? "programa inválido");
    }
    gl.useProgram(program);
    for (const name of UNIFORMS) this.at[name] = gl.getUniformLocation(program, name);

    const { points, triangles } = mesh();
    this.count = triangles.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    const point = gl.getAttribLocation(program, "point");
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(this.at.front, 0);
    gl.uniform1i(this.at.back, 1);
    gl.uniform1i(this.at.creases, 2);
    gl.activeTexture(gl.TEXTURE2);
    this.texture(creases ?? new ImageData(new Uint8ClampedArray([128, 128, 128, 255]), 1));
    gl.activeTexture(gl.TEXTURE0);
  }

  /** Troca os desenhos das cartas. */
  paint(faces: CardFaces[]) {
    const { gl } = this;
    for (const { front, back } of this.cards) {
      gl.deleteTexture(front);
      gl.deleteTexture(back);
    }
    this.cards = faces.map(({ front, back }) => ({
      front: this.texture(front),
      back: this.texture(back),
    }));
  }

  private texture(source: TexImageSource): WebGLTexture {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // Mantém o texto legível com a carta de lado
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return texture;
  }

  resize(width: number, height: number, density: number) {
    const { canvas, gl, at } = this;
    const [w, h] = [Math.round(width * density), Math.round(height * density)];
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(at.size, width, height);
  }

  draw(boxes: CardBox[], poses: Pose[]) {
    const { gl, at } = this;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.cards.forEach(({ front, back }, i) => {
      const { x, y, width } = boxes[i];
      const { turn, tip, roll } = poses[i];
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(at.box, x, y, width, 0);
      gl.uniform3f(at.pose, turn, tip, roll);
      gl.uniform2f(at.mirror, i % 2 ? -1 : 1, i > 1 ? -1 : 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, back);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, front);
      gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    });
  }

  /** Devolve o contexto na hora, sem esperar a coleta de lixo. */
  destroy() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
