import mapa from "./pecas.json";

export type Peca = keyof typeof mapa;

/** Desenho pronto para usar, já em pé e no tamanho certo. */
export interface Desenho {
  tela: HTMLCanvasElement | ImageBitmap;
  /** Onde está na tela de origem. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Ponto de apoio: o centro da flor ou o pé da haste, em pixels. */
  ax: number;
  ay: number;
}

export interface FlorAberta {
  inteira: Desenho;
  petalas: { desenho: Desenho; angulo: number }[];
  miolo: Desenho | null;
}

const VOLTA = Math.PI * 2;

const novoDesenho = (tela: HTMLCanvasElement, ax: number, ay: number): Desenho => ({
  tela,
  x: 0,
  y: 0,
  w: tela.width,
  h: tela.height,
  ax,
  ay,
});

/** Desenha com o ponto de apoio em 0,0. */
export function pintar(ctx: CanvasRenderingContext2D, d: Desenho) {
  ctx.drawImage(d.tela, d.x, d.y, d.w, d.h, -d.ax, -d.ay, d.w, d.h);
}

/** Congela um desenho pronto: uma imagem fixa custa menos para repetir que um canvas. */
export function congelar(tela: HTMLCanvasElement): HTMLCanvasElement | ImageBitmap {
  if (typeof OffscreenCanvas === "undefined") return tela;
  const copia = new OffscreenCanvas(tela.width, tela.height);
  const ctx = copia.getContext("2d");
  if (!ctx) return tela;
  ctx.drawImage(tela, 0, 0);
  return copia.transferToImageBitmap();
}

/**
 * Passa todos os desenhos para uma tela só. Com uma única textura, a placa de
 * vídeo desenha o campo inteiro de uma vez, e a cena fica bem mais leve.
 */
export function juntar(desenhos: Desenho[]) {
  const emOrdem = [...desenhos].sort((a, b) => b.h - a.h);
  const largura = Math.max(2048, ...desenhos.map((d) => d.w));
  const lugares: [Desenho, number, number][] = [];
  let x = 0;
  let y = 0;
  let linha = 0;
  for (const d of emOrdem) {
    if (x + d.w > largura) {
      x = 0;
      y += linha + 2;
      linha = 0;
    }
    lugares.push([d, x, y]);
    x += d.w + 2;
    linha = Math.max(linha, d.h);
  }
  const [tela, ctx] = novaTela(largura, y + linha);
  for (const [d, dx, dy] of lugares) ctx.drawImage(d.tela, dx, dy);
  const pronta = congelar(tela);
  for (const [d, dx, dy] of lugares) {
    d.tela = pronta;
    d.x = dx;
    d.y = dy;
  }
}

// Pé e ponta das peças com haste, em fração da caixa: servem para deixá-las em pé
const HASTE: Partial<Record<Peca, [number, number, number, number]>> = {
  botao: [0.03, 0.99, 0.72, 0.04],
  folhaSerrilhada: [0.98, 0.99, 0.02, 0.01],
  folhaLisa: [0.98, 0.99, 0.02, 0.01],
  capimAlto: [0.37, 0.995, 0.75, 0.02],
  capimBaixo: [0.02, 0.995, 0.5, 0.02],
};

// Centro, número de pétalas (ou grupos) e ângulo da primeira, contado de cima
const FLOR: Partial<
  Record<Peca, { cx: number; cy: number; n: number; primeira: number }>
> = {
  azulBebe: { cx: 0.493, cy: 0.527, n: 4, primeira: Math.PI / 4 },
  azulClara: { cx: 0.496, cy: 0.515, n: 4, primeira: 0 },
  azulMedia: { cx: 0.498, cy: 0.512, n: 4, primeira: Math.PI / 4 },
  branca: { cx: 0.515, cy: 0.509, n: 5, primeira: -0.09 },
  margarida: { cx: 0.496, cy: 0.502, n: 10, primeira: 0 },
};

export function novaTela(
  w: number,
  h: number,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.ceil(w));
  tela.height = Math.max(1, Math.ceil(h));
  const ctx = tela.getContext("2d");
  if (!ctx) throw new Error("canvas indisponível");
  ctx.imageSmoothingQuality = "high";
  return [tela, ctx];
}

