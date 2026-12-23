"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./personagens.module.css";
import type { SceneOptions } from "./scene";
import { useScene } from "./useScene";

interface CenaPedidoProps {
  paused: boolean;
  /** Lugar de "Rever o pedido", ao lado da época. */
  replaySlot: HTMLElement | null;
  /** O pedido está acontecendo. Precisa ser estável. */
  onProposal: (running: boolean) => void;
}

/** Palco 2, depois do capítulo do pedido. */
export function CenaPedido({ paused, replaySlot, onProposal }: CenaPedidoProps) {
  const [free, setFree] = useState(false);
  const create = useCallback(async (host: HTMLElement, options: SceneOptions) => {
    const { createProposalScene } = await import("./cena-pedido");
    return createProposalScene(host, {
      ...options,
      onFree: (done) => {
        setFree(done);
        onProposal(!done);
      },
    });
  }, [onProposal]);
  const { hostRef, sceneRef, shown, still } = useScene({ create, paused });

  // A cena falhou ou saiu no meio do pedido
  useEffect(() => {
    if (!shown) onProposal(false);
    return () => onProposal(false);
  }, [shown, onProposal]);

  if (!shown) return null;
  return (
    <>
      <div ref={hostRef} className={styles.stage} />
      {!still &&
        replaySlot &&
        createPortal(
          // O lugar fica guardado desde o começo: nada se mexe quando ele aparece
          <button
            type="button"
            onClick={() => {
              sceneRef.current?.replay();
              // Em janela baixa, a cena pode estar fora da tela
              hostRef.current?.scrollIntoView({ block: "nearest" });
            }}
            className={`-my-3 cursor-pointer py-3 text-sm text-accent-strong underline underline-offset-4 ${free ? "" : "invisible"}`}
          >
            Rever o pedido
          </button>,
          replaySlot,
        )}
    </>
  );
}
