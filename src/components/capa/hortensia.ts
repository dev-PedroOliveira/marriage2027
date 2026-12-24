import { assenta, entre, limitar, passa, sorteio, suave } from "./movimento";
import { congelar, novaTela, pintar, type Desenho } from "./pecas";

const VOLTA = Math.PI * 2;
const TOTAL = 40;
const DENTRO = 20; // as do meio formam o anel da frente; as de fora, o de trás

/** Quanto do diâmetro da coroa a foto ocupa, já descontada a borda de flores. */
export const VISIVEL = 0.385;
const FOTO = 0.43;
/** Raio do cacho fechado: cresce menos que a coroa, para o campo não pesar. */
const FECHADO = 0.268;
/** Segundos até a coroa assentar. */
export const ABERTURA = 0.95;

interface Florzinha {
  tom: number;
  // fechada
  r0: number;
  a0: number;
  // em coroa
  r1: number;
  a1: number;
  giro: number;
  tam0: number;
  tam1: number;
  atraso: number;
  brota: number;
}

/** Uma foto já decodificada. */
export interface FotoPronta {
  desenho: HTMLImageElement | ImageBitmap;
  /** Altura dividida pela largura. */
  proporcao: number;
}

export interface FotoNaFlor {
  /** `null` até chegar: enquanto isso, a flor não se abre. */
  pronta: FotoPronta | null;
  foco: { x: number; y: number; raio: number };
}

/** Volta curta de um ângulo ao outro. */
function curta(de: number, para: number): number {
  let d = (para - de) % VOLTA;
  if (d > Math.PI) d -= VOLTA;
  if (d < -Math.PI) d += VOLTA;
  return d;
}

/**
 * Cacho de 40 florzinhas. Medidas em fração do diâmetro da coroa.
 * As primeiras da espiral ficam no centro do cacho.
 */
export function cacho(semente: number): Florzinha[] {
  const rnd = sorteio(semente);
  const giroGeral = rnd() * VOLTA;
  const flores: Florzinha[] = Array.from({ length: TOTAL }, (_, i) => {
    const r0 = Math.sqrt((i + 0.35) / TOTAL) * FECHADO * (0.97 + rnd() * 0.06);
    const a0 = giroGeral + i * 2.39996;
    // Luz vinda de cima e da esquerda: 0 é o tom mais claro, 8 o mais escuro
    const luz =
      (Math.cos(a0) * 0.45 + Math.sin(a0) * 0.8) * (r0 / FECHADO) + (rnd() - 0.5) * 0.7;
    return {
      tom: Math.round(limitar((luz + 1) / 2) * 8),
      r0,
      a0,
      r1: 0,
      a1: 0,
      giro: rnd() * VOLTA,
      tam0: entre(0.186, 0.158, r0 / FECHADO) * (0.94 + rnd() * 0.12),
      tam1: 0,
      atraso: 0,
      brota: (r0 / FECHADO) * 0.5 + rnd() * 0.08,
    };
  });

  const anel = (grupo: Florzinha[], raio: number, tam: number, espera: number) => {
    const emOrdem = [...grupo].sort(
      (p, q) => ((p.a0 % VOLTA) + VOLTA) % VOLTA - (((q.a0 % VOLTA) + VOLTA) % VOLTA),
    );
    const inicio = ((emOrdem[0].a0 % VOLTA) + VOLTA) % VOLTA;
    emOrdem.forEach((flor, i) => {
      const lugar = inicio + (i / emOrdem.length) * VOLTA + (rnd() - 0.5) * 0.05;
      flor.a1 = flor.a0 + curta(flor.a0, lugar);
      flor.r1 = raio + (rnd() - 0.5) * 0.012;
      flor.tam1 = tam * (0.94 + rnd() * 0.12);
      flor.atraso = espera + (i / emOrdem.length) * 0.2;
    });
  };
  anel(flores.slice(DENTRO), 0.456, 0.128, 0);
  anel(flores.slice(0, DENTRO), 0.434, 0.122, 0.12);
  return flores;
}

