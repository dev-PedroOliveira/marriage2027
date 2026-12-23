import { Actor } from "./actor";
import { Bento, ScratchButton } from "./bento";
import { callBento } from "./bento-place";
import type { Cast } from "./cast";
import { TEXTURES } from "./config";
import { appendHidden, loadImage } from "./dom";
import { PedroHandle } from "./drag";
import { Floors } from "./floors";
import { fly } from "./flight";
import styles from "./personagens.module.css";
import { playProposal } from "./proposal";
import { reactToFall } from "./rescue";
import type { Scene, SceneOptions } from "./scene";
import { Stage } from "./stage";
import { StageLife } from "./stage-life";

const RING =
  '<svg width="26" height="30" viewBox="0 0 26 30"><path d="M4 12 6 2h14l2 10z" fill="#27487a" stroke="#14243f" stroke-width="1.5"/><rect x="2" y="17" width="22" height="11" rx="2" fill="#2f5792" stroke="#14243f" stroke-width="1.5"/><ellipse cx="13" cy="15" rx="5" ry="4" fill="none" stroke="#e2b23c" stroke-width="2.2"/><path d="m13 6 3.4 3-3.4 4-3.4-4z" fill="#dff4ff" stroke="#6fa6c9"/></svg>';
const STETHOSCOPE = `<svg class="${styles.stethoscope}" aria-hidden="true"><path fill="none" stroke="#3f5878" stroke-width="3" stroke-linecap="round"/><circle r="6" fill="#c9d3df" stroke="#33465f" stroke-width="2"/></svg>`;

/** Distância de cada um até o meio, parados, para quem pede menos movimento. */
const STILL_DISTANCE = 40;

export interface ProposalScene extends Scene {
  replay: () => void;
}

interface ProposalOptions extends SceneOptions {
  /** O pedido terminou (true) ou recomeçou (false). */
  onFree: (free: boolean) => void;
}

/** Palco 2: o pedido e, depois dele, os três soltos no palco. */
export async function createProposalScene(
  host: HTMLElement,
  { still, onFail, onFree }: ProposalOptions,
): Promise<ProposalScene> {
  const [pedroTexture, luizaTexture] = await Promise.all([
    loadImage(TEXTURES.pedro),
    loadImage(TEXTURES.luiza),
    loadImage(TEXTURES.bento),
  ]);

  let onFrame: (dt: number, now: number, elapsed: number) => void = () => {};
  let play: () => void = () => {};
  let runsOffscreen = () => false;
  const moving: { x: number; target: number | null; lookAt: number | null }[] = [];
  const stage = new Stage(host, {
    still,
    onStart: () => play(),
    onResize: (move) => {
      for (const it of moving) {
        it.x = move(it.x);
        if (it.target !== null) it.target = move(it.target);
        if (it.lookAt !== null) it.lookAt = move(it.lookAt);
      }
    },
    onFrame: (dt, now, elapsed) => onFrame(dt, now, elapsed),
    runsOffscreen: () => runsOffscreen(),
  });
  const actors: Actor[] = [];
  const floors = new Floors(stage);
  const destroy = () => {
    stage.destroy();
    floors.destroy();
    for (const actor of actors) actor.dispose();
  };

  try {
    const shared = { floor: floors.line, onContextLost: onFail };
    const pedro = new Actor(stage, {
      ...shared, name: "pedro", texture: pedroTexture, x: -90, layer: 3,
    });
    actors.push(pedro);
    const luiza = new Actor(stage, {
      ...shared, name: "luiza", texture: luizaTexture, x: stage.width + 90, layer: 2,
    });
    actors.push(luiza);
    const bento = new Bento(stage, stage.width + 140);
    const cast: Cast = {
      stage, floors, pedro, luiza, bento,
      phase: "waiting",
      falls: 0,
      round: 0,
      ringOpen: false,
      stethoscope: false,
    };

    if (still) {
      onFrame = (dt, now) => {
        pedro.x = stage.width / 2 - STILL_DISTANCE * stage.k;
        luiza.x = stage.width / 2 + STILL_DISTANCE * stage.k;
        for (const actor of actors) actor.step(dt, now, true);
      };
      return { setPaused: () => {}, replay: () => {}, destroy };
    }

    moving.push(pedro, luiza, bento);
    const life = new StageLife(cast);
    const drawProps = createProps(cast);
    const scratch = new ScratchButton(
      stage, bento, () => cast.phase === "free", () => life.calmBento(),
    );
    const handle = new PedroHandle(cast);
    /** O pedido já terminou. */
    let roaming = false;

    const setFree = (free: boolean) => {
      roaming = free;
      if (free) cast.phase = "free";
      onFree(free);
    };
    const start = async () => {
      setFree(false);
      callBento();
      await playProposal(cast);
      setFree(true);
    };

    // Fora da tela, só até quem subiu voltar para a linha
    runsOffscreen = () => roaming && !life.isSettled;
    play = () => void start();
    onFrame = (dt, now, elapsed) => {
      floors.update();
      for (const actor of [pedro, luiza]) {
        fly(cast, actor, dt, (floor) => void reactToFall(cast, floor));
      }
      if (roaming) life.step(dt, elapsed);
      luiza.bubbleLift = liftOver(pedro, luiza);
      pedro.step(dt, now);
      luiza.step(dt, now);
      bento.bubbleSide = bubbleSide(cast);
      bento.step(dt);
      scratch.step(false);
      handle.step(dt);
      drawProps();
    };

    return {
      setPaused: (paused) => stage.setPaused(paused),
      replay: () => {
        const ready =
          cast.phase === "free" && pedro.action !== "fall" && !pedro.held;
        if (ready) void start();
      },
      destroy,
    };
  } catch (error) {
    destroy();
    throw error;
  }
}

