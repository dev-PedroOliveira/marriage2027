import { Bubble } from "./bubble";
import type { CharacterName, Point } from "./config";
import { appendHidden, clamp } from "./dom";
import type { Floor } from "./floors";
import { MEASURES } from "./measures";
import styles from "./personagens.module.css";
import { CANVAS, Motion, Puppet, UNIT, VIEW, type Action, type Mood } from "./rig";
import type { Stage } from "./stage";

const PIXEL_RATIO = 2;
const BANDAGE =
  '<svg width="30" height="14" viewBox="0 0 30 14"><rect x="1" y="1" width="28" height="12" rx="6" fill="#eebf94" stroke="#8a5a3c" stroke-width="1.3"/><rect x="10" y="1.6" width="10" height="10.8" fill="#fbe3c9"/><g fill="#a87350"><circle cx="13" cy="5" r=".9"/><circle cx="17" cy="5" r=".9"/><circle cx="13" cy="9" r=".9"/><circle cx="17" cy="9" r=".9"/></g></svg>';

/** Um pulo em andamento, de onde ele saiu até um piso. */
export interface Jump {
  progress: number;
  duration: number;
  fromX: number;
  fromY: number;
  toX: number;
  floor: Floor;
  /** Quanto abaixo da borda ele termina: quem se pendura fica com os pés no ar. */
  below: number;
  height: number;
  onLand: () => void;
}

interface ActorOptions {
  name: CharacterName;
  texture: HTMLImageElement;
  x: number;
  layer: number;
  floor: Floor;
  onContextLost: () => void;
}

/** Pedro ou Luiza: o esqueleto, o balão e os band-aids. */
export class Actor {
  x: number;
  /** Altura dos pés em relação à linha do chão (para baixo é positivo). */
  y = 0;
  vx = 0;
  vy = 0;
  action: Action = "stand";
  mood: Mood = "smile";
  facing: 1 | -1;
  /** Para onde está andando. */
  target: number | null = null;
  fast = false;
  onArrive: (() => void) | null = null;
  /** x de quem ele está olhando. */
  lookAt: number | null = null;
  wounds = 0;
  /** Quanto o balão sobe para não cobrir o do outro. */
  bubbleLift = 0;
  held = false;

  floor: Floor | null;
  jump: Jump | null = null;
  /** Pendurado: distância dos pés até a borda. */
  hanging = 0;
  /** No meio de uma sequência própria (subir, sentar na borda, descer). */
  busy = false;
  /** Muda a cada interrupção e invalida as sequências em curso. */
  turn = 0;
  sleeping: "awake" | "sitting" | "asleep" = "awake";
  sleepIn = 0;
  /** Segundos até a próxima vontade; indefinido antes do fim do pedido. */
  patience: number | undefined;

  readonly bubble: Bubble;
  /** Centro e base do balão, antes de subir por causa do outro. */
  speech: Point = [0, 0];
  /** Mão levantada e pescoço, em coordenadas do palco. */
  hand: Point = [0, 0];
  neck: Point = [0, 0];

  private timer = 0;
  private talk = 0;
  private bubbleTop = 0;
  private canvasScale = 0;
  private readonly canvas: HTMLCanvasElement;
  private readonly motion = new Motion();
  private readonly puppet: Puppet;
  private readonly bandages: HTMLDivElement[];

  constructor(
    private readonly stage: Stage,
    { name, texture, x, layer, floor, onContextLost }: ActorOptions,
  ) {
    this.x = x;
    this.floor = floor;
    this.facing = name === "pedro" ? 1 : -1;
    this.canvas = appendHidden(stage.root, "canvas", styles.puppet);
    this.canvas.style.zIndex = String(layer);
    this.fit();
    this.puppet = new Puppet(this.canvas, MEASURES[name], texture);
    this.canvas.addEventListener("webglcontextlost", onContextLost, {
      signal: stage.signal,
    });
    this.bubble = new Bubble(stage);
    this.bandages = [0, 1].map(() =>
      appendHidden(stage.root, "div", styles.bandage, BANDAGE),
    );
  }

