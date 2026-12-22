import { Bubble } from "./bubble";
import { TEXTURES } from "./config";
import { append, appendHidden, clamp } from "./dom";
import styles from "./personagens.module.css";
import type { Stage } from "./stage";

/** Quadros da textura do Bento, na ordem em que aparecem nela. */
const FRAMES = { sit: 0, stand: 1, walk: 2, run: 4 } as const;
const LIFT_FRAMES = [6, 7];
const SCRATCH_FRAMES = [8, 9, 10, 9];
const FRAME_RATIO = 190 / 240;

const SCRATCH_SECONDS = 2.6;
const SCRATCH_LIMIT = 5;
const SCRATCH_LINES = ["Aí! Bem aí!", "Não para, não para!", "Mais pra esquerda…"];

export class Bento {
  x: number;
  facing: 1 | -1 = -1;
  target: number | null = null;
  fast = false;
  onArrive: (() => void) | null = null;
  lookAt: number | null = null;
  /** Para que lado o balão foge de quem está ao lado dele. */
  bubbleSide: -1 | 0 | 1 = 0;
  /** Segundos de coçadinha que faltam. */
  scratching = 0;
  width = 0;
  height = 0;
  readonly bubble: Bubble;

  private phase = 0;
  private still = 0;
  private barking = 0;
  /** Quanto a pata já subiu, de 0 a 1. */
  private paw = 0;
  private rhythm = 0;
  private readonly element: HTMLDivElement;

  constructor(
    private readonly stage: Stage,
    x: number,
  ) {
    this.x = x;
    this.element = document.createElement("div");
    this.element.className = styles.bento;
    this.element.setAttribute("aria-hidden", "true");
    this.element.style.backgroundImage = `url(${TEXTURES.bento})`;
    this.bubble = new Bubble(stage);
    this.fit();
  }

  /** Entra na página; até lá, ele não existe para quem visita. */
  appear() {
    this.stage.root.append(this.element);
  }

  /** y do topo dele, no palco. */
  get top(): number {
    return this.stage.groundY - this.height;
  }

  get isBarking(): boolean {
    return this.barking > 0;
  }

  say(text: string, seconds = 1.4) {
    this.bubble.show(text, seconds);
    this.barking = seconds;
  }

  hush() {
    this.bubble.hide();
    this.barking = 0;
  }

  runTo(x: number): Promise<void> {
    return new Promise((resolve) => {
      this.fast = true;
      this.onArrive = resolve;
      this.target = x;
    });
  }

  step(dt: number) {
    this.fit();
    this.bubble.step(dt);
    this.barking = Math.max(0, this.barking - dt);
    const distance = this.target === null ? 0 : this.target - this.x;
    const { frame, hop } =
      Math.abs(distance) > 4 ? this.move(distance, dt) : this.rest(dt);
    this.draw(frame, hop);
  }

  private fit() {
    const width = 140 * this.stage.k;
    if (width === this.width) return;
    this.width = width;
    this.height = width * FRAME_RATIO;
    this.element.style.width = `${this.width}px`;
    this.element.style.height = `${this.height}px`;
  }

  private move(distance: number, dt: number) {
    const { k } = this.stage;
    const far = Math.abs(distance);
    const running = this.fast || far > 220;
    const speed = Math.min(running ? 460 : 140, far * 5 + 40) * k;
    const moved = Math.min(far, speed * dt);
    this.still = 0;
    this.facing = distance > 0 ? 1 : -1;
    this.x += this.facing * moved;
    this.phase += moved / (running ? 75 : 30) / k;
    const base = running ? FRAMES.run : FRAMES.walk;
    return {
      frame: base + (Math.floor(this.phase) % 2),
      hop: Math.abs(Math.sin(this.phase * Math.PI)) * (running ? 9 : 2.5),
    };
  }

