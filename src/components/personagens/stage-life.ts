import type { Actor } from "./actor";
import type { Cast } from "./cast";
import { clamp, pick } from "./dom";
import type { Floor } from "./floors";
import { followFloor, insideStage, jumpTo, release, smooth, walk } from "./moves";
import { GRIP, type Action, type Mood } from "./rig";

/** Segundos sem ninguém mexer até aprontarem, chamarem e dormirem. */
const PLAY_AFTER = 20;
const CALL_AFTER = 30;
const SLEEP_AFTER = 40;
const SECOND_CALL = 4;
const MANTLE_SECONDS = 0.62;

type Gesture = [Action, Mood, number];
const QUIET_GESTURES: Gesture[] = [
  ["wave", "smile", 1.8],
  ["think", "thinking", 2.4],
];
const LIVELY_GESTURES: Gesture[] = [
  ["wave", "smile", 2],
  ["think", "thinking", 2.4],
  ["stretch", "wink", 2.3],
  ["dance", "smile", 3],
];
const ACTIVITY_EVENTS = [
  "scroll",
  "pointermove",
  "pointerdown",
  "keydown",
  "wheel",
  "touchmove",
];

/** Depois do pedido, os três moram no palco: brincam, sobem nas fotos e dormem. */
export class StageLife {
  private idle = 0;
  private calls = 0;
  private bentoPatience = 3;

  constructor(private readonly cast: Cast) {
    for (const type of ACTIVITY_EVENTS) {
      window.addEventListener(type, () => this.wake(), {
        passive: true,
        signal: cast.stage.signal,
      });
    }
  }

  /** O Bento fica quieto um tempo depois da coçadinha. */
  calmBento() {
    this.bentoPatience = 5;
  }

  /** Todos na linha do palco, sem nada por terminar. */
  get isSettled(): boolean {
    const { phase, floors } = this.cast;
    return (
      phase === "free" &&
      this.actors.every((actor) => actor.floor === floors.line && !actor.busy)
    );
  }

  step(dt: number, elapsed: number) {
    const { floors, phase, stage } = this.cast;
    const free = phase === "free";
    this.stopStaring();
    const before = this.idle;
    if (free && stage.visible) this.passIdleTime(elapsed, dt);
    else this.idle = this.calls = 0;
    for (const actor of this.actors) {
      if (this.idle < PLAY_AFTER) actor.patience ??= 5;
      else if (before < PLAY_AFTER) actor.patience = Math.random() * 1.2;
      followFloor(actor, dt);
      if (!free) continue;
      const floorGone = actor.floor && !floors.exists(actor.floor);
      if (!stage.visible || floorGone) this.bringDown(actor);
      else this.actOnWhim(actor, dt);
    }
    if (free) this.moveBento(dt);
  }

  /** A Luiza e o Bento olham para o Pedro só enquanto algo acontece com ele. */
  private stopStaring() {
    const { phase, pedro, luiza, bento } = this.cast;
    if (phase === "free" && pedro.action === "stand") {
      luiza.lookAt = bento.lookAt = null;
    }
  }

  private get actors(): [Actor, Actor] {
    return [this.cast.pedro, this.cast.luiza];
  }

  private other(actor: Actor): Actor {
    const { pedro, luiza } = this.cast;
    return actor === pedro ? luiza : pedro;
  }

  /* ------------------------------------------------------ tempo parado */

  private wake() {
    const sleepers = this.actors.filter(({ sleeping }) => sleeping !== "awake");
    // Quem subiu por conta própria desce; quem foi posto lá em cima pode ficar
    const wasPlaying = this.idle >= PLAY_AFTER;
    this.idle = this.calls = 0;
    if (this.cast.phase !== "free") return;
    if (wasPlaying) for (const actor of this.actors) this.bringDown(actor);
    for (const actor of sleepers) {
      actor.sleeping = "awake";
      actor.bubble.hide();
      if (actor.action === "sit" || actor.action === "sleep") actor.act("stand");
    }
    if (sleepers.length === 0) return;
    this.cast.pedro.say("Opa! Acordei, acordei!", 1.8);
    this.cast.bento.hush();
  }

