import { assenta, entre, limitar, passa } from "./movimento";
import {
  COM_FOLHAS,
  CURVA_MAIOR,
  CURVAS,
  FOLHA,
  FOLHAS,
  PENDE,
  pintar,
  type Desenho,
  type FlorAberta,
} from "./pecas";

export type Tipo = "branca" | "margarida" | "azul" | "clara" | "botao" | "capimAlto" | "capimBaixo";

export interface Planta {
  tipo: Tipo;
  x: number;
  /** Pé da planta. Quem está mais embaixo está mais perto. */
  y: number;
  altura: number;
  /** Largura da flor, em pixels de tela. */
  flor: number;
  inclina: number;
  lado: 1 | -1;
  /** Achatamento da flor, como quem olha um pouco de lado. */
  perfil: number;
  giro: number;
  folhas: number;
  fase: number;
  flexivel: number;
  nasce: number;
  dura: number;
  /** Quando começou a murchar, ou null. */
  morre: number | null;
  empurra: number;
  veloz: number;
  /** Quando a onda do final passou por ela. */
  salta: number;
  criada: boolean;
}

export interface Desenhos {
  flores: Record<"branca" | "margarida" | "azul" | "clara", Versoes>;
  botao: Desenho;
  folhaLisa: Desenho;
  folhaSerrilhada: Desenho;
  capimAlto: Desenho;
  capimBaixo: Desenho;
  /** Da reta à mais curva. */
  hastes: Desenho[];
  /** Planta crescida: haste com uma ou com duas folhas. */
  comFolhas: [Desenho[], Desenho[]];
  /** Altura da haste nessas peças. */
  alturaDaHaste: number;
}

export const MURCHA = 0.7;

function colar(ctx: CanvasRenderingContext2D, d: Desenho, altura: number, larga = 1) {
  const e = altura / d.ay;
  ctx.scale(e * larga, e);
  pintar(ctx, d);
}

type Versoes = { grande: FlorAberta; pequena: FlorAberta };

const versaoDe = ({ grande, pequena }: Versoes, px: number) => (px > 44 ? grande : pequena);

/** Flor abrindo: as pétalas saem juntas de um botão e se espalham em leque. */
function desenharAbrindo(
  ctx: CanvasRenderingContext2D,
  flor: FlorAberta,
  largura: number,
  abre: number,
) {
  const e = largura / (flor.inteira.w * 0.83);
  ctx.scale(e, e);
  for (const { desenho, angulo } of flor.petalas) {
    let a = angulo % (Math.PI * 2);
    if (a > Math.PI) a -= Math.PI * 2;
    // As de cima abrem primeiro; as de baixo descem por último
    const espera = (Math.abs(a) / Math.PI) * 0.35;
    const t = limitar((abre - espera) / 0.65);
    const leque = passa(t, 1.1);
    const tam = entre(0.42, 1, passa(limitar(abre * 1.15), 1.6));
    ctx.save();
    ctx.rotate(a * leque - a);
    ctx.scale(tam, tam);
    pintar(ctx, desenho);
    ctx.restore();
  }
  if (flor.miolo && abre > 0.35) {
    const m = passa(limitar((abre - 0.35) / 0.5));
    ctx.scale(m, m);
    pintar(ctx, flor.miolo);
  }
}