/** Quanto o balão de cima sobe para os dois não se cobrirem. */
function liftOver(below: Actor, above: Actor): number {
  const { bubble } = below;
  if (!bubble.visible || !above.bubble.visible) return 0;
  const left = bubble.leftFor(below.speech[0]);
  const otherLeft = above.bubble.leftFor(above.speech[0]);
  const apart =
    otherLeft > left + bubble.width || left > otherLeft + above.bubble.width;
  // Um no chão e o outro em cima de uma foto: cada balão na sua altura
  const lower = above.speech[1] - above.bubble.height > below.speech[1];
  if (apart || lower) return 0;
  return Math.max(0, above.speech[1] - below.speech[1] + bubble.height + 4);
}

/** O balão do Bento foge de quem estiver mais perto. */
function bubbleSide({ stage, pedro, luiza, bento }: Cast): -1 | 0 | 1 {
  const toLuiza = Math.abs(luiza.x - bento.x);
  const toPedro = Math.abs(pedro.x - bento.x);
  const nearest = toLuiza < toPedro ? luiza : pedro;
  if (Math.min(toLuiza, toPedro) >= 130 * stage.k) return 0;
  return bento.x < nearest.x ? -1 : 1;
}

/** A caixinha da aliança e o estetoscópio, presos às mãos. */
function createProps(cast: Cast): () => void {
  const { stage, pedro, luiza } = cast;
  const ring = appendHidden(stage.root, "div", styles.ring, RING);
  stage.root.insertAdjacentHTML("beforeend", STETHOSCOPE);
  const stethoscope = stage.root.lastElementChild as SVGSVGElement;
  const [tube, chest] = stethoscope.children;

  return () => {
    const { k } = stage;
    ring.style.display = cast.ringOpen ? "block" : "none";
    if (cast.ringOpen) {
      const [x, y] = pedro.hand;
      ring.style.transform = `translate(${x - 13 + pedro.facing * 4}px,${y - 24}px) scale(${k})`;
    }
    stethoscope.style.display = cast.stethoscope ? "block" : "none";
    if (cast.stethoscope) {
      const [nx, ny] = luiza.neck;
      const [hx, hy] = luiza.hand;
      tube.setAttribute(
        "d",
        `M${nx},${ny} C${nx},${ny + 55 * k} ${hx - luiza.facing * 25},${hy + 22} ${hx},${hy}`,
      );
      chest.setAttribute("cx", String(hx));
      chest.setAttribute("cy", String(hy));
    }
  };
}
