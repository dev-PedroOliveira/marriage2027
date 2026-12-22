// Monta os quadros do Bento, com a coçadinha: node scripts/personagens/bento.mjs
import path from "node:path";
import sharp from "sharp";
import { cutSheet, OUTPUT, pieceAt, raw } from "./cut.mjs";

const SCALE = 0.55;
const CELL_W = 240;
const CELL_H = 190;
/** Ampliação da leitura e da escrita ao dobrar a pata. */
const UP = 5;
const DOWN = 2;
const STEP = 0.5;

// sentado, em pé, andando (2) e correndo (2): canto na folha e meio do corpo
const POSES = [
  [94, 72, 150],
  [468, 90, 165],
  [838, 105, 190],
  [53, 489, 170],
  [430, 492, 205],
  [859, 508, 185],
];
const STANDING = POSES[1];
/** Ângulos do quadril e do joelho em cada quadro da coçadinha. */
const SCRATCH = [[14, 30], [30, 72], [44, 94], [40, 108], [36, 122]];

const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const curve = (a, b, c) =>
  Array.from({ length: 9 }, (_, i) => between(between(a, b, i / 8), between(b, c, i / 8), i / 8));
const ease = (value) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

/** Linha central da pata de trás: quadril, joelho, calcanhar e pé. */
const LEG = [[250, 146], [262, 195], [283, 238], [286, 300]];
const LINE = [
  LEG[0],
  ...curve(between(LEG[0], LEG[1], 0.5), LEG[1], between(LEG[1], LEG[2], 0.4)),
  ...curve(between(LEG[1], LEG[2], 0.6), LEG[2], between(LEG[2], LEG[3], 0.35)),
  LEG[3],
];
const segments = [];
let length = 0;
for (let i = 0; i < LINE.length - 1; i++) {
  const [a, b] = [LINE[i], LINE[i + 1]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  segments.push({ a, dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l, l, start: length });
  length += l;
}
const HOCK = segments[13].start;
const isLeg = (x, y) => x > 226 && y > 150 && !(x < 232 && y > 184);

/** Lugar de um ponto da pata: distância ao longo da linha e para o lado dela. */
function alongLeg(x, y) {
  let [best, s, side] = [1e9, 0, 0];
  for (const segment of segments) {
    const { a, dx, dy, l, start } = segment;
    const first = segment === segments[0] ? -20 : 0;
    const u = Math.max(first, Math.min(l, (x - a[0]) * dx + (y - a[1]) * dy));
    const ex = x - a[0] - dx * u;
    const ey = y - a[1] - dy * u;
    const distance = ex * ex + ey * ey;
    if (distance < best) [best, s, side] = [distance, start + u, -ex * dy + ey * dx];
  }
  return [s, side];
}

/** Fecha só os buracos pequenos que a dobra deixa no meio do desenho. */
function fillHoles(out, w, h) {
  const N = w * h;
  const around = (k) => [k - 1, k + 1, k - w, k + w];
  const seen = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (out[i * 4 + 3] || seen[i]) continue;
    const queue = [i];
    const hole = [];
    seen[i] = 1;
    while (queue.length) {
      const k = queue.pop();
      hole.push(k);
      for (const j of around(k)) {
        if (j >= 0 && j < N && !seen[j] && !out[j * 4 + 3]) {
          seen[j] = 1;
          queue.push(j);
        }
      }
    }
    if (hole.length > 420) continue;
    let missing = hole;
    while (missing.length) {
      const colors = missing.map((k) => {
        const filled = around(k).filter((j) => out[j * 4 + 3]);
        if (!filled.length) return null;
        return [0, 1, 2].map((c) => filled.reduce((sum, j) => sum + out[j * 4 + c], 0) / filled.length);
      });
      const rest = missing.filter((k, n) => !colors[n]);
      missing.forEach((k, n) => {
        if (colors[n]) out.set([...colors[n], 255], k * 4);
      });
      if (rest.length === missing.length) break;
      missing = rest;
    }
  }
}

/** Ele em pé com a pata de trás dobrada pelos dois ângulos. */
async function bendLeg(dog, source, hip, knee) {
  const w = dog.w * DOWN;
  const h = dog.h * DOWN;
  const out = Buffer.alloc(w * h * 4);

  const center = [];
  let [cx, cy] = LINE[0];
  for (let s = 0; s <= length + 10; s += STEP) {
    const segment = segments.findLast(({ start }) => s >= start);
    const bend = hip * ease(s / 48) + knee * ease((s - HOCK + 15) / 30);
    const angle = Math.atan2(segment.dy, segment.dx) + (bend * Math.PI) / 180;
    center.push([cx, cy, Math.cos(angle), Math.sin(angle)]);
    cx += Math.cos(angle) * STEP;
    cy += Math.sin(angle) * STEP;
  }

  const paint = (x, y, from) => {
    const px = Math.round(x * DOWN);
    const py = Math.round(y * DOWN);
    if (px >= 0 && py >= 0 && px < w && py < h && source[from + 3] > 90) {
      source.copy(out, (py * w + px) * 4, from, from + 4);
    }
  };
  const leg = [];
  for (let j = 0; j < dog.h * UP; j++) {
    for (let i = 0; i < dog.w * UP; i++) {
      const [x, y] = [i / UP, j / UP];
      const from = (j * dog.w * UP + i) * 4;
      if (!source[from + 3]) continue;
      if (!isLeg(x, y)) {
        paint(x, y, from);
        continue;
      }
      if (y < 172 && x < 262) paint(x, y, from);
      leg.push([...alongLeg(x, y), from, x, y]);
    }
  }
  leg.sort((a, b) => a[0] - b[0]);
  for (const [s, side, from, x, y] of leg) {
    if (s <= 0) {
      paint(x, y, from);
      continue;
    }
    const i = Math.min(center.length - 2, Math.floor(s / STEP));
    const [px, py, dx, dy] = center[i];
    const rest = (s / STEP - i) * STEP;
    paint(px + dx * rest - dy * side, py + dy * rest + dx * side, from);
  }
  fillHoles(out, w, h);
  return sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .resize(Math.round(dog.w * SCALE))
    .png()
    .toBuffer();
}

const pieces = await cutSheet("bento.jpg", 0.004);
const place = (input, dog, column, middle) => ({
  input,
  left: Math.round(column * CELL_W + CELL_W / 2 - middle * SCALE),
  top: CELL_H - Math.round(dog.h * SCALE) - 1,
});

const layers = [];
for (const [i, [x, y, middle]] of POSES.entries()) {
  const dog = pieceAt(pieces, x, y);
  const input = await raw(dog).resize(Math.round(dog.w * SCALE)).png().toBuffer();
  layers.push(place(input, dog, i, middle));
}
const dog = pieceAt(pieces, STANDING[0], STANDING[1]);
const source = await raw(dog).resize(dog.w * UP, dog.h * UP, { kernel: "cubic" }).raw().toBuffer();
for (const [i, [hip, knee]] of SCRATCH.entries()) {
  const input = await bendLeg(dog, source, hip, knee);
  layers.push(place(input, dog, POSES.length + i, STANDING[2]));
}
await sharp({
  create: { width: CELL_W * layers.length, height: CELL_H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
})
  .composite(layers)
  .webp({ quality: 88 })
  .toFile(path.join(OUTPUT, "bento.webp"));