/** Flor vista de cima, com `lado` pixels de largura e uma sombra suave embaixo. */
export function assarFlor(
  atlas: HTMLImageElement,
  peca: Peca,
  lado: number,
  opcoes: { sombra?: number; luz?: number; petalas?: boolean } = {},
): FlorAberta {
  const [x, y, w, h] = mapa[peca];
  const flor = FLOR[peca];
  if (!flor) throw new Error(`${peca} não é flor aberta`);
  const escala = lado / Math.max(w, h);
  const margem = Math.ceil(lado * 0.1) + 1;
  const tam = Math.ceil(lado) + margem * 2;
  const ax = margem + flor.cx * w * escala;
  const ay = margem + flor.cy * h * escala;

  const [limpa, cl] = novaTela(tam, tam);
  cl.drawImage(atlas, x, y, w, h, margem, margem, w * escala, h * escala);
  if (opcoes.luz) {
    // Clareia ou escurece um pouco: dá volume ao cacho
    cl.globalCompositeOperation = "source-atop";
    cl.fillStyle =
      opcoes.luz > 0
        ? `rgba(250,253,255,${opcoes.luz})`
        : `rgba(48,78,146,${-opcoes.luz})`;
    cl.fillRect(0, 0, tam, tam);
  }

  let tela = limpa;
  if (opcoes.sombra) {
    const [comSombra, cs] = novaTela(tam, tam);
    cs.shadowColor = `rgba(34,58,112,${opcoes.sombra})`;
    cs.shadowBlur = lado * 0.07;
    cs.shadowOffsetY = lado * 0.03;
    cs.drawImage(limpa, 0, 0);
    tela = comSombra;
  }

  const petalas: FlorAberta["petalas"] = [];
  let miolo: Desenho | null = null;
  if (opcoes.petalas) {
    for (let i = 0; i < flor.n; i++) {
      const angulo = flor.primeira + (i / flor.n) * VOLTA;
      const [p, cp] = novaTela(tam, tam);
      const meio = Math.PI / flor.n + 0.03;
      cp.beginPath();
      cp.moveTo(ax, ay);
      cp.arc(ax, ay, tam, angulo - Math.PI / 2 - meio, angulo - Math.PI / 2 + meio);
      cp.closePath();
      cp.clip();
      cp.drawImage(limpa, 0, 0);
      petalas.push({ desenho: novoDesenho(p, ax, ay), angulo });
    }
    const [m, cm] = novaTela(tam, tam);
    cm.beginPath();
    cm.arc(ax, ay, lado * (peca === "margarida" ? 0.17 : 0.1), 0, VOLTA);
    cm.clip();
    cm.drawImage(limpa, 0, 0);
    miolo = novoDesenho(m, ax, ay);
  }
  return { inteira: novoDesenho(tela, ax, ay), petalas, miolo };
}

/** Folha, botão ou capim, girado para ficar em pé sobre a própria haste. */
export function assarHaste(
  atlas: HTMLImageElement,
  peca: Peca,
  altura: number,
  tinta?: string,
): Desenho {
  const [x, y, w, h] = mapa[peca];
  const haste = HASTE[peca];
  if (!haste) throw new Error(`${peca} não tem haste`);
  const [px, py, tx, ty] = [haste[0] * w, haste[1] * h, haste[2] * w, haste[3] * h];
  const comprimento = Math.hypot(tx - px, ty - py);
  const giro = Math.atan2(tx - px, py - ty);
  const escala = altura / comprimento;
  const meia = Math.max(w, h) * escala * 0.62;
  const alto = altura * 1.12;
  const [tela, ctx] = novaTela(meia * 2, alto + altura * 0.06);
  ctx.translate(meia, alto);
  ctx.rotate(-giro);
  ctx.scale(escala, escala);
  ctx.drawImage(atlas, x, y, w, h, -px, -py, w, h);
  if (tinta) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = tinta;
    ctx.fillRect(-px, -py, w, h);
  }
  return novoDesenho(tela, meia, alto);
}

