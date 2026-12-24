import { sorteio } from "../../capa/movimento";
import { RATIO, type CardText } from "./text";

/** As fontes do site, como o canvas precisa delas. */
export interface Fonts {
  title: string;
  italic: string;
  sans: string;
}

export interface FaceSize {
  /** Largura da carta na página, em pixels de CSS. */
  width: number;
  /** Pixels do desenho para cada um da página. */
  density: number;
  /** No celular, o título fica em duas linhas. */
  phone: boolean;
}

export interface CardFaces {
  front: HTMLCanvasElement;
  back: HTMLCanvasElement;
}

const INK = "#1b466f";
const BLUE = "#2b5a85";
/** O papel foi desenhado para uma folha desta largura; em outras, tudo acompanha. */
const PAPER = 1200;
/** O lacre não está bem no meio da imagem: o título segue ele. */
const MIDDLE = 0.497;

export async function loadFonts(element: Element): Promise<Fonts> {
  const style = getComputedStyle(element);
  const family = (name: string, fallback: string) =>
    `${style.getPropertyValue(name).trim() || fallback}, ${fallback}`;
  const fonts = {
    title: family("--font-didone", "serif"),
    italic: family("--font-cormorant", "serif"),
    sans: family("--font-plus-jakarta", "sans-serif"),
  };
  const sample = "São nós 9";
  await Promise.all([
    document.fonts.load(`400 30px ${fonts.title}`, sample),
    document.fonts.load(`italic 500 30px ${fonts.italic}`, sample),
    document.fonts.load(`600 20px ${fonts.sans}`, sample),
  ]).catch(() => []); // Sem elas, vale a letra do sistema
  return fonts;
}

function sheet(size: FaceSize): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(size.width * size.density);
  canvas.height = Math.round(canvas.width * RATIO);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas indisponível");
  ctx.imageSmoothingQuality = "high";
  return ctx;
}

/** Os dois lados do papel já iluminados, para a versão em CSS. */
export interface LitPaper {
  front: HTMLImageElement;
  back: HTMLImageElement;
}

/**
 * O verso: o mesmo contorno do envelope, em papel. No WebGL2 o papel é liso, e o
 * amassado vem da luz do shader; na versão em CSS, já vem pronto em `lit`.
 */
function paper(
  envelope: HTMLImageElement | null,
  lit: LitPaper | null,
  size: FaceSize,
): HTMLCanvasElement {
  const ctx = sheet(size);
  const { width: w, height: h } = ctx.canvas;
  if (envelope) {
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(envelope, 0, 0, w, h);
    ctx.restore();
    ctx.globalCompositeOperation = "source-in";
  }
  if (lit) {
    ctx.drawImage(lit.back, 0, 0, w, h);
    return ctx.canvas;
  }
  const light = ctx.createLinearGradient(0, 0, w * 0.7, h);
  light.addColorStop(0, "#c9dcee");
  light.addColorStop(0.5, "#bcd1e7");
  light.addColorStop(1, "#adc5df");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);

  ctx.globalCompositeOperation = "source-atop";
  const random = sorteio(9);
  const scale = w / PAPER;
  for (let i = 0; i < 16000; i++) {
    ctx.fillStyle = random() < 0.5 ? "rgba(255, 255, 255, 0.055)" : "rgba(40, 75, 115, 0.04)";
    ctx.fillRect(random() * w, random() * h, (1 + random() * 3) * scale, (1 + random() * 2) * scale);
  }
  return ctx.canvas;
}

/** Desenha a frente e o verso de todas as cartas, com os quatro títulos do mesmo tamanho. */
export function drawFaces(
  cards: CardText[],
  { envelope, fonts }: { envelope: HTMLImageElement | null; fonts: Fonts },
  lit: LitPaper | null,
  size: FaceSize,
): CardFaces[] {
  const plain = paper(envelope, lit, size);
  const { width: w, height: h } = plain;
  const { width, density, phone } = size;

  const start = (base: CanvasImageSource) => {
    const ctx = sheet(size);
    ctx.drawImage(base, 0, 0, w, h);
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    return ctx;
  };

  const titleFont = (px: number) => `400 ${px}px ${fonts.title}`;
  const front = ({ title, notice }: CardText) => {
    const ctx = start(lit?.front ?? envelope ?? plain);
    if (notice) {
      ctx.font = `600 ${(phone ? Math.min(12.5, width * 0.0727) : 15) * density}px ${fonts.sans}`;
      ctx.fillText("Já pode abrir", w * MIDDLE, h * 0.925);
    }
    if (phone) {
      ctx.font = titleFont(Math.min(18.5, width * 0.1075) * density);
      ctx.fillText(title[0], w * MIDDLE, h * 0.285);
      ctx.fillText(title[1], w * MIDDLE, h * 0.435);
      return ctx.canvas;
    }
    const px = Math.min(36, width * 0.092) * density;
    ctx.font = titleFont(px);
    const widest = Math.max(...cards.map((card) => ctx.measureText(card.title.join(" ")).width));
    // O mais comprido precisa caber na aba do envelope
    ctx.font = titleFont(px * Math.min(1, (w * 0.6) / widest));
    ctx.fillText(title.join(" "), w * MIDDLE, h * 0.255);
    return ctx.canvas;
  };

  const back = ({ purpose, status, free }: CardText) => {
    const ctx = start(plain);
    const text = (phone ? Math.min(18, width * 0.1047) : Math.min(30, width * 0.083)) * density;
    const top = h * (phone ? 0.33 : 0.36);
    ctx.font = `italic 500 ${text}px ${fonts.italic}`;
    ctx.fillText(purpose[0], w / 2, top);
    ctx.fillText(purpose[1], w / 2, top + text * 1.12);

    const small = (phone ? Math.min(13.5, width * 0.0785) : Math.min(18, width * 0.052)) * density;
    const base = h * (phone ? 0.78 : 0.75);
    ctx.font = `600 ${small}px ${fonts.sans}`;
    if (free) {
      const wide = ctx.measureText(status).width + (phone ? 30 : 44) * density;
      const tall = (phone ? 31 : 40) * density;
      ctx.fillStyle = BLUE;
      ctx.beginPath();
      ctx.roundRect((w - wide) / 2, base - small * 0.36 - tall / 2, wide, tall, tall / 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
    }
    ctx.fillText(status, w / 2, base);
    return ctx.canvas;
  };

  return cards.map((card) => ({ front: front(card), back: back(card) }));
}
