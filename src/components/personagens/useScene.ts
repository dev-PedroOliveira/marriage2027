"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { isUnlocked, subscribeUnlock } from "../PrivacyGate";
import type { Scene, SceneOptions } from "./scene";

const LOAD_MARGIN = "800px 0px";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeMotion(callback: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

const prefersStill = () => window.matchMedia(REDUCED_MOTION).matches;
const onServer = () => false;

interface SceneSetup<S extends Scene> {
  /** Baixa o código da cena e a monta no palco. */
  create: (host: HTMLElement, options: SceneOptions) => Promise<S>;
  paused: boolean;
}

interface SceneHandle<S extends Scene> {
  hostRef: RefObject<HTMLDivElement | null>;
  sceneRef: RefObject<S | null>;
  /** Falso quando a cena não pôde abrir. */
  shown: boolean;
  still: boolean;
}

/**
 * Liga um palco à página: espera a tela de entrada abrir e o palco se aproximar,
 * só então carrega a cena, e a desmonta por completo na saída.
 * `create` precisa ser estável (fora do componente ou memorizado).
 */
export function useScene<S extends Scene>({
  create,
  paused,
}: SceneSetup<S>): SceneHandle<S> {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<S | null>(null);
  const pausedRef = useRef(paused);
  const unlocked = useSyncExternalStore(subscribeUnlock, isUnlocked, onServer);
  const still = useSyncExternalStore(subscribeMotion, prefersStill, onServer);
  const [failed, setFailed] = useState(false);
  const shown = !failed;

  useEffect(() => {
    pausedRef.current = paused;
    sceneRef.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !unlocked || !shown) return;
    let active = true;
    const fail = () => {
      if (active) setFailed(true);
    };
    const load = async () => {
      try {
        const scene = await create(host, { still, onFail: fail });
        if (!active) {
          scene.destroy();
          return;
        }
        sceneRef.current = scene;
        scene.setPaused(pausedRef.current);
      } catch {
        fail();
      }
    };

    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        void load();
      },
      { rootMargin: LOAD_MARGIN },
    );
    nearby.observe(host);
    return () => {
      active = false;
      nearby.disconnect();
      sceneRef.current?.destroy();
      sceneRef.current = null;
    };
  }, [create, shown, still, unlocked]);

  return { hostRef, sceneRef, shown, still };
}