interface Estado {
  /** 0 a 1: o cacho brotando. */
  brotou: number;
  /** Segundos desde o toque, ou null se fechada. */
  abrindo: number | null;
  /** 0 a 1: o cacho se solta um pouco quando o mouse passa. */
  solta: number;
}

/** Desenha o cacho centrado em 0,0. `d` é o diâmetro da coroa. */
export function desenharCacho(
  ctx: CanvasRenderingContext2D,
  flores: Florzinha[],
  tons: Desenho[],
  d: number,
  estado: Estado,
  foto: FotoNaFlor,
) {
  const { brotou, abrindo, solta } = estado;
  const tt = abrindo ?? 0;

  if (abrindo !== null) {
    const cresce = limitar((tt - 0.14) / 0.62);
    if (cresce > 0) desenharFoto(ctx, d * FOTO * Math.max(0, passa(cresce, 1.2)), foto);
  }

  // Do lado de fora para o centro: as do meio ficam por cima
  for (let i = flores.length - 1; i >= 0; i--) {
    const f = flores[i];
    const nasce = limitar((brotou - f.brota * 0.75) / 0.45);
    if (nasce <= 0) continue;

    let r = f.r0 * (1 + solta * 0.16);
    let a = f.a0 + solta * 0.12;
    let tam = f.tam0;
    let giro = f.giro + solta * 0.25;
    if (abrindo !== null) {
      const t = limitar((tt - f.atraso) / 0.58);
      const vai = passa(assenta(t) * 0.35 + t * 0.65, 1.35);
      r = entre(r, f.r1, vai);
      // A viagem faz uma curva, como quem gira para sair
      a = entre(a, f.a1, suave(t)) + Math.sin(t * Math.PI) * 0.42;
      tam = entre(tam, f.tam1, t) * (1 + Math.sin(t * Math.PI) * 0.16);
      giro += assenta(t) * 1.1;
    }
    r *= passa(nasce, 0.8);

    const tom = tons[f.tom];
    const escala = (tam * d * Math.max(0, passa(nasce))) / (tom.w * 0.8);
    ctx.save();
    ctx.translate(Math.cos(a) * r * d, Math.sin(a) * r * d);
    ctx.rotate(giro);
    ctx.scale(escala, escala);
    pintar(ctx, tom);
    ctx.restore();
  }
}

function desenharFoto(
  ctx: CanvasRenderingContext2D,
  raio: number,
  { pronta, foco }: FotoNaFlor,
) {
  if (!pronta) return;
  const { desenho, proporcao } = pronta;
  const w = (raio * VISIVEL) / FOTO / foco.raio;
  const h = w * proporcao;
  const pintarFoto = (vezes: number) =>
    ctx.drawImage(desenho, -foco.x * w * vezes, -foco.y * h * vezes, w * vezes, h * vezes);
  // Quanto falta para a foto alcançar o círculo pelo lado em que ela acaba antes
  const cobre =
    raio / Math.min(foco.x * w, (1 - foco.x) * w, foco.y * h, (1 - foco.y) * h);

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, raio, 0, VOLTA);
  ctx.clip();
  // Por baixo, a mesma foto ampliada: a borda nunca fica reta nem vazia
  if (cobre > 1) pintarFoto(cobre);
  pintarFoto(1);
  ctx.restore();
}

/** Guarda o cacho parado em uma imagem, para não redesenhar 40 flores por quadro. */
export function assarCacho(
  flores: Florzinha[],
  tons: Desenho[],
  d: number,
  aberta: boolean,
  foto: FotoNaFlor,
): Desenho {
  const lado = Math.ceil(d * 1.24);
  const [tela, ctx] = novaTela(lado, lado);
  ctx.translate(lado / 2, lado / 2);
  desenharCacho(
    ctx,
    flores,
    tons,
    d,
    { brotou: 2, abrindo: aberta ? 9 : null, solta: 0 },
    foto,
  );
  return { tela: congelar(tela), x: 0, y: 0, w: tela.width, h: tela.height, ax: lado / 2, ay: lado / 2 };
}
