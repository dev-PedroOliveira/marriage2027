// Monta a textura e as medidas do Pedro e da Luiza: node scripts/personagens/atlas.mjs
import { writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { cutSheet, MEASURES, OUTPUT, pieceAt, raw } from "./cut.mjs";

const K = 1.5;
const PAD = 6;
const WIDTH = 2048;
const HEIGHT = 1024;

// Onde está cada peça na folha, em que tamanho ela entra e onde ficam as juntas
const CHARACTERS = {
  pedro: {
    at: { torso: [124, 169], pelvis: [939, 270], arm: [1670, 182], leg: [2148, 179], handN: [772, 1029], handF: [1196, 1025], shoe: [1644, 1121] },
    scale: { torso: 0.327, pelvis: 0.235, arm: 0.27, leg: 0.25, hand: 0.18, shoe: 0.235 },
    torsoAt: [172 - 332 * 0.327, 212],
    arm: [[130, 110], [92, 400], [92, 690]], armHalf: 112, armRange: [-0.25, 2],
    leg: [[112, 130], [114, 530], [104, 900]], legHalf: 118, legRange: [-0.12, 2.1],
    hands: [[80, 50], [80, 50]], shoe: [90, 110], pelvisCut: 225, pelvisY: 432,
    shoulders: [[97, 284], [234, 280]], shade: [0.8, 0.78], bones: [87, 84], sole: 33, toe: 70,
    head: [0, 0, 0.52], mouth: [42, 150, 94, 60], eyes: [[87, 220], [229, 220]], eye: [27, 17],
  },
  luiza: {
    at: { torso: [214, 163], pelvis: [988, 235], arm: [1680, 130], leg: [2189, 198], handN: [988, 1012], handF: [1345, 1021], shoe: [1747, 1056] },
    scale: { torso: 0.29, pelvis: 0.24, arm: 0.27, leg: 0.225, hand: 0.175, shoe: 0.25 },
    torsoAt: [172 - 355 * 0.29, 222],
    arm: [[150, 90], [189, 430], [164, 725]], armHalf: 100, armRange: [-0.25, 2],
    leg: [[115, 130], [128, 560], [137, 915]], legHalf: 125, legRange: [-0.12, 2.08],
    hands: [[95, 50], [60, 50]], shoe: [90, 142], pelvisCut: 240, pelvisY: 430,
    shoulders: [[110, 288], [222, 276]], shade: [0.92, 0.88], bones: [82, 78], sole: 45, toe: 58,
    head: [0, 18, 0.55], mouth: [56, 164, 68, 44], eyes: [[138, 195], [249, 195]], eye: [27, 17],
  },
};
// Linha e coluna de cada expressão na folha de rostos
const MOODS = { smile: [0, 0], neutral: [0, 1], wink: [0, 2], surprised: [1, 0], thinking: [1, 1], sleeping: [1, 2] };

function clear(piece, matches) {
  for (let y = 0; y < piece.h; y++) {
    for (let x = 0; x < piece.w; x++) {
      if (matches(x, y)) piece.buf[(y * piece.w + x) * 4 + 3] = 0;
    }
  }
}

/** Alarga (value 1) ou encolhe (value 0) uma máscara em `steps` pixels. */
function morph(mask, W, H, steps, value) {
  let current = mask;
  for (let n = 0; n < steps; n++) {
    const next = current.slice();
    for (let i = W; i < W * (H - 1); i++) {
      const near = [i - 1, i + 1, i - W, i + W];
      if (current[i] !== value && near.some((j) => current[j] === value)) next[i] = value;
    }
    current = next;
  }
  return current;
}

/** O forro do jaleco vira uma peça de trás; o pino da cintura some. */
function splitCoat(torso) {
  const { w: W, h: H, buf } = torso;
  const flood = (startX, startY) => {
    const mask = new Uint8Array(W * H);
    const start = startY * W + startX;
    const color = [0, 1, 2].map((c) => buf[start * 4 + c]);
    const queue = [start];
    mask[start] = 1;
    while (queue.length) {
      const i = queue.pop();
      for (const j of [i - 1, i + 1, i - W, i + W]) {
        if (j <= 0 || j >= W * H || mask[j] || buf[j * 4 + 3] <= 200) continue;
        const difference = Math.max(...color.map((v, c) => Math.abs(buf[j * 4 + c] - v)));
        if (difference < 34) {
          mask[j] = 1;
          queue.push(j);
        }
      }
    }
    return mask;
  };
  const pin = flood(196, 743);
  const lining = flood(214, 875);
  let hole = pin.map((v, i) => v | lining[i]);
  hole = morph(morph(hole, W, H, 9, 1), W, H, 7, 0);
  for (let x = 0; x < W; x++) {
    let low = -1;
    for (let y = 0; y < H; y++) if (lining[y * W + x]) low = y;
    if (low <= 900) continue;
    for (let y = low; y < Math.min(H, low + 26); y++) hole[y * W + x] = 1;
  }
  const back = { w: W, h: H, buf: Buffer.alloc(W * H * 4) };
  const wide = morph(hole, W, H, 8, 1);
  for (let i = 0; i < W * H; i++) {
    if (wide[i] && buf[i * 4 + 3]) {
      if (lining[i] || Math.floor(i / W) > 940) buf.copy(back.buf, i * 4, i * 4, i * 4 + 4);
      else back.buf.set([200, 205, 217, 255], i * 4);
    }
    if (hole[i]) buf[i * 4 + 3] = 0;
  }
  return back;
}

/** Corta a pelve e arredonda os cantos de baixo. */
function trimPelvis({ w, buf }, cut) {
  const R = 150;
  const pelvis = { w, h: cut, buf: buf.subarray(0, w * cut * 4) };
  clear(pelvis, (x, y) => {
    const dx = Math.max(R - x + 12, x - (w - R) + 12, 0);
    const dy = y - (cut - R);
    return dx > 0 && dy > 0 && dx * dx + dy * dy > R * R;
  });
  return pelvis;
}

/** O rosto neutro com os olhos fechados. */
async function blink(neutral, { eyes, eye: [rx, ry] }) {
  const { w, h, buf } = neutral;
  const color = (x, y) => {
    const i = (y * w + x) * 4;
    return `rgb(${buf[i]},${buf[i + 1]},${buf[i + 2]})`;
  };
  const lids = eyes.map(
    ([x, y]) =>
      `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color(x, y + ry + 9)}"/><path d="M${x - rx + 3} ${y + 3}q${rx - 3} 13 ${2 * rx - 6} 0" fill="none" stroke="#2a1a18" stroke-width="5" stroke-linecap="round"/>`,
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${lids.join("")}</svg>`;
  return { w, h, buf: await raw(neutral).composite([{ input: Buffer.from(svg) }]).raw().toBuffer() };
}

async function build(name, spec) {
  const [parts, faces] = await Promise.all([
    cutSheet(`${name}-parts.jpg`),
    cutSheet(`${name}-faces.jpg`, 0.01),
  ]);
  const pieces = {};
  for (const [part, [x, y]] of Object.entries(spec.at)) pieces[part] = pieceAt(parts, x, y);

  // Tira os pinos de articulação desenhados na folha
  if (name === "pedro") {
    clear(pieces.torso, (x) => x < 82 || x > 578);
    clear(pieces.arm, (_, y) => y < 38);
    clear(pieces.leg, (_, y) => y < 88);
  } else {
    clear(pieces.arm, (x, y) => x < 98 && y < 150);
    clear(pieces.leg, (_, y) => y < 72);
    pieces.back = splitCoat(pieces.torso);
    for (const part of ["torso", "back"]) {
      pieces[part].buf = await raw(pieces[part]).flop().raw().toBuffer();
    }
  }
  pieces.pelvis = trimPelvis(pieces.pelvis, spec.pelvisCut);

  const byRow = [...faces].sort((a, b) => a.y - b.y);
  const rows = [0, 1].map((r) => byRow.slice(r * 3, r * 3 + 3).sort((a, b) => a.x - b.x));
  for (const [mood, [row, column]] of Object.entries(MOODS)) {
    pieces[`h_${mood}`] = rows[row][column];
  }
  pieces.h_blink = await blink(pieces.h_neutral, spec);

  const { scale } = spec;
  const zoom = (part) => {
    if (part.startsWith("h_")) return spec.head[2];
    if (part.startsWith("hand")) return scale.hand;
    return part === "back" ? scale.torso : scale[part];
  };

  // Da peça mais alta para a mais baixa, em fileiras
  const layers = [];
  const rect = {};
  let [x, y, line] = [PAD, PAD, 0];
  const byHeight = Object.entries(pieces).sort(([a, p], [b, q]) => q.h * zoom(b) - p.h * zoom(a));
  for (const [part, piece] of byHeight) {
    const w = Math.round(piece.w * zoom(part) * K);
    const h = Math.round(piece.h * zoom(part) * K);
    if (x + w + PAD > WIDTH) {
      x = PAD;
      y += line + PAD * 2;
      line = 0;
    }
    layers.push({ input: await raw(piece).resize(w, h, { fit: "fill" }).png().toBuffer(), left: x, top: y });
    rect[part] = [x, y, w, h];
    x += w + PAD * 2;
    line = Math.max(line, h);
  }
  if (y + line > HEIGHT) throw new Error(`As peças não cabem na textura: ${y + line}`);
  await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(layers)
    .webp({ quality: 88, alphaQuality: 95 })
    .toFile(path.join(OUTPUT, `${name}.webp`));

  /** Um ponto da peça original em pixels da textura. */
  const at = (part, [px, py]) => [
    rect[part][0] + px * zoom(part) * K,
    rect[part][1] + py * zoom(part) * K,
  ];
  const { torso } = pieces;
  return {
    size: [WIDTH, HEIGHT],
    k: K,
    rect,
    torso: [...spec.torsoAt, torso.w * scale.torso, torso.h * scale.torso],
    arm: { bend: spec.arm.map((p) => at("arm", p)), half: spec.armHalf * scale.arm * K, range: spec.armRange },
    leg: { bend: spec.leg.map((p) => at("leg", p)), half: spec.legHalf * scale.leg * K, range: spec.legRange },
    handN: at("handN", spec.hands[0]),
    handF: at("handF", spec.hands[1]),
    shoe: at("shoe", spec.shoe),
    pelvis: [rect.pelvis[0] + rect.pelvis[2] / 2, rect.pelvis[1] + (455 - spec.pelvisY) * K],
    shoulders: spec.shoulders,
    shade: spec.shade,
    bones: spec.bones,
    sole: spec.sole,
    toe: spec.toe,
    head: spec.head,
    mouth: spec.mouth,
  };
}

const measures = {};
for (const [name, spec] of Object.entries(CHARACTERS)) measures[name] = await build(name, spec);
await writeFile(
  MEASURES,
  `// Gerado por scripts/personagens/atlas.mjs: não editar à mão
import type { CharacterConfig, CharacterName } from "./config";

export const MEASURES: Record<CharacterName, CharacterConfig> = ${JSON.stringify(measures, null, 2)};
`,
);
