/*
 * Esqueleto articulado dos personagens, adaptado do projeto page-buddy.
 *
 * MIT License
 *
 * Copyright (c) 2026 Lucas Oliveira
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

/**
 * The parts of a single texture, bent by bones instead of swapped as whole drawings.
 *
 * Every pose is a pure function of time and of the distance travelled, and the poses are
 * mixed by weight, so any move flows into any other. Lengths are in pixels of the drawing
 * (he is about 645 tall), x to the front, y down, and the ground under him is 0.
 */

import type { Bend, Box, CharacterConfig, Point } from "./config";

export type Mood = "smile" | "neutral" | "wink" | "surprised" | "thinking" | "sleeping";
export type Action =
  | "stand"
  | "sit"
  | "dangle"
  | "sleep"
  | "crouch"
  | "rise"
  | "reach"
  | "fall"
  | "held"
  | "dizzy"
  | "hang"
  | "mantle"
  | "wave"
  | "think"
  | "laugh"
  | "stretch"
  | "dance"
  | "hurt"
  | "out"
  | "tend"
  | "propose"
  | "moved"
  | "check";

/** CSS pixels per pixel of the drawing. */
export const UNIT = 0.228;
/** Height of his grip when hanging, in CSS pixels above his feet at size 1. */
export const GRIP = 535 * UNIT;
export const VIEW = { width: 1000, height: 900, x: 500, y: 790 };
export const CANVAS = {
  width: VIEW.width * UNIT,
  height: VIEW.height * UNIT,
  left: VIEW.x * UNIT,
  below: (VIEW.height - VIEW.y) * UNIT,
};

/* ------------------------------------------------------------------ poses */

const REST = {
  /** Whole body: offset, rotation around a pivot height, and how much the hips sink. */
  x: 0, y: 0, rot: 0, pivot: -193, sink: 0,
  lean: 0, twist: 0,
  /** Head: turn and nod move the face inside its outline, tilt rotates it. */
  turn: 0.25, nod: 0, tilt: 0,
  /** Near and far hand, from the shoulder: place, angle of the hand, side of the elbow. */
  ax: -8, ay: 143, aa: 0, ae: -1,
  bx: 12, by: 140, ba: 0, be: -1,
  /** Near and far foot, from under the hip: place, height of the sole, angle (heel up is positive). */
  cx: -16, cy: 0, ca: 0,
  dx: 20, dy: 0, da: 0,
  /** Far arm in front of the chest. */
  front: 0,
};
export type Pose = typeof REST;
const KEYS = Object.keys(REST) as (keyof Pose)[];

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const { sin, cos, abs, min, max, hypot, PI } = Math;
const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Remotion-style: where `v` is between two marks, eased, from 0 to 1. */
const span = (v: number, from: number, to: number) => smooth(clamp((v - from) / (to - from)));

const UPPER = 75;
const FORE = 70;
/** A hand placed by the angles of the arm: `swing` forward from hanging down, `flex` at the elbow. */
function arm(swing: number, flex: number): [number, number] {
  const a = swing * RAD;
  const b = (swing + flex) * RAD;
  return [UPPER * sin(a) + FORE * sin(b), UPPER * cos(a) + FORE * cos(b)];
}

type Gait = { reach: number; stance: number; lift: number; roll: number };
const WALK: Gait = { reach: 58, stance: 0.58, lift: 26, roll: 30 };
const RUN: Gait = { reach: 80, stance: 0.36, lift: 62, roll: 42 };
/** Distance covered by one full cycle: the planted foot moves back exactly as fast as he moves on. */
const STRIDE = { walk: (2 * WALK.reach) / WALK.stance, run: (2 * RUN.reach) / RUN.stance };

function foot(phase: number, g: Gait): [number, number, number] {
  const p = phase - Math.floor(phase);
  if (p < g.stance) {
    const q = p / g.stance;
    const angle = -16 * (1 - span(q, 0, 0.22)) + g.roll * span(q, 0.62, 1);
    return [g.reach * (1 - 2 * q), 0, angle];
  }
  const q = (p - g.stance) / (1 - g.stance);
  const angle = q < 0.45 ? g.roll * (1 + 0.5 * sin((q / 0.45) * PI)) * (1 - span(q, 0.12, 0.45) * 0.8) : mix(g.roll * 0.2, -16, span(q, 0.45, 1));
  return [mix(-g.reach, g.reach, mix(q, smooth(q), 0.7)), g.lift * sin(PI * q ** 0.8), angle];
}

