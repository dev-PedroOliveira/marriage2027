import { limitar } from "./movimento";

/** Um retângulo dentro da cena. */
export interface Caixa {
  esquerda: number;
  topo: number;
  direita: number;
  base: number;
}

export interface Lugar {
  x: number;
  y: number;
  /** Quanto a flor pode pender com o vento sem encostar em nada. */
  folga: number;
}

export interface Lugares {
  /** Diâmetro da coroa aberta. */
  coroa: number;
  flores: Lugar[];
  /** Onde a grama começa. */
  chao: number;
}

export interface Medidas {
  w: number;
  h: number;
  fundo: number;
  /** Textos e seta: nada pode encostar neles. */
  textos: Caixa[];
}

/**
 * Tamanho da cena. A composição ocupa `h`; o campo continua até `fundo`, no
 * trecho em que se dissolve no primeiro capítulo.
 */
export function medir(cena: HTMLElement): Medidas {
  const { width, height } = cena.getBoundingClientRect();
  const textos = [...cena.querySelectorAll<HTMLElement>("[data-texto]")]
    .filter((texto) => texto.offsetWidth > 0)
    .map((texto) => caixaDe(texto, cena));
  return {
    w: width,
    h: height - parseFloat(getComputedStyle(cena).paddingBottom),
    fundo: height,
    textos,
  };
}

/** Pelo offset, e não pelo retângulo: na abertura os textos ainda estão subindo. */
function caixaDe(texto: HTMLElement, cena: HTMLElement): Caixa {
  let esquerda = 0;
  let topo = 0;
  let em: HTMLElement | null = texto;
  while (em && em !== cena) {
    esquerda += em.offsetLeft;
    topo += em.offsetTop;
    em = em.offsetParent as HTMLElement | null;
  }
  return {
    esquerda,
    topo,
    direita: esquerda + texto.offsetWidth,
    base: topo + texto.offsetHeight,
  };
}

const PROPORCAO = 1204 / 756;
/** Raio da coroa com as pétalas, que passam um pouco do diâmetro dela. */
const PETALAS = 0.535;
/** Distância mínima entre coroas, textos e bordas. */
const FOLGA = 7;

type Ponto = Pick<Lugar, "x" | "y">;

// Alturas (0 = mais alta) e desvios escolhidos a olho, para não parecer grade
const LARGA = [0.58, 0.08, 1, 0.42, 0, 0.92, 0.02, 0.66];
const DESVIO = [0, 0.03, -0.02, 0, 0, 0, 0.02, 0];

/** Onde ficam as oito hortênsias: abertas, não encostam em nada. */
export function lugares({ w, h, textos }: Medidas): Lugares {
  const imagem = Math.max(h, w / PROPORCAO);
  const chao = Math.min(h - imagem * 0.345, h * 0.66);
  const { coroa, pontos } =
    w < 600 ? noCelular(w, h, textos) : emFileira(w, h, textos);
  return {
    coroa,
    chao,
    flores: pontos.map((ponto) => ({
      ...ponto,
      folga: folgaDe(ponto, pontos, coroa, w),
    })),
  };
}

/**
 * Três fileiras encaixadas, de 3, 2 e 3, com as fotos do tamanho que a largura
 * permite. O CSS garante a altura (`.campo`).
 */
function noCelular(w: number, h: number, textos: Caixa[]) {
  const coroa = Math.min((w - 4 * FOLGA) / (6 * PETALAS), 170);
  const raio = coroa * PETALAS;
  const margem = Math.max(FOLGA + raio, w * 0.168);
  const entre = (w / 2 - margem) / 2;
  const minimo = Math.sqrt((2 * raio + FOLGA) ** 2 - entre ** 2);
  const base = h - FOLGA - raio;
  const teto = Math.max(...textos.map((texto) => texto.base)) + FOLGA + raio;
  const passo = limitar((base - teto) / 2, minimo, minimo * 1.4);
  // Onde há espaço de sobra, as fileiras saem um pouco do alinhamento
  const solto = (passo - minimo) * 0.45;
  const fileiras = [
    [[margem, 0.5], [w / 2, 0], [w - margem, 0.9]],
    [[margem + entre, 0.2], [w - margem - entre, -0.2]],
    [[margem, -0.3], [w / 2, -0.9], [w - margem, 0]],
  ];
  const pontos = fileiras.flatMap((fileira, i) =>
    fileira.map(([x, desvio]) => ({
      x,
      y: base - passo * (2 - i) + desvio * solto,
    })),
  );
  return { coroa, pontos };
}

