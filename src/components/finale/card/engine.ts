import { drawFaces, loadFonts, type Fonts, type LitPaper } from "./faces";
import { CardMotion } from "./motion";
import { CardRenderer, type CardBox } from "./renderer";
import { EYE } from "./shaders";
import type { CardText } from "./text";

const ENVELOPE = "/convite/envelope-varal.webp";
const CREASES = "/convite/relevo.webp";
/** Os dois lados já iluminados, para a versão em CSS. */
const LIT_FRONT = "/convite/envelope-papel.webp";
const LIT_BACK = "/convite/verso-papel.webp";
/** Daqui para perto do varal, as cartas ganham o 3D; longe, o contexto é devolvido. */
const NEAR = "60% 0px";
/** Se o contexto cair de novo logo depois de recriado, espera a próxima visita ao varal. */
const RELAPSE = 10_000;
const RECOVER_AFTER = 150;
/** O desenho é um pouco maior que a carta na tela, para o texto ficar nítido. */
const DETAIL = 1.5;

export interface CardParts {
  button: HTMLButtonElement;
  shadow: HTMLElement;
  /** A carta em CSS 3D: aparece sempre que o WebGL2 não está no ar. */
  sheet: HTMLElement;
}

interface EngineOptions {
  /** Onde o canvas entra: entre as sombras e o fio. */
  layer: HTMLElement;
  parts: CardParts[];
  still: boolean;
  /** Toque no verso de uma carta liberada. */
  onOpen: (index: number) => void;
}

interface Kit {
  envelope: HTMLImageElement | null;
  creases: HTMLImageElement | null;
  fonts: Fonts;
}

interface Screen {
  canvas: HTMLCanvasElement;
  renderer: CardRenderer;
}

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

/** Liga as cartas à página: desenho, gestos, pausas e o contexto do WebGL2. */
export class CardEngine {
  private readonly motions: CardMotion[];
  private readonly lifetime = new AbortController();
  private readonly watchers: { disconnect: () => void }[] = [];
  private cards: CardText[] = [];
  private boxes: CardBox[] = [];
  private layout = { width: 0, height: 0, margin: 0, density: 1, phone: false };
  private kit: Kit | null = null;
  private litPaper: LitPaper | null = null;
  private painted = "";
  private screen: Screen | null = null;
  private lostAt = -Infinity;
  /** O WebGL2 falhou nesta visita ao varal: não tenta de novo até a próxima. */
  private resting = false;
  /** As cartas em CSS estão no lugar das outras. */
  private flat = false;
  private near = false;
  private visible = false;
  private paused = false;
  private raf = 0;
  private last = 0;
  private seconds = 0;

  constructor(
    private readonly host: HTMLElement,
    private readonly options: EngineOptions,
  ) {
    this.motions = options.parts.map((_, i) => new CardMotion(i, options.still));
    options.parts.forEach(({ button }, i) => this.listen(button, i));
    document.addEventListener("visibilitychange", () => this.sync(), {
      signal: this.lifetime.signal,
    });
    this.watch(NEAR, (near) => {
      this.near = near;
      if (!near) {
        this.rest();
        this.resting = false;
        this.flat = false;
      }
      this.sync();
    });
    this.watch("0px", (visible) => {
      this.visible = visible;
      this.sync();
    });
    const resized = new ResizeObserver(() => this.measure());
    resized.observe(host);
    this.watchers.push(resized);
  }

  destroy() {
    this.lifetime.abort();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.rest();
    for (const watcher of this.watchers) watcher.disconnect();
    for (const { sheet } of this.options.parts) sheet.replaceChildren();
  }

  /** O que está escrito, ou o lugar das cartas, mudou. */
  update(cards: CardText[]) {
    this.cards = cards;
    this.measure();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.sync();
  }

  /** A primeira carta mostra que vira. */
  hint() {
    this.motions[0].nudge();
  }

  /* ------------------------------------------------------------ desenho */

  private measure() {
    const { host, options, screen } = this;
    const phone = window.matchMedia("(max-width: 767px)").matches;
    // Folga para a carta girar sem ser cortada
    const margin = phone ? 26 : 90;
    const density = Math.min(2, window.devicePixelRatio || 1);
    const width = host.offsetWidth + margin * 2;
    const height = host.offsetHeight + margin * 2;
    if (!host.offsetWidth) return;
    this.boxes = options.parts.map(({ button }) => ({
      x: button.offsetLeft + margin,
      y: button.offsetTop + margin,
      width: button.offsetWidth,
    }));
    this.layout = { width, height, margin, density, phone };
    if (screen) this.fit(screen);
    this.paint();
    // Mudar o tamanho apaga o canvas: desenha antes de a janela mostrar
    this.draw();
  }

  private fit({ canvas, renderer }: Screen) {
    const { width, height, margin, density } = this.layout;
    canvas.style.cssText = `left:${-margin}px;top:${-margin}px;width:${width}px;height:${height}px`;
    renderer.resize(width, height, density);
  }

  /** Redesenha a frente e o verso se o texto, o tamanho ou a densidade mudaram. */
  private paint() {
    const { kit, cards, boxes, layout, screen } = this;
    if (!kit || !cards.length || !boxes.length || !(screen || this.flat)) return;
    const size = {
      width: boxes[0].width,
      density: layout.density * DETAIL,
      phone: layout.phone,
    };
    const key = JSON.stringify([cards, size, this.flat, this.flat && this.litPaper !== null]);
    if (key === this.painted) return;
    this.painted = key;
    const faces = drawFaces(cards, kit, this.flat ? this.litPaper : null, size);
    this.host.style.setProperty("--eye", `${(size.width * EYE).toFixed(0)}px`);
    this.options.parts.forEach(({ sheet }, i) => {
      if (screen) sheet.replaceChildren();
      else sheet.replaceChildren(faces[i].front, faces[i].back);
    });
    screen?.renderer.paint(faces);
  }