  private passIdleTime(elapsed: number, dt: number) {
    const { pedro, luiza } = this.cast;
    this.idle += Math.min(elapsed, 0.25);
    if (this.idle >= CALL_AFTER && this.calls === 0) {
      this.calls = 1;
      this.call(pedro, "E aí, tá aí?");
    }
    if (this.idle >= CALL_AFTER + SECOND_CALL && this.calls === 1) {
      this.calls = 2;
      this.call(luiza, "Oi? Tá aí?");
    }
    if (this.idle < SLEEP_AFTER) return;
    for (const actor of this.actors) this.fallAsleep(actor, dt);
  }

  private call(actor: Actor, line: string) {
    actor.say(line, 2.6);
    if (actor.action === "stand" && !actor.busy) actor.act("wave", "smile", 2.6);
  }

  private fallAsleep(actor: Actor, dt: number) {
    const occupied =
      actor.busy || actor.jump || actor.held || actor.target !== null;
    if (occupied || actor.sleeping === "asleep") return;
    if (actor.floor !== this.cast.floors.line) {
      this.bringDown(actor);
      return;
    }
    if (actor.sleeping === "sitting") {
      actor.sleepIn -= dt;
      if (actor.sleepIn > 0) return;
      actor.sleeping = "asleep";
      actor.act("sleep", "sleeping");
      actor.say("zzz…", 3);
      return;
    }
    if (actor.action === "fall" || this.goesBeside(actor)) return;
    actor.sleeping = "sitting";
    actor.sleepIn = 1.6;
    actor.act("sit", "neutral");
  }

  /** Vai sentar ao lado do outro, se ele já sentou e houver lugar. */
  private goesBeside(actor: Actor): boolean {
    const { stage, floors } = this.cast;
    const { k } = stage;
    const other = this.other(actor);
    if (other.sleeping === "awake") return false;
    const distance = Math.abs(other.x - actor.x);
    if (distance >= 62 * k && distance <= 110 * k) return false;
    const right = floors.line.right - 20 * k;
    let side = actor.x < other.x ? -1 : 1;
    const beside = other.x + side * 85 * k;
    if (beside < 20 * k || beside > right) side = -side;
    const x = clamp(other.x + side * 85 * k, 20 * k, right);
    if (Math.abs(x - actor.x) <= 4) return false;
    actor.fast = false;
    actor.target = x;
    return true;
  }

  /* ---------------------------------------------------------- vontades */

  private actOnWhim(actor: Actor, dt: number) {
    const occupied =
      actor.busy ||
      actor.held ||
      actor.jump ||
      actor.action !== "stand" ||
      actor.target !== null ||
      actor.bubble.visible;
    if (this.idle >= CALL_AFTER || occupied) return;
    actor.patience = (actor.patience ?? 2) - dt;
    if (actor.patience > 0) return;
    actor.patience = 1 + Math.random() * 2;
    actor.mood = "smile";
    if (this.idle < PLAY_AFTER) {
      actor.patience = 7 + Math.random() * 6;
      actor.act(...pick(QUIET_GESTURES));
      return;
    }

    const { floors } = this.cast;
    const targets = floors.ledges.filter(
      (floor) =>
        floors.canClimb(floor) &&
        floor !== actor.floor &&
        Math.abs(floor.y - actor.y) > 60,
    );
    const chance = Math.random();
    if (actor.floor !== floors.line && chance < 0.4) {
      void this.climbDown(actor);
    } else if (targets.length > 0 && chance < 0.72) {
      void this.climbUp(actor, pick(targets));
    } else if (chance < 0.86) this.stroll(actor);
    else actor.act(...pick(LIVELY_GESTURES));
  }

  private stroll(actor: Actor) {
    const { stage, floors } = this.cast;
    const { k } = stage;
    const other = this.other(actor);
    const floor = actor.floor ?? floors.line;
    const x = clamp(
      actor.x + (Math.random() * 2 - 1) * 220 * k,
      floor.left + 36 * k,
      floor.right - 36 * k,
    );
    if (Math.abs(x - other.x) < 60 * k && other.y === actor.y) return;
    actor.fast = false;
    actor.target = x;
  }