function stride(phase: number, running: boolean): Partial<Pose> {
  const g = running ? RUN : WALK;
  const [cx, cy, ca] = foot(phase, g);
  const [dx, dy, da] = foot(phase + 0.5, g);
  const s = cos(phase * TAU);
  const lag = cos(phase * TAU - 0.5);
  const [ax, ay] = running ? arm(-40 * s - 12, 74 - 18 * lag) : arm(-23 * s - 2, 15 - 10 * lag);
  const [bx, by] = running ? arm(40 * s - 12, 74 + 18 * lag) : arm(21 * s + 1, 15 + 10 * lag);
  return {
    cx: cx - 4, cy, ca, dx: dx + 4, dy, da, ax, ay, bx, by,
    // Lowest as the heel lands, highest as one leg passes the other; a run leaves the ground instead.
    y: running ? -16 * (1 - cos(phase * TAU * 2 - 0.9)) : 0,
    sink: running ? 10 : -1 + 9 * cos(phase * TAU * 2 - 0.4),
    lean: running ? 13 : 3 + 1.2 * cos(phase * TAU * 2),
    twist: (running ? 9 : 6) * -s,
    tilt: (running ? 2 : 2.2) * cos(phase * TAU - 0.9),
    nod: 0.14 * cos(phase * TAU * 2 - 1.2),
    turn: 0.55,
  };
}

const onKnees = { ax: 62, ay: 104, aa: -10, bx: 66, by: 100, ba: -10 };
const inAir = { pivot: -330, turn: 0.2 };

