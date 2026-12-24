// Frente e verso das cartas do varal, já com a luz, para quando não há WebGL2.
// Usa o mesmo relevo e a mesma conta do shader (src/components/finale/card/shaders.ts).
// Rodar na raiz do projeto: node scripts/convite/papel.mjs
import sharp from "sharp";

const envelope = await sharp("public/convite/envelope-varal.webp")
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const { width, height } = envelope.info;
const relief = await sharp("public/convite/relevo.webp")
  .resize(width, height, { fit: "fill" })
  .removeAlpha()
  .raw()
  .toBuffer();

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const unit = (v) => v.map((x) => x / Math.hypot(...v));
const light = unit([-0.42, -0.62, 1]);

/** Quanta luz chega ao papel em um ponto, com o amassado na força pedida. */
function shadeAt(point, strength, brightest) {
  const [x, y] = [0, 1].map((i) => (relief[point * 3 + i] / 255 - 0.5) * 2 * strength);
  const normal = unit([-x, -y, 1]);
  const facing = normal.reduce((sum, n, i) => sum + n * light[i], 0) / light[2];
  return mix(0.62, 1, clamp(facing, 0, brightest)) * 1.01;
}

async function save(name, channels, colorAt) {
  const out = Buffer.alloc(width * height * channels);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const point = y * width + x;
      colorAt(x / width, y / height, point).forEach((value, i) => {
        out[point * channels + i] = clamp(Math.round(value), 0, 255);
      });
    }
  }
  await sharp(out, { raw: { width, height, channels } })
    .webp({ quality: 86 })
    .toFile(`public/convite/${name}.webp`);
}

// Frente: o próprio envelope. O lacre é cera e fica liso
await save("envelope-papel", 4, (u, v, point) => {
  const [r, g, b, alpha] = envelope.data.subarray(point * 4, point * 4 + 4);
  const fromSeal = Math.hypot(u - 0.497, (v - 0.662) * 0.709);
  const wax = 1 - clamp((fromSeal - 0.09) / 0.01, 0, 1);
  const shade = shadeAt(point, 0.46 * (1 - wax), 1.16);
  return [r * shade, g * shade, b * shade, alpha];
});

// Verso: o degradê do papel, do canto de cima ao de baixo, e a carta de dentro
const hex = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
const [start, middle, end] = ["#c9dcee", "#bcd1e7", "#adc5df"].map(hex);
await save("verso-papel", 3, (u, v, point) => {
  const [w, h] = [width * 0.7, height];
  const t = clamp((u * width * w + v * height * h) / (w * w + h * h), 0, 1);
  const [from, to, part] = t < 0.5 ? [start, middle, t * 2] : [middle, end, t * 2 - 1];
  const shade = shadeAt(point, 0.62, 1.22) * mix(0.975, 1.03, relief[point * 3 + 2] / 255);
  return from.map((value, i) => mix(value, to[i], part) * shade);
});