  /** Pula, se pendura na borda, sobe e às vezes senta nela. */
  private async climbUp(actor: Actor, floor: Floor) {
    const { stage } = this.cast;
    const { k } = stage;
    const { turn } = actor;
    const interrupted = () => turn !== actor.turn;
    const other = this.other(actor);
    const taken = (x: number) => {
      const near = other.jump?.toX ?? other.x;
      const there = other.floor === floor || other.jump?.floor === floor;
      return there && Math.abs(near - x) < 75 * k;
    };
    const corner = (side: number) =>
      side > 0 ? floor.left + 34 * k : floor.right - 34 * k;
    let side: 1 | -1 = actor.x < (floor.left + floor.right) / 2 ? 1 : -1;
    if (taken(corner(side))) side = side === 1 ? -1 : 1;
    const x = corner(side);

    actor.busy = true;
    if (actor.floor === this.cast.floors.line) {
      await walk(actor, insideStage(stage, x - side * 20 * k), false);
      if (interrupted()) return;
    }
    actor.facing = side;
    actor.act("crouch", actor.mood);
    await stage.sleep(0.22);
    if (interrupted()) return;

    const grip = GRIP * stage.scale;
    await jumpTo(actor, x, floor, 26 * k, { below: grip });
    if (interrupted()) return;
    actor.act("hang", "surprised");
    await stage.sleep(0.9 + Math.random() * 0.8);
    if (interrupted()) return;
    actor.act("mantle", "neutral");
    const start = stage.clock;
    while (stage.clock - start < MANTLE_SECONDS) {
      const done = Math.min(1, (stage.clock - start) / MANTLE_SECONDS);
      actor.hanging = grip * (1 - smooth(done));
      await stage.sleep(0.001);
      if (interrupted()) return;
    }
    actor.hanging = 0;
    actor.act("stand");
    await stage.sleep(0.4);
    if (interrupted()) return;
    if (Math.random() < 0.6) {
      actor.act("dangle");
      await stage.sleep(2 + Math.random() * 1.5);
      if (interrupted()) return;
      actor.act("stand");
    }
    actor.busy = false;
  }

  private async climbDown(actor: Actor) {
    const { turn } = actor;
    actor.busy = true;
    actor.act("crouch", actor.mood);
    await this.cast.stage.sleep(0.2);
    if (turn === actor.turn) this.bringDown(actor);
  }

  /** Volta já para a linha, largando o que estiver fazendo lá em cima. */
  private bringDown(actor: Actor) {
    const { stage, floors } = this.cast;
    const { line } = floors;
    const { k, width } = stage;
    if (actor.held || actor.action === "fall" || actor.jump?.floor === line) return;
    if (actor.floor === line) {
      if (!actor.busy) return;
      release(actor);
      actor.act("stand", actor.mood);
      return;
    }
    release(actor);
    actor.hanging = 0;
    const side = actor.x < width / 2 ? 1 : -1;
    const x = clamp(actor.x + side * 70 * k, 40, width - 40);
    void jumpTo(actor, x, line, 34 * k).then(() =>
      actor.act("crouch", "smile", 0.22),
    );
  }

  private moveBento(dt: number) {
    const { stage, bento, pedro, luiza } = this.cast;
    const { k, width } = stage;
    if (bento.scratching > 0) return;
    this.bentoPatience -= dt;
    if (this.bentoPatience >= 0) return;
    this.bentoPatience = 2.5 + Math.random() * 3;
    // Fica do lado de fora do casal; sozinha, a Luiza tem ele do lado do meio
    const sameFloor = luiza.floor === pedro.floor;
    const together = Math.abs(luiza.x - pedro.x) <= 190 * k && sameFloor;
    const side = together
      ? luiza.x < pedro.x ? -1 : 1
      : luiza.x < width / 2 ? 1 : -1;
    let x = luiza.x + side * 85 * k;
    if (x < 40 || x > width - 40) {
      x = (sameFloor ? pedro : luiza).x - side * 85 * k;
    }
    if (Math.abs(x - bento.x) <= 60 * k) return;
    bento.fast = false;
    bento.target = clamp(x, 45, width - 45);
  }
}
