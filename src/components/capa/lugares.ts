import { limitar } from "./movimento";

export interface Lugar {
  x: number;
  y: number;
}

export interface Lugares {
  /** Diâmetro da coroa aberta. */
  coroa: number;
  flores: Lugar[];
  /** Onde a grama começa. */
  chao: number;
  /** Metade da largura da frase final: as plantas dessa faixa não sobem até o texto. */
  frase: number;
}

/**
 * Tamanho da cena. A composição ocupa `h`, uma janela; o campo continua até
 * `fundo`, no trecho em que se dissolve no primeiro capítulo.
 */
export function medir(cena: HTMLElement): { w: number; h: number; fundo: number } {
  const { width, height } = cena.getBoundingClientRect();
  return {
    w: width,
    h: height - parseFloat(getComputedStyle(cena).paddingBottom),
    fundo: height,
  };
}

const PROPORCAO = 1204 / 756;

// Alturas (0 = mais alta) e desvios escolhidos a olho, para não parecer grade
const LARGA = [0.58, 0.08, 1, 0.42, 0, 0.92, 0.02, 0.66];
const DESVIO = [0, 0.03, -0.02, 0, 0, 0, 0.02, 0];

/**
 * Onde ficam as oito hortênsias. Abertas, elas não se cobrem nem cobrem o
 * texto, que termina em `texto`.
 */
export function lugares(w: number, h: number, texto: number): Lugares {
  const imagem = Math.max(h, w / PROPORCAO);
  const chao = Math.min(h - imagem * 0.345, h * 0.66);
  const flores: Lugar[] = [];
  const frase = Math.min(w / 2, limitar(h * 0.036, 22, 32) * 10.6);

  if (w < 600) {
    // Celular: três fileiras, de 3, 2 e 3
    // As fileiras se encaixam: a altura toda dá pouco menos de três coroas
    const coroa = Math.min(w * 0.313, (h - 34 - texto) / 2.86, 170);
    const base = h - 30 - coroa / 2;
    const teto = texto + coroa * 0.56;
    const passo = limitar((base - teto) / 2, coroa * 0.9, coroa * 1.1);
    const colunas = [
      [0.168, 0.5, 0.832],
      [0.33, 0.67],
      [0.168, 0.5, 0.832],
    ];
    const altura = [
      [0.05, -0.05, 0.03],
      [0.03, -0.03],
      [0.03, -0.08, 0.01],
    ];
    colunas.forEach((linha, l) =>
      linha.forEach((x, c) =>
        flores.push({
          x: x * w,
          y: base - passo * (2 - l) + altura[l][c] * coroa,
        }),
      ),
    );
    return { coroa, flores, chao, frase };
  }

  if (w < 1000) {
    // Tablet: duas fileiras de quatro, desencontradas
    const coroa = Math.min(w * 0.19, h * 0.22, (h - 56 - texto) / 2.15);
    const base = h - 56 - coroa / 2;
    for (let i = 0; i < 8; i++) {
      const fundo = i % 2 === 0;
      flores.push({
        x: w * (0.105 + i * 0.113),
        y: base - (fundo ? coroa * 1.05 : 0) + DESVIO[i] * coroa * 2,
      });
    }
    return { coroa, flores, chao, frase };
  }

  const coroa = Math.min(224, w * 0.1195, h * 0.262);
  const margem = coroa * 0.55;
  const passo = (w - margem * 2) / 7;
  const baixo = h - 30 - coroa / 2;
  const alto = Math.max(h * 0.5 + coroa * 0.42, baixo - h * 0.27);
  // As que estão na largura da frase ficam embaixo da frase
  const meio = Math.min(baixo, Math.max(alto, texto + coroa * 0.54));
  const largura = frase + coroa / 2;
  for (let i = 0; i < 8; i++) {
    const x = limitar(margem + (i + DESVIO[i]) * passo, margem, w - margem);
    const teto = Math.abs(x - w / 2) < largura ? meio : alto;
    flores.push({
      x,
      y: teto + (baixo - teto) * LARGA[i],
    });
  }
  return { coroa, flores, chao, frase };
}
