"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./Petals.module.css";

/** No celular, menos. */
const count = () => (window.innerWidth < 600 ? 5 : 9);
const between = (min: number, max: number) => min + Math.random() * (max - min);

interface Petal {
  id: number;
  kind: number;
  style: CSSProperties;
}

/** Cada pétala em uma faixa de altura, para não irem todas juntas. */
function blow(): Petal[] {
  return Array.from({ length: count() }, (_, i) => {
    const band = ((i * 0.618) % 1) * 78 + 6;
    return {
      id: i,
      kind: i % 3,
      style: {
        top: `${band + between(-5, 5)}%`,
        "--size": `${between(1.6, 2.7).toFixed(2)}rem`,
        "--fall": `${between(4, 15).toFixed(1)}svh`,
        "--turn": `${between(200, 420).toFixed(0)}deg`,
        "--tilt": `${between(0, 360).toFixed(0)}deg`,
        animationDuration: `${between(4.6, 6.6).toFixed(2)}s`,
        animationDelay: `${(i * 0.17 + between(0, 0.25)).toFixed(2)}s`,
      } as CSSProperties,
    };
  });
}

/**
 * Entre um capítulo e outro, pétalas da capa atravessam a tela com o vento,
 * por trás das fotos e do texto. Uma vez a cada passagem.
 */
export function Petals() {
  const ref = useRef<HTMLDivElement>(null);
  const [petals, setPetals] = useState<Petal[]>([]);
  const flying = useRef(0);

  useEffect(() => {
    const border = ref.current;
    if (!border) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Quem ainda está no ar termina a viagem
        if (!entry.isIntersecting || flying.current > 0) return;
        const next = blow();
        flying.current = next.length;
        setPetals(next);
      },
      { rootMargin: "-25% 0px -25% 0px" },
    );
    observer.observe(border);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} aria-hidden className={styles.border}>
      {petals.length > 0 && (
        <div
          className={styles.wind}
          onAnimationEnd={(event) => {
            if (!(event.target instanceof Element)) return;
            if (!event.target.hasAttribute("data-petal")) return;
            flying.current -= 1;
            if (flying.current === 0) setPetals([]);
          }}
        >
          {petals.map(({ id, kind, style }) => (
            <span key={id} data-petal={kind} className={styles.petal} style={style} />
          ))}
        </div>
      )}
    </div>
  );
}
