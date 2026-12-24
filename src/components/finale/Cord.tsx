import type { CSSProperties } from "react";
import styles from "./line.module.css";

/** Um fio de ponta a ponta da janela, com a barriga no meio. Medidas em pixels. */
export interface CordShape {
  width: number;
  /** Altura das pontas. */
  top: number;
  sag: number;
  lights: number;
}

export const cordAt = ({ width, top, sag }: CordShape, x: number) =>
  top + 4 * sag * (x / width) * (1 - x / width);

interface CordProps {
  cord: CordShape;
  /** Onde estão os prendedores: ali não vai lâmpada. */
  pegs: number[];
  /** Em qual fileira de cartas, e quantas lâmpadas já acenderam antes. */
  row: number;
  before: number;
}

export function Cord({ cord, pegs, row, before }: CordProps) {
  const { width, top, sag, lights } = cord;
  const halo = `halo-${row}`;
  const glass = `vidro-${row}`;
  return (
    <svg aria-hidden className={styles.cord} style={{ width, gridRow: row }}>
      <defs>
        <radialGradient id={halo}>
          <stop offset="0" stopColor="#ffe6a6" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="#ffedc4" stopOpacity="0.4" />
          <stop offset="1" stopColor="#fff3d8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={glass} x2="0" y2="1">
          <stop offset="0" stopColor="#f3cd84" />
          <stop offset="1" stopColor="#ffe9b5" />
        </linearGradient>
      </defs>
      <path
        d={`M0 ${top}Q${width / 2} ${top + 2 * sag} ${width} ${top}`}
        fill="none"
        stroke="#7f93a6"
      />
      {Array.from({ length: lights }, (_, i) => {
        const x = ((i + 0.5) * width) / lights;
        if (pegs.some((peg) => Math.abs(peg - x) < 11)) return null;
        return (
          <g
            key={i}
            transform={`translate(${x.toFixed(1)} ${cordAt(cord, x).toFixed(1)})`}
            className={styles.light}
            style={{ "--n": before + i } as CSSProperties}
          >
            <circle cy="6.5" r="15" fill={`url(#${halo})`} />
            <path d="M-1.6 0h3.2v2.6h-3.2z" fill="#7f93a6" />
            <path
              d="M-1.7 2.6C-4.3 5.6-3 10.6 0 10.6S4.3 5.6 1.7 2.6Z"
              fill={`url(#${glass})`}
            />
          </g>
        );
      })}
    </svg>
  );
}

/** Prendedor de madeira: segura o fio em cima e a carta embaixo. */
export function Peg() {
  return (
    <svg viewBox="0 0 9 30" aria-hidden className={styles.peg}>
      <path
        d="M1.2 1.2Q1.3.4 2 .4h1.9v29.2H2.6Q2 29.6 1.9 29L.9 14Z"
        fill="#dbbf93"
      />
      <path d="M7.8 1.2Q7.7.4 7 .4H5.1v29.2h1.3q.6 0 .7-.6l1-15Z" fill="#c9a673" />
      <path d="M.8 11.4h7.4" stroke="#9aa3ad" strokeWidth="1.1" />
    </svg>
  );
}
