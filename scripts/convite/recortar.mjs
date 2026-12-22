// Recorta os desenhos de assets/convite/ e grava em public/convite/.
// Uso: node scripts/convite/recortar.mjs
import { mkdir, stat, writeFile } from "node:fs/promises";
import sharp from "sharp";

const FROM = "assets/convite";
const TO = "public/convite";
const REPEAT = 672; // a estampa da renda se repete a cada 672 px

const clamp = (v, min = 0, max = 255) => Math.min(max, Math.max(min, v));

async function pixels(name) {
  const { data, info } = await sharp(`${FROM}/${name}.png`)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** Tira o fundo magenta e o rosa que ele deixa nas bordas. */
function removeMagenta({ data, width, height }) {
  const out = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    // Quanto de magenta há no ponto: vermelho e azul acima do verde
    const spill = Math.max(0, Math.min(r, b) - g);
    let alpha = 1 - spill / 255;
    alpha = clamp((alpha - 0.12) / 0.8, 0, 1);
    if (alpha === 0) continue;
    // Desfaz a mistura com o fundo (255, 0, 255)
    const mix = 1 - spill / 255;
    const red = clamp((r - 255 * (1 - mix)) / mix);
    const green = clamp(g / mix);
    let blue = clamp((b - 255 * (1 - mix)) / mix);
    // Galho avermelhado sem amarelo é resto do fundo: volta para o marrom
    if (red > green) blue = Math.min(blue, green - (red - green) * 0.7);
    out[i * 4] = red;
    out[i * 4 + 1] = green;
    out[i * 4 + 2] = clamp(blue);
    out[i * 4 + 3] = Math.round(alpha * 255);
  }
  return sharp(out, { raw: { width, height, channels: 4 } });
}

/** Renda: o verde do fundo é zero, então ele mesmo serve de transparência. */
async function lace() {
  const { data, width, height } = await pixels("renda");
  // Uma linha faz parte da renda se tiver fio de verdade, e não só ruído
  const hasThread = (y) => {
    let count = 0;
    for (let x = 0; x < width; x++) if (data[(y * width + x) * 3 + 1] > 90) count++;
    return count > width * 0.01;
  };
  let top = 0;
  while (!hasThread(top)) top++;
  let bottom = height - 1;
  while (!hasThread(bottom)) bottom--;
  const tall = bottom - top + 1;

  // Procura o ponto de corte em que as duas pontas mais se parecem
  let best = { x: 0, cost: Infinity };
  for (let x = 0; x + REPEAT + 8 < width; x++) {
    let cost = 0;
    for (let y = top; y <= bottom; y++) {
      for (let k = 0; k < 8; k++) {
        cost += Math.abs(
          data[(y * width + x + k) * 3 + 1] -
            data[(y * width + x + REPEAT + k) * 3 + 1],
        );
      }
    }
    if (cost < best.cost) best = { x, cost };
  }

  const out = Buffer.alloc(REPEAT * tall * 4, 255);
  for (let y = 0; y < tall; y++) {
    for (let x = 0; x < REPEAT; x++) {
      const at = (xx) => data[((y + top) * width + xx) * 3 + 1];
      let g = at(best.x + x);
      // Os últimos pontos passam aos poucos para o começo da repetição
      const left = REPEAT - x;
      if (left <= 12 && best.x >= left) {
        const t = 1 - left / 13;
        g = g * (1 - t) + at(best.x - left) * t;
      }
      out[(y * REPEAT + x) * 4 + 3] = clamp((g - 14) * 1.12);
    }
  }
  console.log(`renda: corte em x=${best.x}, ${REPEAT}x${tall}, diferença ${(best.cost / tall / 8).toFixed(1)}`);
  return sharp(out, { raw: { width: REPEAT, height: tall, channels: 4 } });
}

async function save(image, name, options) {
  const info = await image.webp(options).toFile(`${TO}/${name}.webp`);
  const { size } = await stat(`${TO}/${name}.webp`);
  console.log(`${name}.webp ${info.width}x${info.height} ${Math.round(size / 1024)} KB`);
}

const trimmed = async (image) =>
  sharp(await image.png().toBuffer()).trim({ background: "#00000000", threshold: 8 });

