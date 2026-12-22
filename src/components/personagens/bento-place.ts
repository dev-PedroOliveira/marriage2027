/**
 * O Bento é um só: começa no palco 1 e, quando o pedido começa, sai dele para
 * sempre (nesta visita). Só depois disso pode aparecer no palco 2.
 */
export type BentoPlace = "first-stage" | "leaving" | "gone";

let place: BentoPlace = "first-stage";
const listeners = new Set<() => void>();

export const bentoPlace = (): BentoPlace => place;

export function subscribeBento(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function moveTo(next: BentoPlace) {
  if (place === next) return;
  place = next;
  listeners.forEach((listener) => listener());
}

/** O pedido começou: ele deixa o palco 1. */
export function callBento() {
  if (place === "first-stage") moveTo("leaving");
}

/** Não há mais Bento no palco 1. */
export function bentoLeft() {
  moveTo("gone");
}
