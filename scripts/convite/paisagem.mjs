// Pinta de azul a lavanda de assets/convite/paisagem-ciprestes.jpg e grava a paisagem da capa.
// Uso: node scripts/convite/paisagem.mjs
import sharp from "sharp";

const FROM = "assets/convite/paisagem-ciprestes.jpg";
const TO = "public/convite/paisagem.webp";
const EDGE = 24; // falhas brancas nas laterais da pintura
const PAPER = [250, 248, 243];
/** Azul das hortênsias, de 0 a 1, e a luz dele. */
const BLUE = [0.4, 0.585, 0.93];

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const smooth = (from, to, v) => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const light = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
const BLUE_LIGHT = light(BLUE);

function hue([r, g, b], max, spread) {
  if (spread === 0) return 0;
  if (max === r) return (((g - b) / spread + 6) % 6) * 60;
  if (max === g) return ((b - r) / spread + 2) * 60;
  return ((r - g) / spread + 4) * 60;
}

/** Roxo e rosa viram azul, com a mesma luz. Verde, terra e céu não mudam. */
function toBlue(color) {
  const max = Math.max(...color);
  const spread = max - Math.min(...color);
  const h = hue(color, max, spread);
  const amount =
    smooth(222, 246, h) * (1 - smooth(350, 360, h)) * smooth(0.015, 0.06, spread);
  if (amount === 0) return color;
  const strength = clamp(spread * 1.3, 0, 0.46) / 0.53;
  const base = light(color);
  return color.map((v, i) => {
    const blue = clamp(base + (BLUE[i] - BLUE_LIGHT) * strength + 0.045);
    return v + (blue - v) * amount;
  });
}

/** Quanto de papel cobre o ponto: atrás do texto, nas colinas e no chão das flores. */
function veil(u, v) {
  const text = 0.5 * Math.exp(-(((u - 0.5) / 0.17) ** 2) - ((v - 0.44) / 0.17) ** 2);
  const hills = 0.16 * (1 - smooth(0.45, 0.75, v));
  const ground = 0.26 * smooth(0.55, 0.8, v);
  return 1 - (1 - text) * (1 - hills) * (1 - ground);
}

const { data, info } = await sharp(FROM)
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const { width, height } = info;

for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 3;
    const color = toBlue([data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]);
    const cover = veil(x / width, y / height);
    for (let c = 0; c < 3; c++) {
      const value = color[c] * 255;
      data[i + c] = value + (PAPER[c] - value) * cover;
    }
  }
}

const saved = await sharp(data, { raw: { width, height, channels: 3 } })
  .extract({ left: EDGE, top: 0, width: width - EDGE * 2, height })
  .webp({ quality: 82 })
  .toFile(TO);
console.log(TO, `${saved.width}x${saved.height}`, `${Math.round(saved.size / 1024)} KB`);