  /** Um quadro só, com a animação parada. */
  private drawOnce() {
    if (!this.raf) this.draw();
  }

  private draw() {
    if (!this.painted) return;
    const { screen, seconds } = this;
    const poses = this.motions.map((motion, i) => motion.pose(seconds, this.cards[i].free));
    this.options.parts.forEach(({ sheet, shadow }, i) => {
      const { turn, tip, roll } = poses[i];
      shadow.style.transform = `scaleX(${(0.25 + 0.75 * Math.abs(Math.cos(turn))).toFixed(3)})`;
      if (screen) return;
      sheet.style.transform = `rotateZ(${roll.toFixed(4)}rad) rotateX(${tip.toFixed(4)}rad) rotateY(${turn.toFixed(4)}rad)`;
    });
    screen?.renderer.draw(this.boxes, poses);
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min((now - this.last) / 1000, 0.033);
    this.last = now;
    this.seconds += dt;
    for (const motion of this.motions) motion.step(dt);
    this.draw();
  };

  /* ----------------------------------------------------- acordar e dormir */

  private watch(rootMargin: string, onChange: (inside: boolean) => void) {
    const observer = new IntersectionObserver(([entry]) => onChange(entry.isIntersecting), {
      rootMargin,
    });
    observer.observe(this.host);
    this.watchers.push(observer);
  }

  private sync() {
    if (this.lifetime.signal.aborted) return;
    if (this.near && !document.hidden) void this.wake();
    const runs = this.visible && !document.hidden && !this.paused && !this.options.still;
    if (runs && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    } else if (!runs && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private loading: Promise<void> | null = null;

  /** O envelope, o relevo e as letras: sem elas, não há o que desenhar. */
  private load() {
    this.loading ??= (async () => {
      const [fonts, envelope, creases] = await Promise.all([
        loadFonts(this.host),
        loadImage(ENVELOPE), // Sem ela, a frente fica no papel do verso
        loadImage(CREASES),
      ]);
      this.kit = { envelope, creases, fonts };
    })();
    return this.loading;
  }

  private async wake() {
    await this.load();
    if (this.lifetime.signal.aborted) return;
    if (this.screen || this.resting || !this.near || !this.cards.length) return;
    const canvas = document.createElement("canvas");
    try {
      this.screen = { canvas, renderer: new CardRenderer(canvas, this.kit?.creases ?? null) };
    } catch {
      this.resting = true;
      this.showFlat();
      return;
    }
    this.flat = false;
    this.paint();
    canvas.addEventListener("webglcontextlost", () => {
      // O próprio descanso também derruba o contexto
      if (this.screen?.canvas === canvas) this.recover();
    });
    this.fit(this.screen);
    this.draw();
    this.options.layer.append(canvas);
    this.host.toggleAttribute("data-live", true);
  }

  private rest() {
    const { screen } = this;
    this.screen = null;
    this.host.toggleAttribute("data-live", false);
    this.painted = "";
    screen?.renderer.destroy();
    screen?.canvas.remove();
  }

  /** As mesmas cartas, em CSS 3D. */
  private showFlat() {
    this.flat = true;
    this.paint();
    this.draw();
    if (this.litPaper) return;
    void Promise.all([loadImage(LIT_FRONT), loadImage(LIT_BACK)]).then(([front, back]) => {
      if (!front || !back || this.lifetime.signal.aborted) return;
      this.litPaper = { front, back };
      this.paint();
    });
  }

  /** O navegador tomou o contexto: as cartas em CSS assumem até haver outro. */
  private recover() {
    const now = performance.now();
    this.resting = now - this.lostAt < RELAPSE;
    this.lostAt = now;
    this.rest();
    this.showFlat();
    if (!this.resting) window.setTimeout(() => this.sync(), RECOVER_AFTER);
  }

  /* ------------------------------------------------------------- gestos */

  private listen(button: HTMLButtonElement, index: number) {
    const motion = this.motions[index];
    const { signal } = this.lifetime;
    const on = <K extends keyof HTMLElementEventMap>(
      type: K,
      handler: (event: HTMLElementEventMap[K]) => void,
    ) => button.addEventListener(type, handler, { signal });

    on("pointerdown", (event) => {
      if (event.button !== 0 || !event.isPrimary) return;
      motion.grab(event.clientX, event.clientY);
      button.setPointerCapture(event.pointerId);
    });
    on("pointermove", (event) => {
      if (!event.isPrimary) return;
      if (event.pointerType === "mouse") {
        const box = button.getBoundingClientRect();
        motion.lean(
          (event.clientX - box.left) / box.width - 0.5,
          (event.clientY - box.top) / box.height - 0.5,
        );
      }
      motion.drag(event.clientX, event.clientY, button.offsetWidth);
    });
    // Rolando a página com o dedo na carta, o navegador cancela o gesto daqui
    const release = () => {
      motion.release();
      this.drawOnce();
    };
    on("pointerup", release);
    on("pointercancel", release);
    on("pointerleave", () => motion.lean(0, 0));
    on("dragstart", (event) => event.preventDefault());
    on("click", (event) => {
      // Pelo teclado não há arraste antes
      if (event.detail > 0 && motion.dragged) {
        motion.dragged = false;
        return;
      }
      if (motion.onBack && this.cards[index]?.free) {
        this.options.onOpen(index);
        return;
      }
      motion.flip();
      this.drawOnce();
    });
  }
}