/** `t` is the time since the action began, `now` the clock. */
const ACTIONS: Record<Action, (t: number, now: number) => Partial<Pose>> = {
  stand: (_, now) => {
    const breath = sin(now * 1.7);
    // Shifts his weight every now and then, and taps a foot when nothing happens.
    const shift = smooth(0.5 + 0.5 * sin(now * 0.37)) * 2 - 1;
    const tap = span(now % 13, 9, 9.2) * (1 - span(now % 13, 11.4, 11.6)) * max(0, sin(now * 9));
    const [ax, ay] = arm(-5 + shift * 2, 14 + breath * 2.5);
    const [bx, by] = arm(5 + shift * 2, 15 - breath * 2);
    return { x: shift * 5, sink: -7 + breath * 1.6, lean: breath * 0.5 - shift * 0.8, tilt: shift * 1.8, cx: -16 - shift * 5, dx: 20 - shift * 5, da: -15 * tap, ax, ay, bx, by };
  },
  sit: (_, now) => ({ ...onKnees, y: 8, sink: 160, lean: -5 + sin(now * 1.6) * 0.7, tilt: sin(now * 0.6) * 2, cx: 118, ca: -14 + 6 * sin(now * 2), dx: 92, da: -8 }),
  dangle: (_, now) => ({
    ...onKnees, ax: -34, ay: 126, sink: 168, lean: -3 + sin(now * 1.6), tilt: 3 * sin(now * 0.7),
    cx: 82 + 18 * sin(now * 2.6), cy: -88, ca: 10 * sin(now * 2.6 - 0.6), dx: 78 - 18 * sin(now * 2.6), dy: -88, da: -10 * sin(now * 2.6 - 0.6),
  }),
  sleep: (_, now) => ({ ...onKnees, y: 8, sink: 160 + 2 * sin(now * 1.1), lean: 3 + 2 * sin(now * 1.1), tilt: 9 + 2 * sin(now * 1.1 - 0.5), nod: 0.7, cx: 122, ca: -16, dx: 100, da: -12 }),
  crouch: () => ({ sink: 62, lean: 17, nod: -0.5, ax: -82, ay: 92, bx: -60, by: 108, cx: -12, dx: 22 }),
  rise: (t) => ({ ...inAir, lean: -3, nod: -0.6, ax: 30, ay: -122, ae: 0.6, bx: 62, by: 92 + t * 20, cx: -30, cy: 8, ca: 46, dx: 34, dy: 62, da: 24, sink: -4 }),
  // Legs out for the ground.
  reach: () => ({ ...inAir, lean: 4, nod: 0.6, ax: -80, ay: 34, ae: 1, bx: 92, by: 30, cx: -24, cy: 4, ca: 10, dx: 40, dy: 10, da: -12, sink: 6 }),
  fall: (_, now) => ({
    ...inAir, lean: 5, tilt: 4 * sin(now * 13), nod: 0.6,
    ax: -92 + 12 * sin(now * 21), ay: -66 + 38 * cos(now * 21), ae: 1, bx: 92 + 12 * cos(now * 19), by: -66 + 38 * sin(now * 19), be: -1,
    cx: -34 + 34 * sin(now * 15), cy: 26, ca: 26, dx: 34 - 34 * sin(now * 15), dy: 30, da: 14,
  }),
  held: (_, now) => ({
    // The hand holding him turns the whole body, so the pose only kicks.
    tilt: 3 * sin(now * 5),
    ax: -84, ay: 46 + 22 * sin(now * 9), ae: 1, bx: 88, by: 42 - 22 * sin(now * 9), be: -1,
    cx: 10 + 46 * sin(now * 8), cy: 18 + 16 * cos(now * 8), ca: 18, dx: 14 - 46 * sin(now * 8), dy: 18 - 16 * cos(now * 8), da: 18,
  }),
  dizzy: (_, now) => ({ sink: 46, lean: 9 + 4 * sin(now * 4), x: 8 * cos(now * 4), tilt: 10 * sin(now * 4 - 0.7), turn: 0.6 * cos(now * 4), ax: 40, ay: 118, bx: 60, by: 112, cx: -24, dx: 34 }),
  hang: (_, now) => ({
    pivot: -535, rot: 5 * sin(now * 2.2), ax: -40, ay: -150, ae: 1, bx: 44, by: -150, be: -1, nod: -0.25, tilt: 2 * sin(now * 2.2 + 1),
    cx: -10 + 22 * sin(now * 2.2 - 0.9), ca: 34, cy: -4, dx: 22 + 26 * sin(now * 2.2 - 1.2), da: 28, dy: 12,
  }),
  // The hands stay on the edge while the body goes past it, one knee first.
  mantle: (t) => {
    const p = clamp(t / 0.62);
    const press = min(138, -150 + 530 * smooth(p));
    const out = span(p, 0.1, 0.5);
    const knee = sin(PI * clamp((p - 0.25) / 0.75));
    return { lean: 20 * sin(PI * p), nod: -0.3, ax: mix(-40, -28, out), ay: press, ae: mix(1, -1, out), bx: mix(44, 36, out), by: press, be: mix(-1, -0.6, out), dx: 22 + 46 * knee, dy: 96 * knee, da: 10, cx: -18, cy: 10 * knee, ca: 34 * (1 - p) };
  },
  wave: (t, now) => {
    const up = span(t, 0, 0.25);
    return { ...ACTIONS.stand(t, now), lean: -3, tilt: 4, turn: 0.1, bx: 70 + 26 * sin(t * 11) * up, by: -112, be: -1, ba: 14 * sin(t * 11 - 0.7) };
  },
  think: (_, now) => ({ ...ACTIONS.stand(0, now), tilt: -5 + sin(now) * 1.5, nod: -0.5, bx: -26, by: -8 + 2 * sin(now * 4), be: 1, ba: 30, front: 1, ax: 34, ay: 88, aa: 20 }),
  laugh: (_, now) => ({ sink: 14 + 7 * abs(sin(now * 11)), lean: 11 + 3 * sin(now * 11), tilt: -5 + 4 * sin(now * 11 - 1), nod: -0.3, ax: 50, ay: 84, bx: 0, by: 92, be: 1, front: 1 }),
  stretch: (t, now) => {
    const up = span(t, 0, 0.6) * (1 - span(t, 1.8, 2.3));
    return { ...ACTIONS.stand(t, now), sink: -6 - 4 * up, lean: -8 * up, nod: -0.9 * up, ca: 18 * up, da: 18 * up, ax: mix(-8, -40, up), ay: mix(143, -158, up), ae: mix(-1, 1, up), bx: mix(12, 46, up), by: mix(140, -156, up), be: -1, tilt: 5 * sin(t * 3) * up };
  },
  dance: (t) => {
    const b = t * 7.4;
    const side = sin(b);
    return { x: 14 * side, sink: 20 + 14 * cos(b * 2), lean: -6 * side, tilt: 9 * side, twist: 8 * side, turn: 0.4 * side, ax: -40 - 30 * side, ay: 30 - 80 * max(0, side), ae: 1, bx: 50 - 30 * side, by: 30 - 80 * max(0, -side), be: -1, ca: 26 * max(0, side), da: 26 * max(0, -side), cx: -26, dx: 32 };
  },
  hurt: (_, now) => ({ ...onKnees, sink: 158, lean: -3 + 1.5 * sin(now * 2), tilt: -7 + 2 * sin(now * 2 - 0.5), nod: 0.3, cx: 118, ca: -14, dx: 92, da: -8, ax: -34, ay: 120, bx: 18, by: -92, be: -1, front: 1 }),
  out: (_, now) => ({ pivot: -300, rot: -90, y: 192, turn: 0.1, tilt: -5, lean: 0.6 * sin(now * 1.5), ax: 22, ay: 138, ae: -1, bx: -52, by: 96, be: -1, front: 1, cx: -30, ca: 12, dx: 34, da: 20 }),
  tend: (_, now) => ({ sink: 88, lean: 21 + sin(now * 2), nod: 0.5, tilt: 3, turn: 0.5, ax: 66, ay: 104, bx: 96 + 3 * sin(now * 3), by: 122, be: -1, cx: -62, ca: 52, dx: 48 }),
  propose: (_, now) => ({ sink: 88, lean: 3 + sin(now * 1.6), nod: -0.45, tilt: -4, turn: 0.55, ax: 44, ay: 84, bx: 112, by: 12 + 2 * sin(now * 2.2), be: -1, cx: -62, ca: 52, dx: 48 }),
  moved: (_, now) => ({ sink: -2 + 2 * sin(now * 5), lean: -4, tilt: 4 * sin(now * 2.4), nod: 0.3, turn: 0.4, ax: 26, ay: -66, ae: 1, bx: -16, by: -64, be: -1, front: 1 }),
  check: (_, now) => ({ sink: 84, lean: 12 + sin(now * 2), nod: 0.2, tilt: 4 + 2 * sin(now * 1.7), turn: 0.5, ax: 60, ay: 96, bx: 122, by: -14 + 5 * sin(now * 4), be: -1, cx: -62, ca: 52, dx: 48 }),
};

