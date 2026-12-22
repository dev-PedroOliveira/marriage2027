import type { Actor } from "./actor";
import type { Cast } from "./cast";
import { clamp } from "./dom";
import { HEADER, type Floor } from "./floors";

const GRAVITY = 2400;
const WALL = 45;
/** Acima disso, a queda conta. */
const HARD_FALL = 520;
const HARD_THROW = 500;

/** Queda e arremesso; `onHardFall` recebe o piso em que ele se machucou. */
export function fly(
  cast: Cast,
  actor: Actor,
  dt: number,
  onHardFall: (floor: Floor) => void,
) {
  if (actor.action !== "fall") return;
  const { stage, floors } = cast;
  const fromX = actor.x;
  const fromY = actor.y;
  actor.vy += GRAVITY * dt;
  actor.x += actor.vx * dt;
  actor.y += actor.vy * dt;
  if (actor.x < WALL || actor.x > stage.width - WALL) {
    actor.vx *= -0.6;
    actor.x = clamp(actor.x, WALL, stage.width - WALL);
  }
  bounceOffPhotos(cast, actor, fromX);
  if (actor.vy <= 0) return;

  const floor = floorBelow(cast, actor, fromY);
  if (!floor) return;

  const hard = actor.vy > HARD_FALL || Math.abs(actor.vx) > HARD_THROW;
  if (hard && floor !== floors.line && !floors.isWide(floor)) {
    // Não cabe o socorro ali: quica e cai para o piso de baixo
    const outward = actor.x < (floor.left + floor.right) / 2 ? -120 : 120;
    actor.y = floor.y;
    actor.vy *= -0.32;
    actor.vx = (actor.vx || 120) * 0.8 + outward;
    if (Math.abs(actor.vy) < 120) actor.y = floor.y + 2;
    return;
  }

  actor.y = floor.y;
  actor.floor = floor;
  actor.hanging = 0;
  if (hard) {
    onHardFall(floor);
    return;
  }
  actor.vx = actor.vy = 0;
  actor.act("crouch", "smile", 0.25);
}

function bounceOffPhotos({ stage, floors }: Cast, actor: Actor, fromX: number) {
  if (Math.abs(actor.vx) <= 250) return;
  const middle = actor.y - 60 * stage.scale;
  const half = 26 * stage.scale;
  for (const { y, bottom, left, right } of floors.ledges) {
    if (bottom - y <= 90 || middle <= y + 10 || middle >= bottom) continue;
    const hitLeft = fromX + half <= left && actor.x + half > left;
    const hitRight = fromX - half >= right && actor.x - half < right;
    if (!hitLeft && !hitRight) continue;
    actor.x = hitLeft ? left - half : right + half;
    actor.vx *= -0.55;
    return;
  }
}

function floorBelow(
  { stage, floors }: Cast,
  actor: Actor,
  fromY: number,
): Floor | undefined {
  return [...floors.ledges, floors.line]
    .filter(
      (floor) =>
        (floor === floors.line ||
          floor.y + stage.groundTop > HEADER + 150 * stage.scale) &&
        fromY <= floor.y + 1 &&
        actor.y >= floor.y &&
        actor.x > floor.left - 8 &&
        actor.x < floor.right + 8,
    )
    .sort((a, b) => a.y - b.y)[0];
}
