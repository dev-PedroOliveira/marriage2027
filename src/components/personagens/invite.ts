import { appendHidden, clamp } from "./dom";
import styles from "./personagens.module.css";
import type { Stage } from "./stage";

const MARGIN = 8;

/** Aviso pequeno em cima de um personagem, do que dá para fazer com ele. */
export class Invite {
  private readonly width: number;
  private readonly height: number;
  private readonly element: HTMLDivElement;

  constructor(
    private readonly stage: Stage,
    text: string,
  ) {
    this.element = appendHidden(stage.root, "div", styles.invite, text);
    this.width = this.element.offsetWidth;
    this.height = this.element.offsetHeight;
  }

  /** Centro e base do aviso, sem sair das laterais do palco. */
  step(shown: boolean, center: number, bottom: number) {
    const x = clamp(
      center - this.width / 2,
      MARGIN,
      this.stage.width - this.width - MARGIN,
    );
    this.element.style.opacity = shown ? "1" : "0";
    this.element.style.transform = `translate(${x}px,${bottom - this.height}px)`;
  }
}