  private rest(dt: number) {
    if (this.target !== null) {
      this.target = null;
      const arrived = this.onArrive;
      this.onArrive = null;
      arrived?.();
    }
    this.still += dt;
    if (this.lookAt !== null && Math.abs(this.lookAt - this.x) > 8) {
      this.facing = this.lookAt > this.x ? 1 : -1;
    }

    const scratching = this.scratching > 0;
    this.scratching = Math.max(0, this.scratching - dt);
    this.paw = clamp(this.paw + dt * (scratching ? 6 : -5), 0, 1);
    if (this.paw > 0) {
      this.rhythm += dt * 8.5;
      this.still = 0;
      return { frame: this.pawFrame(), hop: 0 };
    }
    if (this.isBarking) {
      return {
        frame: FRAMES.stand,
        hop: scratching ? 0 : Math.abs(Math.sin(this.barking * 9)) * 7,
      };
    }
    return { frame: this.still > 0.7 ? FRAMES.sit : FRAMES.stand, hop: 0 };
  }

  private pawFrame(): number {
    if (this.paw < 0.4) return LIFT_FRAMES[0];
    if (this.paw < 0.95) return LIFT_FRAMES[1];
    return SCRATCH_FRAMES[Math.floor(this.rhythm * 4) % 4];
  }

  private draw(frame: number, hop: number) {
    const top = this.top + 5 - hop;
    const sway = this.paw * (-2.5 + 1.3 * Math.sin(this.rhythm * Math.PI * 2));
    this.element.style.backgroundPosition = `${frame * 10}% 0`;
    this.element.style.transform = `translate(${this.x - this.width / 2}px,${top}px) scaleX(${-this.facing}) rotate(${sway}deg)`;
    const shift = this.bubbleSide
      ? this.bubbleSide * (this.bubble.width / 2 - 12)
      : this.facing * 20;
    this.bubble.place(this.x + shift, top - 4);
  }
}

/** A única interação com o Bento, igual nos dois palcos: um botão em cima dele. */
export class ScratchButton {
  private touches = 0;
  private readonly button: HTMLButtonElement;
  private readonly invite: HTMLDivElement;
  private readonly inviteWidth: number;
  private readonly inviteHeight: number;

  constructor(
    private readonly stage: Stage,
    private readonly bento: Bento,
    private readonly enabled: () => boolean,
    private readonly onScratch?: () => void,
  ) {
    this.invite = appendHidden(
      stage.root,
      "div",
      styles.invite,
      "Coça as costas do Bento",
    );
    this.inviteWidth = this.invite.offsetWidth;
    this.inviteHeight = this.invite.offsetHeight;
    this.button = append(stage.root, "button", styles.touch);
    this.button.type = "button";
    this.button.hidden = true;
    this.button.setAttribute("aria-label", "Coçar as costas do Bento");
    this.button.addEventListener("click", () => this.scratch());
  }

  /** Acompanha o Bento; `inviting` mostra o convite por cima. */
  step(inviting: boolean) {
    const { bento, button, invite, stage } = this;
    button.hidden = !this.enabled();
    button.style.width = `${bento.width}px`;
    button.style.height = `${bento.height}px`;
    button.style.transform = `translate(${bento.x - bento.width / 2}px,${bento.top}px)`;

    const shown = inviting && bento.scratching <= 0 && !bento.isBarking;
    const x = clamp(
      bento.x - this.inviteWidth / 2,
      8,
      stage.width - this.inviteWidth - 8,
    );
    invite.style.opacity = shown ? "1" : "0";
    invite.style.transform = `translate(${x}px,${bento.top - this.inviteHeight - 6}px)`;
  }

  private scratch() {
    const { bento, stage } = this;
    if (!this.enabled()) return;
    this.onScratch?.();
    bento.target = null;
    bento.scratching = Math.min(SCRATCH_LIMIT, bento.scratching + SCRATCH_SECONDS);
    if (this.touches % 3 === 0) {
      const line = SCRATCH_LINES[(this.touches / 3) % 3];
      void stage.sleep(0.7).then(() => bento.say(line, 1.6));
    }
    this.touches += 1;
    void stage.sleep(1.2).then(() => {
      stage.hearts(bento.x + bento.facing * 20, -bento.height, 2);
    });
  }
}
