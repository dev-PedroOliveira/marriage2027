import type { Cast } from "./cast";
import { append, clamp } from "./dom";
import { release } from "./moves";
import styles from "./personagens.module.css";

const PROTESTS = [
  "Você quer mesmo atrapalhar o pedido de casamento?",
  "Psiu! Tô no meio de uma coisa importante!",
  "Deixa eu terminar, vai…",
];
const MAX_THROW_X = 1700;
const MAX_THROW_Y = 1500;
/** Parado na mão por mais tempo que isso (ms), ele é solto, não arremessado. */
const STILL_MS = 90;

/** A área em cima do Pedro: durante o pedido ele reclama; depois, é puxado. */
export class PedroHandle {
  private pointer: { id: number; x: number; y: number; time: number } | null = null;
  private groundTop = 0;
  private protests = 0;
  /** Segundos até ele poder reclamar de novo. */
  private patience = 0;
  private readonly element: HTMLDivElement;

  constructor(private readonly cast: Cast) {
    const { root } = cast.stage;
    this.element = append(root, "div", styles.handle);
    this.element.addEventListener("pointerdown", this.press);
    this.element.addEventListener("pointermove", this.move);
    this.element.addEventListener("pointerup", this.drop);
    this.element.addEventListener("pointercancel", this.drop);
  }

  step(dt: number) {
    const { stage, pedro, phase } = this.cast;
    const { scale, groundTop, groundY } = stage;
    this.patience -= dt;
    // A página rolou com ele na mão: continua embaixo do dedo
    if (this.pointer) {
      pedro.y = Math.min(0, pedro.y - (groundTop - this.groundTop));
    }
    this.groundTop = groundTop;
    const { style } = this.element;
    style.pointerEvents = phase === "proposal" || phase === "free" ? "auto" : "none";
    style.width = `${75 * scale}px`;
    style.height = `${150 * scale}px`;
    style.transform = `translate(${pedro.x - 37 * scale}px,${groundY + pedro.y - 150 * scale}px)`;
  }

  private protest() {
    const { stage, pedro } = this.cast;
    if (this.patience > 0 || pedro.x < 0) return;
    this.patience = 2.5;
    stage.hold = 2.3;
    pedro.say(PROTESTS[this.protests % PROTESTS.length], 2.2);
    this.protests += 1;
  }

  private press = (event: PointerEvent) => {
    const { cast } = this;
    const { pedro, luiza, bento } = cast;
    if (cast.phase === "proposal") this.protest();
    if (cast.phase !== "free" || this.pointer || event.button !== 0) return;
    event.preventDefault();
    this.element.setPointerCapture(event.pointerId);
    this.pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: performance.now(),
    };
    this.groundTop = cast.stage.groundTop;
    release(pedro);
    cast.round += 1;
    pedro.floor = null;
    pedro.hanging = 0;
    pedro.held = true;
    pedro.vx = pedro.vy = 0;
    pedro.act("held", "surprised");
    luiza.lookAt = bento.lookAt = pedro.x;
  };

  private move = (event: PointerEvent) => {
    const { pointer } = this;
    if (!pointer || event.pointerId !== pointer.id) return;
    const { pedro } = this.cast;
    const time = performance.now();
    const seconds = Math.max(0.008, (time - pointer.time) / 1000);
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pedro.x += dx;
    pedro.y = Math.min(0, pedro.y + dy);
    pedro.vx += (dx / seconds - pedro.vx) * 0.4;
    pedro.vy += (dy / seconds - pedro.vy) * 0.4;
    this.pointer = { id: pointer.id, x: event.clientX, y: event.clientY, time };
  };

  private drop = (event: PointerEvent) => {
    const { pointer } = this;
    if (!pointer || event.pointerId !== pointer.id) return;
    const { pedro } = this.cast;
    if (performance.now() - pointer.time > STILL_MS) pedro.vx = pedro.vy = 0;
    pedro.vx = clamp(pedro.vx, -MAX_THROW_X, MAX_THROW_X);
    pedro.vy = clamp(pedro.vy, -MAX_THROW_Y, MAX_THROW_Y);
    pedro.held = false;
    pedro.act("fall", "surprised");
    this.pointer = null;
  };
}