/** Actions done on his feet, which give way to the walk as soon as he moves. */
const GROUNDED = new Set<Action>(["stand", "wave", "think", "laugh", "stretch", "dance"]);

/* ------------------------------------------------------------------ movement */

export type Input = {
  action: Action;
  mood: Mood;
  facing: 1 | -1;
  talking: boolean;
  /** Where he looks, -1 to 1, in screen direction. */
  lookX: number;
  /** Position on screen, in CSS pixels at size 1. */
  x: number;
  y: number;
  /** No loose movement: used for the still picture of reduced motion. */
  calm: boolean;
};

type Spring = { v: number; s: number };
const spring = (): Spring => ({ v: 0, s: 0 });
function pull(it: Spring, to: number, stiff: number, damp: number, dt: number) {
  it.s += ((to - it.v) * stiff - it.s * damp) * dt;
  it.v += it.s * dt;
}

/** Keeps the state between frames and turns it into the pose to draw. */
export class Motion {
  pose: Pose = { ...REST };
  face = 1;
  /** Follow-through of the hair and the jacket. */
  hair = spring();
  hem = spring();
  blink = 0;
  mood: Mood = "smile";
  before: Mood = "smile";
  fade = 1;
  mouth = 0;

  private weights = new Map<Action, { w: number; since: number }>();
  private phase = 0;
  private vx = 0;
  private vy = 0;
  private run = 0;
  private x = NaN;
  private y = NaN;
  private swing = spring();
  private drag = spring();
  private lookX = spring();
  private nextBlink = 2;

