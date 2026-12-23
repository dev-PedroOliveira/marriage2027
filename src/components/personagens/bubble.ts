import { appendHidden, clamp } from "./dom";
import styles from "./personagens.module.css";
import type { Stage } from "./stage";

const MARGIN = 8;

/** Balão de fala: só aparece na tela, nunca no leitor de tela. */
export class Bubble {
  width = 0;
  height = 0;
  private left = 0;
  /** Último lugar pedido: centro, base e altura máxima. */
  private spot: [number, number, number] = [0, 0, 0];
  private readonly element: HTMLDivElement;

  constructor(private readonly stage: Stage) {
    this.element = appendHidden(stage.root, "div", styles.bubble);
  }

  get visible(): boolean {
    return this.left > 0;
  }

  show(text: string, seconds: number) {
    this.element.textContent = text;
    this.element.style.opacity = "1";
    this.width = this.element.offsetWidth;
    this.height = this.element.offsetHeight;
    this.left = seconds;
    this.place(...this.spot);
  }

  hide() {
    this.left = 0;
    this.element.style.opacity = "0";
  }

  step(dt: number) {
    if (this.left > 0 && (this.left -= dt) <= 0) this.hide();
  }

  /** Lado esquerdo do balão com esse centro, sem sair das laterais do palco. */
  leftFor(center: number): number {
    return clamp(
      center - this.width / 2,
      MARGIN,
      this.stage.width - this.width - MARGIN,
    );
  }

  /** `ceiling` é até onde ele pode subir: o alto do palco, para quem está no chão. */
  place(center: number, bottom: number, ceiling: number) {
    this.spot = [center, bottom, ceiling];
    const y = Math.max(ceiling, bottom - this.height);
    this.element.style.transform = `translate(${this.leftFor(center)}px,${y}px)`;
  }
}
