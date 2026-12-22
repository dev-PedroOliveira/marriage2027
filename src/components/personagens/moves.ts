import type { Actor } from "./actor";
import { clamp } from "./dom";
import type { Floor } from "./floors";
import type { Action } from "./rig";
import type { Stage } from "./stage";

/** Distância mínima entre o meio do personagem e a lateral da janela. */
const EDGE = 30;

export const smooth = (t: number) => t * t * (3 - 2 * t);

export function walk(actor: Actor, x: number, fast: boolean): Promise<void> {
  return new Promise((resolve) => {
    actor.fast = fast;
    actor.act("stand", actor.mood);
    actor.onArrive = resolve;
    actor.target = x;
  });
}

export function insideStage(stage: Stage, x: number): number {
  return clamp(x, EDGE, stage.width - EDGE);
}

/** Interrompe o que ele estiver fazendo e invalida a sequência em curso. */
export function release(actor: Actor) {
  actor.sleeping = "awake";
  actor.turn += 1;
  actor.jump = null;
  actor.target = null;
  actor.onArrive = null;
  actor.busy = false;
}

export function jumpTo(
  actor: Actor,
  x: number,
  floor: Floor,
  height: number,
  { below = 0, pose = "rise" }: { below?: number; pose?: Action } = {},
): Promise<void> {
  return new Promise((onLand) => {
    actor.target = null;
    if (Math.abs(x - actor.x) > 4) actor.facing = x > actor.x ? 1 : -1;
    actor.act(pose, actor.mood);
    actor.floor = null;
    actor.jump = {
      progress: 0,
      duration: clamp(
        0.38 + Math.abs(floor.y + below - actor.y) / 1500,
        0.45,
        0.85,
      ),
      fromX: actor.x,
      fromY: actor.y,
      toX: x,
      floor,
      below,
      height,
      onLand,
    };
  });
}

/** Avança o pulo; quem está em pé acompanha o piso, que pode se mexer. */
export function followFloor(actor: Actor, dt: number) {
  const { jump } = actor;
  if (!jump) {
    if (actor.floor && !actor.held && actor.action !== "fall") {
      actor.y = actor.floor.y + actor.hanging;
    }
    return;
  }
  jump.progress = Math.min(1, jump.progress + dt / jump.duration);
  const u = jump.progress;
  const landing = jump.floor.y + jump.below;
  actor.x = jump.fromX + (jump.toX - jump.fromX) * u;
  actor.y =
    jump.fromY + (landing - jump.fromY) * u - jump.height * 4 * u * (1 - u);
  if (u > 0.6 && !jump.below && actor.action === "rise") {
    actor.act("reach", actor.mood);
  }
  if (u >= 1) {
    actor.jump = null;
    actor.floor = jump.floor;
    actor.hanging = jump.below;
    jump.onLand();
  }
}