  step(dt: number, now: number, input: Input) {
    if (Number.isNaN(this.x) || abs(input.x - this.x) > 260) [this.x, this.y] = [input.x, input.y];
    const dx = (input.x - this.x) / UNIT;
    const dy = (input.y - this.y) / UNIT;
    this.x = input.x;
    this.y = input.y;
    const before = this.vx;
    const ease = 1 - Math.exp(-dt * 16);
    this.vx += (dx / max(dt, 0.004) - this.vx) * ease;
    this.vy += (dy / max(dt, 0.004) - this.vy) * ease;
    const speed = abs(this.vx);

    if (!this.weights.size) this.weights.set(input.action, { w: 1, since: now });
    const current = this.weights.get(input.action);
    if (!current) this.weights.set(input.action, { w: 0, since: now });
    else if (current.w < 0.02) current.since = now;
    const quick = input.action === "crouch" || input.action === "mantle" || input.action === "rise" || input.action === "held" ? 22 : 12;
    for (const [action, it] of this.weights) {
      it.w += ((action === input.action ? 1 : 0) - it.w) * (1 - Math.exp(-dt * quick));
      if (it.w < 0.004 && action !== input.action) this.weights.delete(action);
    }

    // The phase comes from the distance, never from the clock.
    this.run += (clamp((speed - 760) / 500) - this.run) * (1 - Math.exp(-dt * 8));
    const facing = input.facing;
    this.phase += (dx * facing) / mix(STRIDE.walk, STRIDE.run, this.run);
    const moving = input.calm ? 0 : clamp((speed - 12) / 90);

    const pose: Pose = { ...REST };
    for (const key of KEYS) pose[key] = 0;
    let total = 0;
    const add = (part: Partial<Pose>, w: number) => {
      if (w <= 0) return;
      total += w;
      for (const key of KEYS) pose[key] += (part[key] ?? REST[key]) * w;
    };
    for (const [action, it] of this.weights) {
      const stride_ = GROUNDED.has(action) ? moving : 0;
      const part = ACTIONS[action](now - it.since, now);
      add(part, it.w * (1 - stride_));
      if (stride_ > 0) {
        add(stride(this.phase, false), it.w * stride_ * (1 - this.run));
        add(stride(this.phase, true), it.w * stride_ * this.run);
      }
    }
    for (const key of KEYS) pose[key] /= total;

    // Turns around through a narrow profile instead of flipping.
    this.face += clamp(facing - this.face, -dt * 11, dt * 11);

    if (!input.calm) {
      // Weight: he leans into a start and back from a stop, and loose things arrive late.
      const push = clamp(((this.vx - before) / max(dt, 0.004)) * 0.0022, -9, 9) * facing;
      pull(this.drag, push, 130, 15, dt);
      pose.lean += this.drag.v;
      const air = 1 - [...this.weights].reduce((sum, [a, it]) => sum + (GROUNDED.has(a) ? it.w : 0), 0);
      pull(this.swing, clamp(-this.vx * facing * 0.016, -38, 38) * air, 60, 7, dt);
      if (input.action === "hang") pose.rot += this.swing.v;
      pull(this.hair, clamp(-this.vx * facing * 0.012 - this.vy * 0.004, -11, 11), 170, 11, dt);
      pull(this.hem, clamp(-this.vx * facing * 0.016, -16, 16) - this.drag.v, 110, 9, dt);
    }

    const still = 1 - moving * 0.6;
    pull(this.lookX, input.lookX * facing * still, 70, 14, dt);
    pose.turn = clamp(pose.turn + this.lookX.v * 0.8, -1, 1);
    pose.nod = clamp(pose.nod, -1, 1);
    this.pose = pose;

    if (input.mood !== this.mood) {
      this.before = this.mood;
      this.mood = input.mood;
      this.fade = 0;
    }
    this.fade = min(1, this.fade + dt * 9);
    if (now > this.nextBlink + 0.16) this.nextBlink = now + (sin(now * 91) > 0.6 ? 0.25 : 2.2 + 2.4 * abs(sin(now * 37)));
    this.blink = now > this.nextBlink && !input.calm ? sin(clamp((now - this.nextBlink) / 0.16) * PI) : 0;
    const open = input.talking ? clamp(0.5 + 0.9 * sin(now * 19) * sin(now * 7.3 + 1)) : 0;
    this.mouth += (open - this.mouth) * (1 - Math.exp(-dt * 30));
  }
}

/* ------------------------------------------------------------------ drawing */

const GROUND: Point = [170, 655];

const VERTEX = `attribute vec2 p;attribute vec2 t;attribute vec2 c;varying vec2 u;varying vec2 k;
void main(){u=t;k=c;gl_Position=vec4(p.x/${(VIEW.width / 2).toFixed(1)},-p.y/${(VIEW.height / 2).toFixed(1)},0.,1.);}`;
const FRAGMENT = `precision mediump float;uniform sampler2D s;varying vec2 u;varying vec2 k;
void main(){vec4 c=texture2D(s,u);gl_FragColor=vec4(c.rgb*k.x,c.a)*k.y;}`;