  /** Devolve a memória de vídeo; chamar depois de encerrar o palco. */
  dispose() {
    this.puppet.dispose();
  }

  act(action: Action, mood: Mood = "smile", seconds = 0) {
    this.action = action;
    this.mood = mood;
    this.timer = seconds;
  }

  say(text: string, seconds = 2.4) {
    this.bubble.show(text, seconds);
    this.talk = Math.min(seconds * 0.7, 1.8);
  }

  step(dt: number, now: number, calm = false) {
    this.walk(dt);
    if (this.timer > 0 && (this.timer -= dt) <= 0) this.act("stand");
    this.talk -= dt;
    this.bubble.step(dt);
    this.draw(dt, now, calm);
  }

  private walk(dt: number) {
    if (this.target === null || this.held) return;
    const distance = this.target - this.x;
    const far = Math.abs(distance);
    if (far < 3) {
      this.x = this.target;
      this.target = null;
      const arrived = this.onArrive;
      this.onArrive = null;
      arrived?.();
      return;
    }
    this.facing = distance > 0 ? 1 : -1;
    const speed = Math.min((this.fast ? 430 : 135) * this.stage.k, far * 6 + 30);
    this.x += this.facing * Math.min(far, speed * dt);
  }

  private fit() {
    const { scale } = this.stage;
    if (scale === this.canvasScale) return;
    this.canvasScale = scale;
    this.canvas.width = CANVAS.width * scale * PIXEL_RATIO;
    this.canvas.height = CANVAS.height * scale * PIXEL_RATIO;
    this.canvas.style.width = `${CANVAS.width * scale}px`;
    this.canvas.style.height = `${CANVAS.height * scale}px`;
  }

  /** Um ponto do desenho em coordenadas do palco. */
  private toStage([x, y]: Point): Point {
    const unit = UNIT * this.stage.scale;
    return [
      this.x + (x + VIEW.width / 2 - VIEW.x) * unit,
      this.stage.groundY + this.y + (y + VIEW.height / 2 - VIEW.y) * unit,
    ];
  }

  private draw(dt: number, now: number, calm: boolean) {
    this.fit();
    const { scale, groundY } = this.stage;
    const airborne = this.jump || this.action === "fall" || this.held;
    this.motion.step(dt, now, {
      action: this.action,
      mood: this.mood,
      facing: this.facing,
      talking: this.talk > 0 && this.mood !== "sleeping",
      lookX:
        this.lookAt === null ? 0 : clamp((this.lookAt - this.x) / 200, -1, 1),
      x: this.x / scale,
      y: airborne ? this.y / scale : 0,
      calm,
    });
    this.puppet.draw(this.motion);
    const left = this.x - CANVAS.left * scale;
    const top = groundY + this.y - (CANVAS.height - CANVAS.below) * scale;
    this.canvas.style.transform = `translate(${left}px,${top}px)`;

    this.hand = this.toStage(this.puppet.hand);
    this.neck = this.toStage(this.puppet.neck);
    const brow = this.toStage(this.puppet.brow);
    this.placeBandages(brow);

    const above = this.action === "out" ? 28 : 24 * scale;
    this.bubbleTop +=
      (brow[1] - above - this.bubbleTop) * Math.min(1, dt * 14);
    this.speech = [brow[0], this.bubbleTop];
    const ceiling = this.y === 0 ? 0 : -Infinity;
    this.bubble.place(brow[0], this.bubbleTop - this.bubbleLift, ceiling);
  }

  private placeBandages(brow: Point) {
    const tip = this.toStage(this.puppet.tip);
    const cheek = this.toStage(this.puppet.cheek);
    const angle = Math.atan2(tip[1] - brow[1], tip[0] - brow[0]);
    this.bandages.forEach((bandage, i) => {
      const [x, y] = i === 0 ? brow : cheek;
      const turn = angle + (i === 0 ? -0.35 : 0.5) * this.facing;
      bandage.style.display = this.wounds > i ? "block" : "none";
      bandage.style.transform = `translate(${x - 15}px,${y - 7}px) rotate(${turn}rad) scale(${this.stage.scale / 1.7})`;
    });
  }
}
