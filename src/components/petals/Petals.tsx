"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { isUnlocked, subscribeUnlock } from "../PrivacyGate";
import { useStill } from "../useStill";
import { PetalFlight } from "./flight";
import styles from "./petals.module.css";

/** Pétalas das hortênsias passando pelo site inteiro, por trás de tudo. */
export function Petals() {
  const unlocked = useSyncExternalStore(subscribeUnlock, isUnlocked, () => false);
  const still = useStill();
  const ref = useRef<HTMLCanvasElement>(null);
  const flies = unlocked && !still;

  useEffect(() => {
    const canvas = ref.current;
    if (!flies || !canvas) return;
    let flight: PetalFlight | null = null;
    let gone = false;
    const atlas = new Image();
    atlas.src = "/convite/flores.webp";
    atlas
      .decode()
      .then(() => {
        if (!gone) flight = new PetalFlight(canvas, atlas);
      })
      .catch(() => {}); // Sem o desenho, o site fica sem as pétalas
    return () => {
      gone = true;
      flight?.destroy();
    };
  }, [flies]);

  return flies ? <canvas ref={ref} aria-hidden className={styles.petals} /> : null;
}