function elbow(from: Point, to: Point, a: number, b: number, side: number): [Point, Point] {
  let dx = to[0] - from[0];
  let dy = to[1] - from[1];
  const full = hypot(dx, dy) || 1;
  const d = clamp(full, abs(a - b) + 4, (a + b) * 0.998);
  dx /= full;
  dy /= full;
  const along = (a * a - b * b + d * d) / (2 * d);
  const off = Math.sqrt(max(0, a * a - along * along)) * side;
  return [
    [from[0] + dx * along + dy * off, from[1] + dy * along - dx * off],
    [from[0] + dx * d, from[1] + dy * d],
  ];
}

/** Point and direction along two bones, rounded at the joint; runs past both ends in a straight line. */
function along([a, b, c]: Bend, s: number, r = 26): [number, number, number, number] {
  const l1 = hypot(b[0] - a[0], b[1] - a[1]);
  const l2 = hypot(c[0] - b[0], c[1] - b[1]);
  const ux = (b[0] - a[0]) / l1;
  const uy = (b[1] - a[1]) / l1;
  const wx = (c[0] - b[0]) / l2;
  const wy = (c[1] - b[1]) / l2;
  // 0..1 is the first bone, 1..2 the second.
  const d = s < 1 ? (s - 1) * l1 : (s - 1) * l2;
  if (d <= -r) return [b[0] + ux * d, b[1] + uy * d, ux, uy];
  if (d >= r) return [b[0] + wx * d, b[1] + wy * d, wx, wy];
  const q = (d + r) / (2 * r);
  const p0x = b[0] - ux * r;
  const p0y = b[1] - uy * r;
  const p2x = b[0] + wx * r;
  const p2y = b[1] + wy * r;
  const x = (1 - q) ** 2 * p0x + 2 * (1 - q) * q * b[0] + q * q * p2x;
  const y = (1 - q) ** 2 * p0y + 2 * (1 - q) * q * b[1] + q * q * p2y;
  const tx = mix(ux, wx, q);
  const ty = mix(uy, wy, q);
  const l = hypot(tx, ty) || 1;
  return [x, y, tx / l, ty / l];
}

/** Place, texture pixel and opacity of a corner of the mesh. */
type Corner = [number, number, number, number, number?];

export class Puppet {
  private gl: WebGLRenderingContext;
  private cfg: CharacterConfig;
  private data: number[] = [];
  private place: (x: number, y: number) => Point = (x, y) => [x, y];
  /** Where his raised hand and his forehead ended up, from the middle of the canvas. */
  hand: Point = [0, 0];
  brow: Point = [0, 0];
  neck: Point = [0, 0];
  cheek: Point = [0, 0];
  tip: Point = [0, 0];

  constructor(canvas: HTMLCanvasElement, config: CharacterConfig, image: HTMLImageElement) {
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error("WebGL indisponível");
    this.gl = gl;
    this.cfg = config;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("Falha ao criar o shader");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Falha ao montar o shader");
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    ["p", "t", "c"].forEach((name, i) => {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 24, i * 8);
    });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** A grid of `cols` by `rows` cells; `at` gives place, texture pixel and opacity of each corner. */
  private grid(cols: number, rows: number, shade: number, at: (u: number, v: number) => Corner) {
    const corner = (i: number, j: number) => {
      const [x, y, tx, ty, alpha = 1] = at(i / cols, j / rows);
      const [px, py] = this.place(x, y);
      this.data.push(px, py, tx / this.cfg.size[0], ty / this.cfg.size[1], shade, alpha);
    };
    for (let j = 0; j < rows; j += 1) {
      for (let i = 0; i < cols; i += 1) {
        corner(i, j);
        corner(i + 1, j);
        corner(i, j + 1);
        corner(i + 1, j);
        corner(i + 1, j + 1);
        corner(i, j + 1);
      }
    }
  }

