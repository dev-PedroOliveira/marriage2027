import { bentoLeft } from "./bento-place";
import type { Cast } from "./cast";
import { insideStage, release, walk } from "./moves";

const HEARTS_HEIGHT = 150;

/** Onde os três ficam quando a cena termina, a partir do meio do palco. */
const FINAL_SPOTS = { pedro: -85, luiza: 15, bento: 110 } as const;

/** Põe todos fora do palco, cada um do seu lado. */
function resetCast(cast: Cast) {
  const { stage, floors, pedro, luiza, bento } = cast;
  for (const actor of [pedro, luiza]) {
    release(actor);
    actor.floor = floors.line;
    actor.hanging = 0;
    actor.y = 0;
    actor.vx = actor.vy = 0;
    actor.lookAt = null;
    actor.act("stand");
  }
  pedro.x = -90;
  pedro.wounds = 0;
  luiza.x = stage.width + 90;
  bento.x = stage.width + 140;
  bento.target = bento.lookAt = null;
  bento.scratching = 0;
  cast.falls = 0;
  cast.round += 1;
  cast.ringOpen = cast.stethoscope = false;
}

/** O pedido, do primeiro passo à família reunida. */
export async function playProposal(cast: Cast) {
  const { stage, pedro, luiza, bento } = cast;
  // O meio é lido na hora: a janela pode mudar de tamanho durante a cena
  const spot = (offset: number) => stage.width / 2 + offset * stage.k;
  const inside = (offset: number) => insideStage(stage, spot(offset));
  const hearts = (count: number) =>
    stage.hearts(stage.width / 2, -HEARTS_HEIGHT * stage.scale, count);

  cast.phase = "proposal";
  resetCast(cast);
  luiza.bubble.hide();

  await Promise.all([
    walk(pedro, spot(-62), false),
    stage.sleep(0.5).then(() => walk(luiza, spot(62), false)),
  ]);
  pedro.facing = 1;
  luiza.facing = -1;
  await stage.sleep(0.3);
  luiza.say("Oi, amor!", 1.4);
  await stage.sleep(1.6);
  pedro.act("stand", "neutral");
  pedro.say("Preciso te perguntar uma coisa…", 2.2);
  await stage.sleep(2.4);
  luiza.act("stand", "thinking");
  luiza.say("O quê?", 1.2);
  await stage.sleep(1.3);

  pedro.act("propose", "neutral");
  await stage.sleep(0.55);
  cast.ringOpen = true;
  luiza.act("moved", "surprised");
  await stage.sleep(1.1);
  pedro.mood = "smile";
  pedro.say("Luiza, casa comigo?", 3);
  await stage.sleep(3.3);
  luiza.act("dance", "smile", 2.2);
  luiza.say("SIM! Mil vezes sim!", 2.6);
  hearts(10);
  await stage.sleep(2.3);

  cast.ringOpen = false;
  pedro.act("stand");
  luiza.act("stand");
  await stage.sleep(0.4);
  await Promise.all([
    walk(pedro, inside(-30), false),
    walk(luiza, inside(30), false),
  ]);
  pedro.facing = 1;
  luiza.facing = -1;
  hearts(6);
  await stage.sleep(1.5);

  // A esta altura ele já saiu do palco 1; se não, some de lá agora
  bentoLeft();
  bento.appear();
  bento.say("Au! Au! Au!", 1.6);
  await bento.runTo(spot(125));
  bento.lookAt = spot(0);
  await stage.sleep(0.3);
  pedro.facing = 1;
  pedro.act("laugh", "smile", 1.6);
  pedro.say("Agora sim: a família toda!", 2.4);
  luiza.act("laugh", "smile", 1.6);
  await stage.sleep(2.2);

  bento.lookAt = null;
  pedro.target = spot(FINAL_SPOTS.pedro);
  luiza.target = spot(FINAL_SPOTS.luiza);
  bento.target = spot(FINAL_SPOTS.bento);
  await stage.sleep(1);
}