/** Curvas prontas de haste, da reta à mais dobrada, para o mesmo lado. */
export const CURVAS = 18;
export const CURVA_MAIOR = 1.36;

/** Haste que sai reta do chão e entorta em cima. A ponta fica a `altura` do pé. */
export function assarCurva(altura: number, angulo: number): Desenho {
  const margem = altura * 0.05 + 2;
  const [tela, ctx] = novaTela(altura * Math.sin(angulo) + margem * 2, altura + margem * 2);
  const ay = altura + margem;
  ctx.beginPath();
  ctx.moveTo(margem, ay);
  ctx.quadraticCurveTo(
    margem + Math.sin(angulo * 0.25) * altura * 0.55,
    ay - altura * 0.58,
    margem + Math.sin(angulo) * altura,
    ay - Math.cos(angulo) * altura,
  );
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1, altura * 0.021);
  ctx.strokeStyle = "#7f9676";
  ctx.stroke();
  return novoDesenho(tela, margem, ay);
}

/** Curvas da haste já com folhas, das que pendem para trás às que pendem para a frente. */
export const COM_FOLHAS = 21;
export const PENDE = 0.8;

/** Onde cada folha nasce na haste e para que lado aponta. */
export const FOLHAS = [
  { onde: 0.26, gira: 1.02 },
  { onde: 0.46, gira: -0.9 },
];
export const FOLHA = 0.27;

/** Haste crescida com as folhas no lugar. Mesma curva de `assarCurva`. */
export function assarHasteComFolhas(
  altura: number,
  angulo: number,
  folhas: number,
  folha: Desenho,
): Desenho {
  const margem = altura * 0.32;
  const ponta = Math.sin(angulo) * altura;
  const ax = margem + Math.max(0, -ponta);
  const ay = altura + 4;
  const [tela, ctx] = novaTela(Math.abs(ponta) + margem * 2, ay + altura * 0.05);
  const cx = Math.sin(angulo * 0.25) * altura * 0.55;
  const cy = -altura * 0.58;
  const py = -Math.cos(angulo) * altura;
  ctx.translate(ax, ay);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(cx, cy, ponta, py);
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1, altura * 0.021);
  ctx.strokeStyle = "#7f9676";
  ctx.stroke();
  for (const { onde, gira } of FOLHAS.slice(0, folhas)) {
    const u = 1 - onde;
    const e = (altura * FOLHA) / folha.ay;
    ctx.save();
    ctx.translate(2 * u * onde * cx + onde * onde * ponta, 2 * u * onde * cy + onde * onde * py);
    ctx.rotate(gira + angulo * 0.6);
    ctx.scale(e, e);
    pintar(ctx, folha);
    ctx.restore();
  }
  return novoDesenho(tela, ax, ay);
}

/** Tufo de três ou quatro fios de grama. */
export function assarTufo(altura: number, cor: string, rnd: () => number): Desenho {
  const meia = altura * 0.75;
  const [tela, ctx] = novaTela(meia * 2, altura * 1.06);
  const ay = altura * 1.05;
  ctx.fillStyle = cor;
  const fios = 3 + Math.floor(rnd() * 2);
  for (let i = 0; i < fios; i++) {
    // Saem quase do mesmo ponto e se abrem em leque
    const lado = i - (fios - 1) / 2;
    const x = meia + (lado * 0.075 + (rnd() - 0.5) * 0.05) * altura;
    const alt = altura * (0.45 + rnd() * 0.55) * (1 - Math.abs(lado) * 0.12);
    const curva = lado * 0.42 + (rnd() - 0.5) * 0.5;
    const largo = altura * (0.05 + rnd() * 0.035);
    const cx = x + curva * alt * 0.12;
    const cy = ay - alt * 0.6;
    ctx.globalAlpha = 0.75 + rnd() * 0.25;
    ctx.beginPath();
    ctx.moveTo(x - largo / 2, ay);
    ctx.quadraticCurveTo(cx - largo * 0.3, cy, x + curva * alt * 0.55, ay - alt);
    ctx.quadraticCurveTo(cx + largo * 0.5, cy, x + largo / 2, ay);
    ctx.fill();
  }
  return novoDesenho(tela, meia, ay);
}