/** Do tablet para cima: em zigue-zague, com as maiores fotos que couberem. */
function emFileira(w: number, h: number, textos: Caixa[]) {
  const tablet = w < 1000;
  const maior = tablet
    ? Math.min(w * 0.195, h * 0.24)
    : Math.min(224, w * 0.1195, h * 0.262);
  const menor = Math.min(maior, 96);
  for (let coroa = maior; ; coroa -= 2) {
    const ultima = coroa - 2 < menor;
    const raio = coroa * PETALAS;
    const margem = raio + FOLGA + 4;
    const passo = (w - margem * 2) / 7;
    const baixo = h - 30 - coroa / 2;
    const alto = tablet
      ? baixo - coroa * 1.08
      : Math.max(h * 0.5 + coroa * 0.42, baixo - h * 0.27);
    const pontos = LARGA.map((altura, i) => ({
      x: margem + (i + DESVIO[i]) * passo,
      y: alto + (baixo - alto) * (tablet ? (i % 2) + DESVIO[i] * 2 : altura),
    }));
    if (afastar(pontos, raio, w, h, textos) || ultima) return { coroa, pontos };
  }
}

/** Empurra as flores até nada encostar; devolve false se não couber. */
function afastar(
  pontos: Ponto[],
  raio: number,
  w: number,
  h: number,
  textos: Caixa[],
): boolean {
  const borda = raio + FOLGA;
  for (let vez = 0; vez < 300; vez++) {
    let mexeu = false;
    const empurrar = (p: Ponto, dx: number, dy: number, quanto: number) => {
      const longe = Math.hypot(dx, dy) || 1;
      p.x += (dx / longe) * quanto;
      p.y += (dy / longe) * quanto;
      mexeu = true;
    };
    pontos.forEach((p, i) => {
      for (const q of pontos.slice(i + 1)) {
        const falta = raio + borda - Math.hypot(q.x - p.x, q.y - p.y);
        if (falta <= 0.1) continue;
        empurrar(q, q.x - p.x, q.y - p.y, falta / 2 + 0.1);
        empurrar(p, p.x - q.x, p.y - q.y, falta / 2 + 0.1);
      }
      for (const { esquerda, topo, direita, base } of textos) {
        const dx = p.x - limitar(p.x, esquerda, direita);
        const dy = p.y - limitar(p.y, topo, base);
        const falta = borda - Math.hypot(dx, dy);
        if (falta > 0.1) empurrar(p, dx, dx || dy ? dy : 1, falta + 0.1);
      }
      const x = limitar(p.x, borda, w - borda);
      const y = Math.min(p.y, h - borda);
      if (x !== p.x || y !== p.y) mexeu = true;
      p.x = x;
      p.y = y;
    });
    if (!mexeu) return true;
  }
  return false;
}

/** Todas pendem para o mesmo lado: basta cada uma não vencer a menor distância. */
function folgaDe(p: Ponto, pontos: Ponto[], coroa: number, w: number): number {
  const vizinhas = pontos
    .filter((q) => q !== p)
    .map((q) => Math.hypot(q.x - p.x, q.y - p.y) - 2 * coroa * PETALAS);
  const borda = Math.min(p.x, w - p.x) - coroa * PETALAS;
  return Math.max(0, Math.min(...vizinhas, borda + coroa * 0.04));
}