/** Deixa a transformação do canvas alterada: quem desenha depois define a sua. */
export function desenharPlanta(
  ctx: CanvasRenderingContext2D,
  p: Planta,
  d: Desenhos,
  t: number,
  vento: number,
  dpr: number,
) {
  const idade = (t - p.nasce) / p.dura;
  if (idade <= 0) return;
  let vida = 1;
  if (p.morre !== null) {
    vida = 1 - limitar((t - p.morre) / MURCHA);
    if (vida <= 0) return;
    vida = vida * vida * (3 - 2 * vida);
  }
  const cresce = limitar(idade / 0.62);
  const estica = (0.12 + 0.88 * passa(assenta(cresce) * 0.6 + cresce * 0.4, 1.0)) * vida;
  // Nasce enrolada para um lado e se endireita
  const enrola = (1 - assenta(cresce)) * 0.75 * p.lado;
  const salto = t - p.salta;
  const pulo = salto > 0 && salto < 0.9 ? Math.sin((salto / 0.9) * Math.PI) : 0;
  const angulo =
    p.inclina + enrola + p.empurra + vento * p.flexivel + (1 - vida) * 0.5 * p.lado;
  const altura = p.altura * estica * (1 + pulo * 0.12);

  if (p.tipo === "capimAlto" || p.tipo === "capimBaixo") {
    // Entorta mais na ponta que no pé
    const g = angulo * 0.55;
    const cos = Math.cos(g);
    const sen = Math.sin(g);
    const e = (altura / d[p.tipo].ay) * dpr;
    const ex = e * p.lado * entre(0.4, 1, cresce);
    ctx.setTransform(cos * ex, sen * ex, (-cos * g - sen) * e, (cos - sen * g) * e, p.x * dpr, p.y * dpr);
    pintar(ctx, d[p.tipo]);
    return;
  }

  const px = p.x + Math.sin(angulo) * altura;
  const py = p.y - Math.cos(angulo) * altura;
  // A curva sai reta do chão e entorta em cima
  const cx = p.x + Math.sin(angulo * 0.25) * altura * 0.55;
  const cy = p.y - altura * 0.58;
  const abre = limitar((idade - 0.42) / 0.58);
  const pende = angulo * p.lado;

  if (abre >= 1 && vida === 1 && Math.abs(pende) <= PENDE) {
    // Crescida: haste e folhas em uma peça só
    const n = Math.round(((pende / PENDE + 1) / 2) * (COM_FOLHAS - 1));
    const falta = pende - ((n / (COM_FOLHAS - 1)) * 2 - 1) * PENDE;
    const e = (altura / d.alturaDaHaste) * dpr;
    const cos = Math.cos(falta) * e;
    const sen = Math.sin(falta) * e;
    ctx.setTransform(p.lado * cos, sen, -p.lado * sen, cos, p.x * dpr, p.y * dpr);
    pintar(ctx, d.comFolhas[p.folhas - 1][n]);
  } else {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Usa a curva pronta mais próxima e gira o que falta
    const dobra = Math.min(Math.abs(angulo), CURVA_MAIOR);
    const nivel = Math.round((dobra / CURVA_MAIOR) * (CURVAS - 1));
    const falta = Math.abs(angulo) - (nivel / (CURVAS - 1)) * CURVA_MAIOR;
    const e = altura / d.alturaDaHaste;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(angulo < 0 ? -e : e, e);
    ctx.rotate(falta);
    pintar(ctx, d.hastes[nivel]);
    ctx.restore();

    for (let i = 0; i < p.folhas; i++) {
      const { onde, gira } = FOLHAS[i];
      const f = passa(limitar((idade - 0.22 - i * 0.1) / 0.35)) * vida;
      if (f <= 0) continue;
      const u = 1 - onde;
      ctx.save();
      ctx.translate(
        u * u * p.x + 2 * u * onde * cx + onde * onde * px,
        u * u * p.y + 2 * u * onde * cy + onde * onde * py,
      );
      ctx.scale(p.lado, 1);
      ctx.rotate(gira + pende * 0.6);
      colar(ctx, d.folhaLisa, p.altura * FOLHA * f);
      ctx.restore();
    }
  }

  if (abre <= 0) return;
  const vira = Math.atan2(px - cx, cy - py) * 0.8;
  if (p.tipo !== "botao" && abre >= 1) {
    // Aberta: a mesma conta do caso abaixo, em uma matriz só
    const flor = versaoDe(d.flores[p.tipo], p.flor * dpr).inteira;
    const e = (p.flor / (flor.w * 0.83)) * vida * (1 + pulo * 0.3) * dpr;
    const cr = Math.cos(vira);
    const sr = Math.sin(vira);
    const cg = Math.cos(p.giro);
    const sg = Math.sin(p.giro);
    const k = p.perfil;
    ctx.setTransform(
      e * (cr * cg - k * sr * sg),
      e * (sr * cg + k * cr * sg),
      e * (-cr * sg - k * sr * cg),
      e * (k * cr * cg - sr * sg),
      px * dpr,
      py * dpr,
    );
    pintar(ctx, flor);
    return;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(vira);
  if (p.tipo === "botao") {
    const e = passa(assenta(abre), 1.4) * vida;
    ctx.translate(0, p.flor * 0.25);
    colar(ctx, d.botao, p.flor * 1.5 * e, p.lado);
  } else {
    const e = entre(0.3, 1, passa(assenta(abre), 1.2)) * vida * (1 + pulo * 0.3);
    ctx.scale(e, e * entre(1, p.perfil, abre));
    ctx.rotate(p.giro * abre);
    desenharAbrindo(ctx, versaoDe(d.flores[p.tipo], p.flor * dpr), p.flor, abre);
  }
  ctx.restore();
}
