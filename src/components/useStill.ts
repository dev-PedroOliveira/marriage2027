import { useSyncExternalStore } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribe(callback: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

const prefersStill = () => window.matchMedia(REDUCED_MOTION).matches;
const onServer = () => false;

/** A pessoa pediu movimento reduzido. Falso no servidor e na primeira montagem. */
export const useStill = (): boolean =>
  useSyncExternalStore(subscribe, prefersStill, onServer);