  private limb(name: "arm" | "leg", to: Bend, shade: number, flip = 1) {
    const { bend, half, range } = this.cfg[name];
    const box = this.cfg.rect[name];
    const k = this.cfg.k;
    this.grid(1, 18, shade, (u, v) => {
      const s = mix(range[0], range[1], v);
      const n = u * 2 - 1;
      const a = along(bend, s, 26 * k);
      const b = along(to, s);
      const tx = clamp(a[0] - a[3] * n * half, box[0] - 2, box[0] + box[2] + 2);
      const ty = clamp(a[1] + a[2] * n * half, box[1] - 2, box[1] + box[3] + 2);
      return [b[0] - ((b[3] * n * half) / k) * flip, b[1] + ((b[2] * n * half) / k) * flip, tx, ty];
    });
  }

  private piece(name: "handN" | "handF" | "shoe" | "pelvis", to: Point, angle: number, shade: number, flip = 1) {
    const c = cos(angle);
    const s = sin(angle);
    const box = this.cfg.rect[name];
    const hinge = this.cfg[name];
    const k = this.cfg.k;
    this.grid(1, 1, shade, (u, v) => {
      const x = box[0] + box[2] * u;
      const y = box[1] + box[3] * v;
      const dx = ((x - hinge[0]) / k) * flip;
      const dy = (y - hinge[1]) / k;
      return [to[0] + dx * c - dy * s, to[1] + dx * s + dy * c, x, y];
    });
  }

