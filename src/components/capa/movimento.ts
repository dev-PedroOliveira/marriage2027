export const limitar = (v: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, v));

export const entre = (a: number, b: number, t: number) => a + (b - a) * t;

export const suave = (t: number) => t * t * (3 - 2 * t);

/** Chega rápido e assenta devagar. */
export const assenta = (t: number) => 1 - Math.pow(1 - t, 3);

/** Passa um pouco do ponto e volta. */
export function passa(t: number, quanto = 1.5): number {
  const u = t - 1;
  return 1 + (quanto + 1) * u * u * u + quanto * u * u;
}

/** Sorteio repetível: a composição do campo é sempre a mesma. */
export function sorteio(semente: number): () => number {
  let a = semente;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
