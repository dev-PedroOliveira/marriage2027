"use client";

import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type RefObject,
} from "react";
import { INITIAL_TIME_CAPSULES, type TimeCapsule } from "@/data/couple";
import {
  dayOfDate,
  formatDay,
  getOpened,
  getServerOpened,
  markOpened,
  subscribeOpened,
  subscribeToday,
  today as readToday,
} from "@/lib/letters";
import { useArrival } from "../useArrival";
import { useStill } from "../useStill";
import { CardEngine } from "./card/engine";
import type { CardText } from "./card/text";
import { Cord, cordAt, Peg, type CordShape } from "./Cord";
import { LetterSheet } from "./LetterSheet";
import styles from "./line.module.css";

/** Do fio até o alto do envelope. */
const HANG = 5;
/** Das luzes acesas até a primeira carta mostrar que vira. */
const HINT_AFTER = 1500;

export function LetterLine() {
  const today = useSyncExternalStore(subscribeToday, readToday, () => null);
  const opened = useSyncExternalStore(subscribeOpened, getOpened, getServerOpened);
  const still = useStill();
  const { ref, arrived } = useArrival<HTMLDivElement>("0px 0px -20% 0px");
  const { cords, drops } = useCords(ref);
  const [preview, setPreview] = useState(false);
  const [reading, setReading] = useState<TimeCapsule | null>(null);

  const cards = useMemo(
    () =>
      INITIAL_TIME_CAPSULES.map(({ id, title, purpose, unlockDateIso }): CardText => {
        const free = preview || (today !== null && today >= dayOfDate(unlockDateIso));
        const read = opened.includes(id);
        const invite = read ? "Ler de novo" : "Abrir a carta";
        return {
          title,
          purpose,
          free,
          notice: free && !read,
          status: free ? invite : `Abre em ${formatDay(unlockDateIso)}`,
        };
      }),
    [opened, preview, today],
  );

  const open = (index: number) => {
    const letter = INITIAL_TIME_CAPSULES[index];
    setReading(letter);
    // Na prévia do Pedro, a carta não fica marcada antes da hora
    if (readToday() >= dayOfDate(letter.unlockDateIso)) markOpened(letter.id);
  };

  const layer = useCards({
    host: ref,
    cards,
    drops,
    still,
    lit: arrived,
    paused: reading !== null,
    onOpen: open,
  });

  return (
    <section id="2027" aria-labelledby="titulo-2027" className={styles.section}>
      <header className={styles.heading}>
        <h2 id="titulo-2027">2027, o nosso ano</h2>
        <p>
          Quatro cartas guardadas para os nossos dias. Vire cada uma e, quando
          chegar a data, é só abrir.
        </p>
      </header>

      <div ref={ref} data-lit={arrived || still || undefined} className={styles.letters}>
        {cords.map(({ cord, pegs }, i) => (
          <Cord key={i} cord={cord} pegs={pegs} row={i + 1} before={i * cord.lights} />
        ))}
        <div ref={layer} aria-hidden className={styles.layer} />
        {cards.map(({ title, purpose, status }, i) => (
          <button
            key={INITIAL_TIME_CAPSULES[i].id}
            type="button"
            aria-label={`${title.join(" ")}, ${purpose.join(" ")}. ${status}.`}
            className={styles.letter}
            style={drops[i] ? ({ "--y": `${drops[i]}px` } as CSSProperties) : undefined}
          >
            <span data-shadow className={styles.shadow} />
            <span className={styles.flat}>
              <span data-sheet className={styles.sheet} />
            </span>
            <Peg />
          </button>
        ))}
      </div>

      {/* Só no computador do Pedro: em produção, abriria as surpresas antes da hora */}
      {process.env.NODE_ENV === "development" && (
        <button
          type="button"
          onClick={() => setPreview((on) => !on)}
          aria-pressed={preview}
          className={styles.preview}
        >
          {preview ? "Sair da prévia" : "Prévia do Pedro"}
        </button>
      )}

      {reading && <LetterSheet letter={reading} onClose={() => setReading(null)} />}
    </section>
  );
}

interface CardsOptions {
  host: RefObject<HTMLElement | null>;
  cards: CardText[];
  drops: number[];
  still: boolean;
  lit: boolean;
  paused: boolean;
  onOpen: (index: number) => void;
}

/** Desenha e gira as cartas. Devolve onde o canvas delas entra. */
function useCards({ host, cards, drops, still, lit, paused, onOpen }: CardsOptions) {
  const layer = useRef<HTMLDivElement>(null);
  const engine = useRef<CardEngine | null>(null);
  const open = useEffectEvent(onOpen);

  useEffect(() => {
    if (!host.current || !layer.current) return;
    const parts = [...host.current.querySelectorAll("button")].map((button) => ({
      button,
      shadow: button.querySelector<HTMLElement>("[data-shadow]")!,
      sheet: button.querySelector<HTMLElement>("[data-sheet]")!,
    }));
    const created = new CardEngine(host.current, {
      layer: layer.current,
      parts,
      still,
      onOpen: (index) => open(index),
    });
    engine.current = created;
    return () => {
      engine.current = null;
      created.destroy();
    };
  }, [host, still]);

  // `drops` muda o lugar das cartas; `still` troca o motor por outro, ainda sem textos
  useEffect(() => engine.current?.update(cards), [cards, drops, still]);
  useEffect(() => engine.current?.setPaused(paused), [paused, still]);

  useEffect(() => {
    if (!lit || still) return;
    const timer = window.setTimeout(() => engine.current?.hint(), HINT_AFTER);
    return () => window.clearTimeout(timer);
  }, [lit, still]);

  return layer;
}

interface Hanging {
  cords: { cord: CordShape; pegs: number[] }[];
  /** Onde cada envelope começa. */
  drops: number[];
}

/** Um fio com as quatro cartas; no celular, dois fios com duas em cada. */
function useCords(ref: RefObject<HTMLElement | null>): Hanging {
  const [hanging, setHanging] = useState<Hanging>({ cords: [], drops: [] });

  useEffect(() => {
    const line = ref.current;
    if (!line) return;
    const phone = window.matchMedia("(max-width: 767px)");
    const measure = () => {
      const width = document.documentElement.clientWidth;
      const pegs = [...line.querySelectorAll<HTMLElement>("button")].map((letter) => {
        const box = letter.getBoundingClientRect();
        return box.left + box.width / 2;
      });
      const cord: CordShape = phone.matches
        ? { width, top: 4, sag: 9, lights: 9 }
        : { width, top: 4, sag: Math.min(40, width * 0.021), lights: Math.round(width / 52) };
      const rows = phone.matches ? [pegs.slice(0, 2), pegs.slice(2)] : [pegs];
      setHanging({
        cords: rows.map((row) => ({ cord, pegs: row })),
        // No celular as duas do fio ficam na mesma altura
        drops: pegs.map((x) => (phone.matches ? 17 : cordAt(cord, x) + HANG)),
      });
    };
    const resized = new ResizeObserver(measure);
    resized.observe(line);
    resized.observe(document.documentElement);
    return () => resized.disconnect();
  }, [ref]);

  return hanging;
}
