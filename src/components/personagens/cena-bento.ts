import { Bento, ScratchButton } from "./bento";
import { TEXTURES } from "./config";
import { loadImage } from "./dom";
import type { Scene, SceneOptions } from "./scene";
import { Stage } from "./stage";

export interface BentoScene extends Scene {
  /** Ele vai embora: correndo, se estiver à vista. */
  leave: (onGone: () => void) => void;
}

/** Palco 1: o Bento chega correndo e convida para coçar as costas dele. */
export async function createBentoScene(
  host: HTMLElement,
  { still }: SceneOptions,
): Promise<BentoScene> {
  await loadImage(TEXTURES.bento);
  let ready = false;
  let leaving = false;

  const stage: Stage = new Stage(host, {
    still,
    onStart: () => void arrive(),
    onResize: (move) => {
      bento.x = move(bento.x);
      if (bento.target !== null) bento.target = move(bento.target);
    },
    onFrame: (dt) => {
      if (still) bento.x = stage.width / 2;
      bento.step(dt);
      button?.step(ready);
    },
    runsOffscreen: () => leaving,
  });
  const offstage = () => stage.width + 110;
  const bento = new Bento(stage, still ? stage.width / 2 : offstage());
  const button = still ? null : new ScratchButton(stage, bento, () => ready);
  bento.appear();

  async function arrive() {
    if (leaving) return;
    bento.say("Au! Au!", 1.6);
    await bento.runTo(stage.width / 2);
    await stage.sleep(0.6);
    ready = !leaving;
  }

  return {
    setPaused: (paused) => stage.setPaused(paused),
    leave: (onGone) => {
      if (!stage.visible) {
        onGone();
        return;
      }
      leaving = true;
      ready = false;
      bento.scratching = 0;
      void bento.runTo(offstage()).then(onGone);
    },
    destroy: () => stage.destroy(),
  };
}
