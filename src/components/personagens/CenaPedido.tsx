"use client";

import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./personagens.module.css";
import type { SceneOptions } from "./scene";
import { useScene } from "./useScene";

interface CenaPedidoProps {
  paused: boolean;
  /** Lugar de "Rever o pedido", na linha do álbum. */
  replaySlot: HTMLElement | null;
}

/** Palco 2, depois do capítulo do pedido. */
export function CenaPedido({ paused, replaySlot }: CenaPedidoProps) {
  const [free, setFree] = useState(false);
  const create = useCallback(async (host: HTMLElement, options: SceneOptions) => {
    const { createProposalScene } = await import("./cena-pedido");
    return createProposalScene(host, { ...options, onFree: setFree });
  }, []);
  const { hostRef, sceneRef, shown, still } = useScene({ create, paused });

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
              // Com o álbum aberto, a cena está longe daqui
              hostRef.current?.scrollIntoView({ block: "nearest" });
            }}
            className={`cursor-pointer py-1.5 text-sm text-accent-strong underline underline-offset-4 ${free ? "" : "invisible"}`}
          >
            Rever o pedido
          </button>,
          replaySlot,
        )}
    </>
  );
}