await mkdir(TO, { recursive: true });

await save(await lace(), "renda", { quality: 80, alphaQuality: 90 });
await save(
  // Só um pouco mais azul, para combinar com o papel
  (await trimmed(removeMagenta(await pixels("envelope")))).linear([0.98, 1.0, 1.035], [0, 0, 0]),
  "envelope",
  { quality: 86 },
);

/* ---------- Campo: paisagem e peças das flores ---------- */

await save(
  // Fora as falhas brancas das laterais. Ampliada aqui para não borrar em tela larga
  sharp(`${FROM}/paisagem.png`)
    .extract({ left: 70, top: 0, width: 1204, height: 756 })
    .resize(1806, null, { kernel: "lanczos3" })
    .sharpen({ sigma: 1.1, m1: 0.6, m2: 1.4 }),
  "paisagem",
  { quality: 76 },
);

// Caixas x0, y0, x1, y1 em flores.png
const PIECES = {
  azulBebe: [81, 81, 294, 303],
  azulClara: [397, 77, 663, 345],
  azulMedia: [726, 85, 963, 325],
  branca: [259, 309, 424, 478],
  margarida: [435, 434, 683, 679],
  botao: [776, 457, 932, 665],
  folhaSerrilhada: [109, 433, 307, 675],
  folhaLisa: [622, 346, 780, 515],
  capimAlto: [1006, 80, 1162, 579],
  capimBaixo: [1129, 207, 1264, 677],
};
const PIECE_MAX = 200;

/** Deixa só o maior desenho da caixa: sobra de um vizinho não entra. */
function keepLargest(data, width, height) {
  const label = new Int32Array(width * height);
  let best = { id: 0, area: 0 };
  let id = 0;
  for (let start = 0; start < label.length; start++) {
    if (label[start] || data[start * 4 + 3] < 24) continue;
    id++;
    label[start] = id;
    const stack = [start];
    let area = 0;
    while (stack.length) {
      const i = stack.pop();
      area++;
      const x = i % width;
      const y = (i - x) / width;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const n = ny * width + nx;
          if (label[n] || data[n * 4 + 3] < 24) continue;
          label[n] = id;
          stack.push(n);
        }
      }
    }
    if (area > best.area) best = { id, area };
  }
  for (let i = 0; i < label.length; i++) {
    if (label[i] !== best.id) data[i * 4 + 3] = 0;
  }
}

/** O capim é fino e guarda o rosa do fundo: a cor é refeita pela luz do traço. */
function greenGrass(data) {
  const dark = [92, 116, 98];
  const light = [186, 201, 170];
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const t = clamp((data[i + 1] - 70) / 130, 0, 1);
    for (let c = 0; c < 3; c++) data[i + c] = dark[c] + (light[c] - dark[c]) * t;
    data[i + 3] = clamp(data[i + 3] * 1.25);
  }
}

const flowers = await removeMagenta(await pixels("flores")).png().toBuffer();
const placed = [];
const map = {};
let x = 0;
for (const [name, [x0, y0, x1, y1]] of Object.entries(PIECES)) {
  const { data, info } = await sharp(flowers)
    .extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (name === "capimAlto") {
    // A ponta do capim vizinho entra no canto desta caixa
    for (let y = 270; y < info.height; y++) {
      for (let px = 132; px < info.width; px++) data[(y * info.width + px) * 4 + 3] = 0;
    }
  }
  if (name.startsWith("capim")) greenGrass(data);
  else keepLargest(data, info.width, info.height);
  const piece = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .resize(PIECE_MAX, PIECE_MAX, { fit: "inside" })
    .png()
    .toBuffer({ resolveWithObject: true });
  placed.push({ input: piece.data, left: x, top: 0 });
  map[name] = [x, 0, piece.info.width, piece.info.height];
  x += piece.info.width + 4;
}
await save(
  sharp({
    create: { width: x, height: PIECE_MAX, channels: 4, background: "#00000000" },
  }).composite(placed),
  "flores",
  { quality: 88, alphaQuality: 95 },
);
// A cena lê daqui onde está cada peça
await writeFile("src/components/capa/pecas.json", JSON.stringify(map, null, 2) + "\n");
