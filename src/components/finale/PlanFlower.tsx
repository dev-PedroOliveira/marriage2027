import type { CSSProperties } from "react";
import styles from "./flower.module.css";

/** Onde cada flor começa no desenho: a azul, a mais clara e a clara. */
const TONES = [399, 0, 196];

/** Um cacho de hortênsia: sete em volta e uma no meio, na frente. */
const FLORETS = Array.from({ length: 8 }, (_, i) => {
  const radius = i < 7 ? 0.245 : 0;
  return {
    "--x": `${(Math.cos(i * 0.9) * radius).toFixed(3)}em`,
    "--y": `${(Math.sin(i * 0.9) * radius).toFixed(3)}em`,
    "--turn": `${i * 2}rad`,
    "--from": TONES[i % 3],
    // Do centro para fora
    "--wait": `${(7 - i) * 45}ms`,
  } as CSSProperties;
});

/** O botão de flor de um plano. Realizado, ele se abre na hortênsia da capa. */
export function PlanFlower({ open }: { open: boolean }) {
  return (
    <span aria-hidden data-open={open || undefined} className={styles.flower}>
      <span className={styles.bud} />
      {FLORETS.map((place, i) => (
        <span key={i} className={styles.floret} style={place} />
      ))}
    </span>
  );
}
