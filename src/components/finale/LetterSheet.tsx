"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { TimeCapsule } from "@/data/couple";
import { askBreeze } from "../petals/breeze";
import styles from "./sheet.module.css";

/** A mensagem em uma folha no centro da janela. */
export function LetterSheet({ letter, onClose }: { letter: TimeCapsule; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => askBreeze("stop"), []);

  // <dialog> nativo: prende o foco, fecha com Esc e devolve o foco à carta
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const { documentElement: root, body } = document;
    // Sem a barra de rolagem, o lugar dela continua reservado: nada se mexe atrás
    root.style.scrollbarGutter = "stable";
    body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      root.style.scrollbarGutter = "";
      body.style.overflow = "";
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="titulo-da-carta"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={styles.dialog}
    >
      <article className={styles.sheet}>
        <h3 id="titulo-da-carta">{letter.title.join(" ")}</h3>
        <p>{letter.message}</p>
        <button type="button" onClick={onClose}>
          Fechar
        </button>
      </article>
    </dialog>
  );
}
