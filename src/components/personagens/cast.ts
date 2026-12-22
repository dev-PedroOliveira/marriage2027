import type { Actor } from "./actor";
import type { Bento } from "./bento";
import type { Floors } from "./floors";
import type { Stage } from "./stage";

/**
 * waiting: antes da cena; proposal: o pedido; free: soltos no palco;
 * rescue: a Luiza socorrendo, quando ninguém pode ser puxado.
 */
export type Phase = "waiting" | "proposal" | "free" | "rescue";

/** O elenco do palco 2 e o que as partes da cena compartilham. */
export interface Cast {
  readonly stage: Stage;
  readonly floors: Floors;
  readonly pedro: Actor;
  readonly luiza: Actor;
  readonly bento: Bento;
  phase: Phase;
  /** Quedas fortes desde a última vez que ele foi curado. */
  falls: number;
  /** Muda quando algo interrompe a reação a uma queda. */
  round: number;
  ringOpen: boolean;
  stethoscope: boolean;
}
