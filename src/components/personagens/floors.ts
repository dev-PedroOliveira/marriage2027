import type { Stage } from "./stage";

/** Onde se pode pisar, em coordenadas do palco (y = 0 é a linha do chão dele). */
export interface Floor {
  y: number;
  left: number;
  right: number;
  bottom: number;
}

/** Altura da barra do topo do site, que cobre os personagens. */
export const HEADER = 64;
/** Até onde eles sobem, acima da linha. */
const CLIMB_LIMIT = 520;
const REMEASURE_EVERY = 1;

/** A linha do palco e, acima dela, o título e as fotos marcados com `data-piso`. */
export class Floors {
  readonly line: Floor = { y: 0, left: 0, right: 0, bottom: 0 };
  /** Título e fotos disponíveis agora. */
  ledges: Floor[] = [];
  /** O mesmo elemento mantém o mesmo piso, e quem está nele acompanha. */
  private readonly known = new WeakMap<Element, Floor>();
  private measuredAt = -Infinity;
  private readonly observer: ResizeObserver;

  constructor(private readonly stage: Stage) {
    this.observer = new ResizeObserver(() => {
      this.measuredAt = -Infinity;
    });
    this.observer.observe(document.body);
    this.update();
  }

  destroy() {
    this.observer.disconnect();
    this.ledges = [];
  }

  /** Relê título e fotos quando a página muda, e de tempos em tempos. */
  update() {
    const { clock, groundTop, root, width } = this.stage;
    this.line.right = width;
    if (clock - this.measuredAt < REMEASURE_EVERY) return;
    this.measuredAt = clock;
    const stageLeft = root.getBoundingClientRect().left;
    this.ledges = [];
    for (const element of document.querySelectorAll<HTMLElement>("[data-piso]")) {
      const isText = element.dataset.piso === "texto";
      const box = isText ? firstLine(element) : element.getBoundingClientRect();
      const y = box.top - groundTop + (isText ? box.height * 0.2 : 0);
      // Escondido (álbum fechado) ou fora do lugar esperado
      if (box.width <= 60 || y > -60) continue;
      const floor = this.known.get(element) ?? { ...this.line };
      floor.left = box.left - stageLeft;
      floor.right = box.right - stageLeft;
      floor.y = y;
      floor.bottom = box.bottom - groundTop;
      this.known.set(element, floor);
      this.ledges.push(floor);
    }
  }

  exists(floor: Floor): boolean {
    return floor === this.line || this.ledges.includes(floor);
  }

  /** Perto da linha e inteiro na tela, com alguém em pé em cima. */
  canClimb({ y, bottom }: Floor): boolean {
    const { groundTop, scale, viewport } = this.stage;
    return (
      y >= -CLIMB_LIMIT &&
      y + groundTop > HEADER + 175 * scale &&
      bottom + groundTop <= viewport
    );
  }

  /** Cabe o socorro inteiro em cima. */
  isWide(floor: Floor): boolean {
    return floor.right - floor.left >= 330 * this.stage.k;
  }
}

function firstLine(element: HTMLElement): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getClientRects()[0] ?? element.getBoundingClientRect();
}
