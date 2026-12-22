import type { Cast } from "./cast";
import { clamp } from "./dom";
import type { Floor } from "./floors";
import { insideStage, jumpTo, release, walk } from "./moves";

/** Uma queda forte: na 1ª ele levanta sozinho; na 2ª e na 3ª a Luiza socorre. */
export async function reactToFall(cast: Cast, floor: Floor) {
  const { pedro, stage } = cast;
  cast.falls += 1;
  cast.round += 1;
  pedro.vx = pedro.vy = 0;
  if (cast.falls === 1) return getUpDizzy(cast);

  const { luiza, bento } = cast;
  const { k } = stage;
  /** Lado em que há mais espaço: é por ali que a Luiza chega. */
  const side = pedro.x < stage.width / 2 ? 1 : -1;
  const lying = cast.falls > 2;
  const room = (lying ? 118 : 55) * k;

  cast.phase = "rescue";
  bento.scratching = 0;
  release(luiza);
  release(pedro);
  pedro.x = clamp(pedro.x, floor.left + room, floor.right - room);
  pedro.facing = side;
  luiza.lookAt = bento.lookAt = pedro.x;

  await (lying ? reviveFromLove(cast, side) : treatScratch(cast, side));

  await stage.sleep(0.6);
  luiza.lookAt = bento.lookAt = null;
  luiza.fast = bento.fast = false;
  const spot = pedro.x + side * 95 * k;
  luiza.target = clamp(spot, floor.left + 36 * k, floor.right - 36 * k);
  bento.target = clamp(luiza.target + side * 85 * k, 40, stage.width - 40);
  cast.phase = "free";
}

async function getUpDizzy(cast: Cast) {
  const { stage, pedro, luiza, bento } = cast;
  const { round } = cast;
  pedro.act("dizzy", "thinking", 1.9);
  pedro.say("Opa… tá tudo girando!");
  luiza.lookAt = bento.lookAt = pedro.x;
  bento.say("Au!");
  await stage.sleep(1.9);
  if (round !== cast.round) return;
  pedro.act("stand");
  pedro.say("Tô inteiro! Pode vir!");
  luiza.act("laugh", "smile", 1.8);
}

async function treatScratch(cast: Cast, side: 1 | -1) {
  const { stage, pedro, luiza, bento } = cast;
  const { k, scale } = stage;
  pedro.wounds = 1;
  pedro.act("hurt", "thinking");
  pedro.say("Ai, ai, ai…");
  luiza.mood = "surprised";
  luiza.say("Amor!", 1.2);
  bento.fast = true;
  bento.target = clamp(pedro.x - side * 85 * k, 35, stage.width - 35);
  bento.say("Au! Au!");
  await stage.sleep(0.5);
  await runToPedro(cast, pedro.x + side * 78 * k);

  luiza.facing = side === 1 ? -1 : 1;
  luiza.act("check", "thinking");
  luiza.say("Machucou? Deixa eu ver…", 2.2);
  await stage.sleep(2.5);
  pedro.say("Foi só um arranhão…", 2);
  await stage.sleep(2.2);
  luiza.mood = "smile";
  luiza.say("Um beijinho e tá de alta!", 2.2);
  stage.hearts(pedro.x + side * 20, pedro.y - 110 * scale, 4);
  await stage.sleep(1.3);
  pedro.act("hurt", "smile");
  await stage.sleep(1.3);
  pedro.act("stand");
  luiza.act("stand");
  await stage.sleep(0.5);
  pedro.say("Melhor médica do mundo.", 2);
}

async function reviveFromLove(cast: Cast, side: 1 | -1) {
  const { stage, pedro, luiza, bento } = cast;
  const { k, scale } = stage;
  pedro.wounds = 2;
  pedro.act("out", "sleeping");
  luiza.mood = "surprised";
  luiza.say("PEDRO?!", 1.4);
  bento.fast = true;
  bento.target = clamp(pedro.x - side * 150 * k, 35, stage.width - 35);
  bento.say("Au! Au! Au!", 1.8);
  await stage.sleep(0.7);
  await runToPedro(cast, pedro.x + side * 52 * k);

  luiza.facing = side === 1 ? -1 : 1;
  luiza.act("tend", "surprised");
  luiza.say("Fala comigo, amor!", 1.9);
  await stage.sleep(2.1);
  cast.stethoscope = true;
  luiza.mood = "thinking";
  luiza.say("Deixa eu ouvir o coração…", 2.2);
  await stage.sleep(2.5);
  pedro.say("tum… tum… tum…", 1.8);
  await stage.sleep(2);
  luiza.mood = "neutral";
  luiza.say("É grave. Ele morreu de amor.", 2.8);
  await stage.sleep(3);
  pedro.mood = "wink";
  pedro.say("Só um beijo me salva…", 2.2);
  await stage.sleep(2.4);
  cast.stethoscope = false;
  luiza.mood = "smile";
  luiza.say("Bobo! ♥", 1.6);
  stage.hearts(pedro.x - side * 60 * k, pedro.y - 60 * scale, 8);
  await stage.sleep(1.5);

  pedro.wounds = 0;
  pedro.act("stand");
  luiza.act("stand");
  await stage.sleep(0.7);
  pedro.say("Curado! Pode jogar de novo.", 2.4);
  bento.say("Au!");
  cast.falls = 0;
}

/** A Luiza corre até ele, pulando se estiverem em alturas diferentes. */
async function runToPedro({ stage, pedro, luiza }: Cast, x: number) {
  const goal = insideStage(stage, x);
  const sameFloor =
    Math.abs(luiza.y - pedro.y) <= 4 && luiza.floor === pedro.floor;
  if (sameFloor || !pedro.floor) return walk(luiza, goal, true);
  luiza.hanging = 0;
  await jumpTo(luiza, goal, pedro.floor, 40 * stage.k);
  luiza.act("crouch", "surprised");
  await stage.sleep(0.15);
  luiza.act("stand", "surprised");
}
