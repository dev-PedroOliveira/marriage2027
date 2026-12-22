"use client";

import { useEffect, useSyncExternalStore } from "react";
import { bentoLeft, bentoPlace, subscribeBento } from "./bento-place";
import styles from "./personagens.module.css";
import type { SceneOptions } from "./scene";
import { useScene } from "./useScene";

const create = async (host: HTMLElement, options: SceneOptions) => {
  const { createBentoScene } = await import("./cena-bento");
  return createBentoScene(host, options);
};

interface CenaBentoProps {
  paused: boolean;
}

/** Palco 1, depois do capítulo do Bento. */
export function CenaBento({ paused }: CenaBentoProps) {
  const place = useSyncExternalStore(
    subscribeBento,
    bentoPlace,
    () => "first-stage" as const,
  );
  if (place !== "gone") {
    return <BentoStage paused={paused} leaving={place === "leaving"} />;
  }
  return (
    <div className={`${styles.stage} flex items-end justify-center px-5 pb-17`}>
      <p className="text-center font-serif text-xl text-text-secondary italic">
        O Bento saiu correndo. Ele está lá no pedido.
      </p>
    </div>
  );
}

function BentoStage({ paused, leaving }: CenaBentoProps & { leaving: boolean }) {
  const { hostRef, sceneRef, shown } = useScene({ create, paused });

  useEffect(() => {
    if (!leaving) return;
    if (sceneRef.current) sceneRef.current.leave(bentoLeft);
    else bentoLeft();
  }, [leaving, sceneRef]);

  if (!shown) return null;
  return <div ref={hostRef} className={styles.stage} />;
}
