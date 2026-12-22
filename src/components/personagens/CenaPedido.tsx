"use client";

import { useCallback, useState } from "react";
import styles from "./personagens.module.css";
import type { SceneOptions } from "./scene";
import { useScene } from "./useScene";

/** Palco 2, depois do capítulo do pedido. */
export function CenaPedido({ paused }: { paused: boolean }) {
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
      {!still && (
        <div
          className={`px-5 text-center text-sm text-text-secondary ${free ? "" : "invisible"}`}
        >
          <p>
            Agora pode: puxe o Pedro e solte, ou coça as costas do Bento.
          </p>
          <button
            type="button"
            onClick={() => sceneRef.current?.replay()}
            className="mt-2 cursor-pointer py-2 text-accent-strong underline underline-offset-4"
          >
            Rever o pedido
          </button>
        </div>
      )}
    </>
  );
}