  /** Gives the graphics memory back; the canvas cannot be used again. */
  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  draw(m: Motion) {
    const { gl } = this;
    const p = m.pose;
    const cfg = this.cfg;
    this.data = [];
    const [gx, gy] = GROUND;
    const spin = p.rot * RAD;
    const flat = abs(m.face) < 0.12 ? 0.12 * (m.face < 0 ? -1 : 1) : m.face;
    this.place = (x, y) => {
      const dx = x - gx;
      const dy = y - gy - p.pivot;
      const rx = dx * cos(spin) - dy * sin(spin) + p.x;
      const ry = dx * sin(spin) + dy * cos(spin) + p.pivot + p.y;
      return [rx * flat + VIEW.x - VIEW.width / 2, ry + VIEW.y - VIEW.height / 2];
    };

    // The trunk bends from the hips up, and the shoulders turn against them.
    const trunk = (x: number, y: number): Point => {
      const t = clamp((458 - y) / 200, -0.1, 1.25);
      const a = p.lean * RAD * (0.25 + 0.75 * clamp(t));
      const wide = clamp(1 - ((x - 165) / 95) ** 2, -0.2, 1);
      const px = x + p.twist * t * wide + m.hem.v * (1 - clamp(t)) ** 2 * 0.8;
      const dx = px - 168;
      const dy = y - 455;
      return [168 + dx * cos(a) - dy * sin(a), min(455 + p.sink + dx * sin(a) + dy * cos(a), p.sink > 90 && p.cy > -40 ? 650 : 9999)];
    };

    /** The torso, or the lining of the coat behind it. */
    const sheet = (r: Box) => {
      const [x0, y0, w, h] = cfg.torso;
      this.grid(8, 12, 1, (u, v) => [...trunk(x0 + w * u, y0 + h * v), r[0] + r[2] * u, r[1] + r[3] * v]);
    };

    const limbs = (near: boolean) => {
      const shade = near ? 1 : cfg.shade[0];
      const shoulder = trunk(cfg.shoulders[near ? 0 : 1][0] + p.twist * (near ? 1.2 : -1.2), cfg.shoulders[near ? 0 : 1][1]);
      const [hx, hy, ha, he] = near ? [p.ax, p.ay, p.aa, p.ae] : [p.bx, p.by, p.ba, p.be];
      // Drawn with short arms: they stretch a little to clear the head.
      const longer = clamp(hypot(hx, hy) / (UPPER + FORE), 1, 1.25);
      const [joint, wrist] = elbow(shoulder, [shoulder[0] + hx, shoulder[1] + hy], UPPER * longer, FORE * longer, he);
      return { shade, shoulder, joint, wrist, ha };
    };
    const arm_ = (near: boolean) => {
      const { shade, shoulder, joint, wrist, ha } = limbs(near);
      const end = along([shoulder, joint, wrist], 2);
      if (!near) this.hand = this.place(wrist[0] + end[2] * 32, wrist[1] + end[3] * 32);
      const angle = Math.atan2(end[3], end[2]);
      this.piece(near ? "handN" : "handF", wrist, angle - PI / 2 + ha * RAD, near ? 1 : 0.92, near ? 1 : -1);
      this.limb("arm", [shoulder, joint, wrist], shade, near ? 1 : -1);
    };
    const leg = (near: boolean) => {
      const shade = near ? 1 : cfg.shade[1];
      const hip: Point = [near ? 137 : 198, 462 + p.sink];
      const [fx, fy, fa] = near ? [p.cx, p.cy, p.ca] : [p.dx, p.dy, p.da];
      const a = fa * RAD;
      // The foot rolls over its toes or its heel.
      const { sole, toe, bones } = cfg;
      const rise_ = sole * cos(a) + (a > 0 ? toe : -15) * sin(a);
      const roll = a > 0 ? toe * (1 - cos(a)) + sole * sin(a) : sole * sin(a);
      const [knee, ankle] = elbow(hip, [hip[0] + fx + roll, gy - fy - rise_], bones[0], bones[1], 1);
      this.piece("shoe", ankle, a, near ? 1 : 0.86);
      return () => this.limb("leg", [hip, knee, ankle], shade);
    };

    if (p.front < 0.5) arm_(false);
    if (cfg.rect.back) sheet(cfg.rect.back);
    leg(false)();
    const near = leg(true);
    this.piece("pelvis", [168, 455 + p.sink], p.lean * RAD * 0.25, 1);
    near();
    sheet(cfg.rect.torso);
    this.head(m, trunk(172, 246), trunk(172, 226));
    if (p.front >= 0.5) arm_(false);
    arm_(true);

    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.data), gl.STREAM_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, this.data.length / 6);
  }

  private head(m: Motion, neck: Point, above: Point) {
    const p = m.pose;
    const angle = (p.lean * 0.35 + p.tilt) * RAD;
    const c = cos(angle);
    const s = sin(angle);
    const lift: Point = [(above[0] - neck[0]) * 0.1, 0];
    /** A point of the 178x242 head, moved as if the face were round. */
    const warp = (x: number, y: number): Point => {
      const u = (x - 89) / 89;
      const v = (y - 125) / 121;
      const round = max(0, 1 - u * u * 0.95) * max(0, 1 - v * v * 0.75);
      const wx = x + p.turn * (15 * round - 7 * max(0, u * Math.sign(p.turn || 1)) ** 2 * Math.sign(p.turn || 1));
      const wy = y + p.nod * 11 * round;
      const loose = max(0, -v) ** 2;
      const hx = wx - 89 + m.hair.v * loose;
      const hy = wy - 236;
      return [neck[0] + lift[0] + 5 + hx * c - hy * s, neck[1] + 4 + hx * s + hy * c];
    };
    this.brow = this.place(...warp(128, 62));
    this.tip = this.place(...warp(150, 62));
    this.cheek = this.place(...warp(48, 150));
    this.neck = this.place(neck[0], neck[1] + 22);
    const [hx0, hy0] = this.cfg.head;
    const k = this.cfg.k;
    const face = (mood: Mood | "blink") => this.cfg.rect[`h_${mood}`];
    const left = (r: Box) => hx0 + 89 - r[2] / k / 2;
    const whole = (mood: Mood | "blink", alpha: number) => {
      const r = face(mood);
      this.grid(10, 12, 1, (u, v) => [...warp(left(r) + (r[2] / k) * u, hy0 + (r[3] / k) * v), r[0] + r[2] * u, r[1] + r[3] * v, alpha]);
    };
    const patch = (mood: Mood, box: Box, edge: number, alpha: number) => {
      const r = face(mood);
      this.grid(8, 6, 1, (u, v) => {
        const x = box[0] + box[2] * u;
        const y = box[1] + box[3] * v;
        const inside = clamp(min(x - box[0], box[0] + box[2] - x, y - box[1], box[1] + box[3] - y) / edge);
        return [...warp(x, y), r[0] + (x - left(r)) * k, r[1] + (y - hy0) * k, inside * alpha];
      });
    };
    if (m.fade < 1) whole(m.before, 1);
    whole(m.mood, smooth(m.fade));
    // Talking flaps between a grin and a closed mouth, never the gaping one, which reads as shouting.
    if (m.mouth > 0.45 && (m.mood === "neutral" || m.mood === "smile")) patch(m.mood === "smile" ? "neutral" : "smile", this.cfg.mouth, 9, 1);
    if (m.blink > 0.4 && m.mood === "neutral") whole("blink", 1);
  }
}
