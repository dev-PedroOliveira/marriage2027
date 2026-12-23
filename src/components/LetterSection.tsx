"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { NEW_YEAR_LETTER } from "@/data/couple";
import styles from "./LetterSection.module.css";
import { VoiceNotePlayer } from "./VoiceNotePlayer";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** A carta chega fechada em um envelope. */
export function LetterSection() {
  const { title, dateLabel, paragraphs, signature, audioSrc } = NEW_YEAR_LETTER;
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const letterRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const letter = letterRef.current;
    if (!open || !letter) return;
    letter.focus({ preventScroll: true });
    // Se o começo da carta ficou atrás do menu, volta até ele
    if (letter.getBoundingClientRect().top < 64) letter.scrollIntoView();
  }, [open]);

  return (
    <section id="carta" aria-label="Carta" className={styles.section}>
      <div aria-hidden className={styles.lace} />
      <div className={styles.stack} data-open={open || undefined}>
        <AnimatePresence initial={false}>
          {!open && (
            <motion.button
              key="envelope"
              type="button"
              aria-expanded={false}
              onClick={() => setOpen(true)}
              exit={reduced ? undefined : { y: 140, opacity: 0 }}
              transition={{ duration: 0.6, ease: "easeIn" }}
              className={styles.envelope}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- recorte pequeno, já no tamanho certo */}
              <img
                src="/convite/envelope.webp"
                alt=""
                width={672}
                height={478}
                loading="lazy"
              />
              <span>Toque para abrir</span>
            </motion.button>
          )}
        </AnimatePresence>
        {open && (
          <motion.article
            ref={letterRef}
            tabIndex={-1}
            aria-labelledby="titulo-carta"
            initial={reduced ? false : { y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.3, ease: EASE }}
            className={styles.paper}
          >
            <header className="text-center">
              <p className="text-sm text-accent-strong">{dateLabel}</p>
              <h2 id="titulo-carta">{title}</h2>
            </header>

            {/* O player só aparece quando houver um áudio de verdade */}
            {audioSrc && (
              <div className="mt-8">
                <VoiceNotePlayer audioSrc={audioSrc} />
              </div>
            )}

            <div className={styles.paragraphs}>
              {paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <p className={styles.signature}>{signature}</p>
          </motion.article>
        )}
      </div>
    </section>
  );
}
