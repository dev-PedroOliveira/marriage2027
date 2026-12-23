// Prepara a foto do lugar do casamento a partir de assets/convite/lugar.png.
// Uso: node scripts/convite/foto-do-lugar.mjs
import sharp from "sharp";

const FROM = "assets/convite/lugar.png";
const TO = "public/media/local-casamento.webp";
// O alto tem restos pretos da montagem do celular
const TOP = 8;

const { width, height } = await sharp(FROM).metadata();
const info = await sharp(FROM)
  .extract({ left: 0, top: TOP, width, height: height - TOP })
  .webp({ quality: 84 })
  .toFile(TO);
console.log(TO, `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
