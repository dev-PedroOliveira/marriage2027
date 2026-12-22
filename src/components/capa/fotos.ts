import { MEDIA_SIZES } from "@/data/media-sizes";
import type { StoryMedia } from "@/data/couple";

export interface FotoDaFlor extends StoryMedia {
  /** Círculo que aparece na flor: centro e raio, em fração da largura e da altura. */
  foco: { x: number; y: number; raio: number };
}

function foto(
  n: string,
  alt: string,
  x: number,
  y: number,
  raio: number,
): FotoDaFlor {
  const src = `/media/galeria/foto-${n}.webp`;
  const [width, height] = MEDIA_SIZES[src] ?? [3, 4];
  return { src, alt, width, height, foco: { x, y, raio } };
}

// Provisórias: o Pedro ainda vai escolher uma foto para cada ano.
// `raio` é fração da largura da foto.
export const FOTOS: FotoDaFlor[] = [
  foto("024", "Os dois bem novinhos, rindo um para o outro, com um buquê de rosas", 0.467, 0.335, 0.42),
  foto("012", "Luiza e Pedro com as cores do Brasil em dia de jogo", 0.49, 0.265, 0.5),
  foto("010", "Luiza de jaqueta jeans e Pedro sorrindo atrás dela", 0.56, 0.32, 0.405),
  foto("007", "Luiza e Pedro abraçados na beira da água", 0.725, 0.36, 0.29),
  foto("058", "Os dois no quadriciclo, no alto do campo, com a serra atrás", 0.512, 0.4, 0.145),
  foto("055", "Pedro e Luiza sorrindo, sentados na grama", 0.55, 0.265, 0.385),
  foto("021", "Pedro de terno e Luiza de vestido rosa, com a serra e o céu do fim de tarde", 0.59, 0.442, 0.315),
  foto("071", "Pedro e Luiza abraçados em um deque, com a serra e o céu azul atrás", 0.53, 0.385, 0.19),
];
