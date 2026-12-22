import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const SHEETS = path.join(ROOT, "assets/personagens");
export const OUTPUT = path.join(ROOT, "public/personagens");
export const MEASURES = path.join(ROOT, "src/components/personagens/measures.ts");

export const raw = (piece) =>
  sharp(piece.buf, { raw: { width: piece.w, height: piece.h, channels: 4 } });

/**
 * Recorta as peças de uma folha de fundo branco: o fundo sai a partir das bordas,
 * o contorno é separado do branco e cada componente conectado vira uma peça.
 */
export async function cutSheet(name, minArea = 0.002) {
  const { data, info } = await sharp(path.join(SHEETS, name))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const N = W * H;
  const around = (i) => [i - 1, i + 1, i - W, i + W];
  const isWhite = (i) =>
    data[i * 3] >= 238 && data[i * 3 + 1] >= 238 && data[i * 3 + 2] >= 238;

  const background = new Uint8Array(N);
  let queue = [];
  for (let x = 0; x < W; x++) queue.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) queue.push(y * W, y * W + W - 1);
  queue = queue.filter((i) => isWhite(i) && !background[i] && (background[i] = 1));
  while (queue.length) {
    const i = queue.pop();
    const x = i % W;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
      if (j >= 0 && j < N && !background[j] && isWhite(j)) {
        background[j] = 1;
        queue.push(j);
      }
    }
  }

  // Distância até o fundo, de 1 a 3 pixels
  const edge = new Uint8Array(N);
  for (let r = 1; r <= 3; r++) {
    for (let i = W; i < N - W; i++) {
      if (background[i] || edge[i]) continue;
      if (around(i).some((j) => (r === 1 ? background[j] : edge[j] === r - 1))) {
        edge[i] = r;
      }
    }
  }

  const rgba = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    let color = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    let alpha = background[i] ? 0 : 255;
    const darkest = Math.min(...color);
    if (alpha && edge[i] && darkest > 90) {
      const a = Math.max(0, Math.min(1, (250 - darkest) / 190));
      color = color.map((v) =>
        Math.max(0, Math.min(255, a > 0.05 ? (v - 255 * (1 - a)) / a : 0)),
      );
      alpha = Math.round(a * 255);
    }
    rgba.set([...color, alpha], i * 4);
  }

  const seen = new Uint8Array(N);
  const pieces = [];
  for (let k = 0; k < N; k++) {
    if (background[k] || seen[k]) continue;
    const stack = [k];
    const pixels = [];
    let [x0, x1, y0, y1] = [W, 0, H, 0];
    seen[k] = 1;
    while (stack.length) {
      const i = stack.pop();
      const x = i % W;
      const y = Math.floor(i / W);
      pixels.push(i);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      for (const j of around(i)) {
        if (j >= 0 && j < N && !background[j] && !seen[j]) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    if (pixels.length < N * minArea) continue;
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;
    const buf = Buffer.alloc(w * h * 4);
    for (const i of pixels) {
      const to = ((Math.floor(i / W) - y0) * w + (i % W) - x0) * 4;
      rgba.copy(buf, to, i * 4, i * 4 + 4);
    }
    pieces.push({ x: x0, y: y0, w, h, buf });
  }
  return pieces.sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2);
}

/** A peça cujo canto está em (x, y) na folha. */
export function pieceAt(pieces, x, y) {
  const piece = pieces.find((p) => Math.abs(p.x - x) < 4 && Math.abs(p.y - y) < 4);
  if (!piece) throw new Error(`Nenhuma peça em ${x},${y}`);
  return piece;
}
