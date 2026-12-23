import type { StoryMedia } from "@/data/couple";
import { PhotoFiles } from "./files";
import { clamp, ease, project, type Quad, type Rect } from "./geometry";
import { Renderer } from "./renderer";
import { Textures } from "./textures";
import { Wall } from "./wall";
import styles from "./gallery.module.css";

const DRAG_START = 7;
/** Até onde o dedo escorrega, e por quanto tempo fica (ms), e ainda é um toque. */
const TAP_REACH = 12;
const TAP_TIME = 700;
/** Durante o pedido, as fotos quase param. */
const CALM = 0.07;
/** Daqui para perto, a parede acorda. Cabem no máximo três capítulos. */
const NEAR = "38% 0px";
/**
 * Navegadores de celular derrubam os contextos WebGL mais antigos quando há muitos,
 * e os personagens também usam: as paredes longe da tela devolvem o delas.
 */
const MAX_AWAKE = 3;
/** Se o contexto cair de novo logo depois de recriado, a galeria desiste do WebGL. */
const RELAPSE = 10_000;
const RECOVER_AFTER = 150;
/** Base dos botões invisíveis: o tamanho vem da escala, sem refazer a página. */
const BUTTON = 100;

interface EngineOptions {
  images: StoryMedia[];
  /** Movimento reduzido: só muda a pedido. */
  still: boolean;
  onOpen: (photo: number) => void;
  onFail: () => void;
}

interface Drag {
  id: number;
  x: number;
  y: number;
  moving: boolean;
  lastX: number;
  lastAt: number;
  speed: number;
}

/** O que só existe com a parede acordada. */
interface Screen {
  canvas: HTMLCanvasElement;
  renderer: Renderer;
  textures: Textures;
}

/** Liga a parede à página: desenho, imagens, gestos, teclado e pausas. */
export class GalleryEngine {
  private static readonly awake = new Set<GalleryEngine>();
  private readonly wall: Wall;
  private readonly files: PhotoFiles;
  private screen: Screen | null = null;
  private lostAt = -Infinity;
  private failed = false;
  private readonly buttons: HTMLButtonElement[];
  private readonly lifetime = new AbortController();
  private readonly watchers: { disconnect: () => void }[] = [];
  private quads: Quad[] = [];
  private raf = 0;
  private last = 0;
  private visible = false;
  private near = false;
  private paused = false;
  private calm = false;
  private pace = 1;
  /** Foto que saiu do lugar para a ampliação. */
  private lifted: number | null = null;
  private drag: Drag | null = null;
  private dragged = false;
  /** Foto sob o dedo no começo do toque: girando, ela já é outra quando ele solta. */
  private pressed: number | null = null;
  private pressedAt = { x: 0, y: 0, time: 0 };
  private scrollY = window.scrollY;
  /** A galeria inteira surge junta, já com as prévias. */
  private shown = 0;
  private width = 0;
  private height = 0;

  constructor(
    private readonly host: HTMLElement,
    private readonly options: EngineOptions,
  ) {
    const { images, still } = options;
    this.wall = new Wall(images);
    this.files = new PhotoFiles(images);
    this.buttons = images.map((image, photo) => this.createButton(image, photo));
    this.measure();

    const { signal } = this.lifetime;
    document.addEventListener("visibilitychange", () => this.sync(), { signal });
    window.addEventListener("scroll", () => this.onScroll(), { passive: true, signal });
    this.listen();
    this.watch(NEAR, (near) => {
      this.near = near;
      if (!near) this.rest();
      this.sync();
    });
    this.watch("0px", (visible) => {
      this.visible = visible;
      this.sync();
    });
    const resized = new ResizeObserver(() => {
      this.measure();
      this.draw(0);
    });
    resized.observe(host);
    this.watchers.push(resized);
    if (still) this.shown = 1;
  }

  destroy() {
    this.lifetime.abort();
    this.rest();
    for (const watcher of this.watchers) watcher.disconnect();
    this.files.destroy();
    for (const button of this.buttons) button.remove();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.sync();
  }

  setCalm(calm: boolean) {
    this.calm = calm;
  }

  /** Esconde a foto que está na ampliação, ou a devolve. */
  lift(photo: number | null) {
    this.lifted = photo;
    this.draw(0);
  }

  /** Onde a foto está agora, na janela. */
  rectOf(photo: number): Rect | null {
    const quad = this.quads.find((it) => it.photo === photo);
    if (!quad) return null;
    const box = project(quad, this.wall.view);
    const host = this.host.getBoundingClientRect();
    return {
      left: box.left + host.left,
      right: box.right + host.left,
      top: box.top + host.top,
      bottom: box.bottom + host.top,
    };
  }

  /** Endereço da foto como já está na tela. */
  preview(photo: number): string {
    return this.files.url(photo);
  }

  nudge(step: 1 | -1) {
    this.wall.nudge(step, this.options.still);
    if (this.options.still) this.draw(0);
  }

  /* ----------------------------------------------------- acordar e dormir */

  private wake() {
    if (this.screen || this.failed || !this.makeRoom()) return;
    const canvas = document.createElement("canvas");
    canvas.className = styles.canvas;
    canvas.ariaHidden = "true";
    try {
      const renderer = new Renderer(canvas);
      const textures = new Textures(renderer.gl, this.files, this.options.images, () => {
        if (!this.raf) this.draw(0);
      });
      this.screen = { canvas, renderer, textures };
    } catch {
      this.fail();
      return;
    }
    canvas.addEventListener("webglcontextlost", () => {
      // O próprio descanso também derruba o contexto
      if (this.screen?.canvas === canvas) this.recover();
    });
    this.host.prepend(canvas);
    GalleryEngine.awake.add(this);
    this.measure();
    this.draw(0);
  }

  /** Com o limite cheio, a parede mais distante cede o lugar, se não for esta. */
  private makeRoom(): boolean {
    if (GalleryEngine.awake.size < MAX_AWAKE) return true;
    const far = [...GalleryEngine.awake].sort((a, b) => b.away() - a.away())[0];
    if (far.away() <= this.away()) return false;
    far.rest();
    return true;
  }

  /** Solta contexto e texturas; o ponto da parede e os arquivos ficam. */
  private rest() {
    GalleryEngine.awake.delete(this);
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    const { screen } = this;
    if (!screen) return;
    this.screen = null;
    screen.textures.destroy();
    screen.renderer.destroy();
    screen.canvas.remove();
    // Quem já tinha surgido volta sem surgir de novo
    this.shown = Math.round(this.shown);
  }

  /** O navegador tomou o contexto: tenta uma vez com outro. */
  private recover() {
    const now = performance.now();
    const again = now - this.lostAt < RELAPSE;
    this.lostAt = now;
    this.rest();
    if (again) this.fail();
    else window.setTimeout(() => this.sync(), RECOVER_AFTER);
  }

  private fail() {
    this.failed = true;
    if (!this.lifetime.signal.aborted) this.options.onFail();
  }

  /** Distância do meio da janela. */
  private away(): number {
    const box = this.host.getBoundingClientRect();
    return Math.abs((box.top + box.bottom) / 2 - window.innerHeight / 2);
  }

  /* ----------------------------------------------------------- quadros */

  private watch(rootMargin: string, onChange: (inside: boolean) => void) {
    const observer = new IntersectionObserver(([entry]) => onChange(entry.isIntersecting), {
      rootMargin,
    });
    observer.observe(this.host);
    this.watchers.push(observer);
  }

  private measure() {
    const box = this.host.getBoundingClientRect();
    if (!box.width || !box.height) return;
    this.width = box.width;
    this.height = box.height;
    this.screen?.renderer.resize(box.width, box.height, Math.min(2, window.devicePixelRatio || 1));
    this.wall.layout({
      width: box.width,
      height: box.height,
      phone: window.innerWidth < 600,
    });
  }

  private sync() {
    if (this.lifetime.signal.aborted) return;
    if ((this.near || this.visible) && !document.hidden) this.wake();
    const runs =
      this.screen !== null &&
      this.visible &&
      !document.hidden &&
      !this.paused &&
      !this.options.still;
    if (runs && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    } else if (!runs && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = clamp((now - this.last) / 1000, 0, 0.05);
    this.last = now;
    // Com o foco do teclado em uma foto, ela espera
    const focused = this.host.querySelector(":focus-visible") !== null;
    const pace = focused ? 0 : this.calm ? CALM : 1;
    this.pace = ease(this.pace, pace, dt, 2.5);
    this.wall.step(dt, this.pace);
    this.draw(dt);
  };

  private draw(dt: number) {
    if (!this.screen || !this.width) return;
    const { wall } = this;
    const { renderer, textures } = this.screen;
    this.quads = wall.quads();
    const visible = this.quads.map(({ photo }) => photo);
    const pixels = wall.detail * Math.min(2, window.devicePixelRatio || 1);
    textures.want([...visible, ...wall.upcoming()], Math.ceil(pixels));
    textures.sharpen(this.options.still ? 1 : dt);
    if (this.shown === 0 && visible.some((photo) => textures.isPending(photo))) return;
    this.shown = Math.min(1, Math.max(0.001, this.shown + dt * 1.6));

    renderer.begin(wall.view);
    for (const quad of this.quads) {
      const texture = textures.get(quad.photo);
      if (!texture || quad.photo === this.lifted) continue;
      const focused = this.buttons[quad.photo].matches(":focus-visible");
      renderer.draw(quad, texture, wall.corner, this.shown, focused);
    }
    this.placeButtons(textures);
  }

  /* ----------------------------------------------------------- botões */

  private createButton(image: StoryMedia, photo: number): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = styles.photo;
    button.ariaLabel = `Abrir foto: ${image.alt}`;
    button.dataset.photo = String(photo);
    button.style.visibility = "hidden";
    this.host.append(button);
    return button;
  }

  private placeButtons(textures: Textures) {
    const placed = new Set<number>();
    this.quads.forEach((quad, i) => {
      if (!textures.get(quad.photo)) return;
      const box = project(quad, this.wall.view);
      const { style } = this.buttons[quad.photo];
      placed.add(quad.photo);
      style.visibility = "visible";
      style.zIndex = String(i + 1);
      style.transform = `translate(${box.left.toFixed(1)}px, ${box.top.toFixed(1)}px) scale(${((box.right - box.left) / BUTTON).toFixed(3)}, ${((box.bottom - box.top) / BUTTON).toFixed(3)})`;
    });
    const focused = this.buttons.findIndex((button) => button === document.activeElement);
    // A foto com o foco saiu de vista: ele passa para a do meio
    if (focused >= 0 && placed.size && !placed.has(focused)) {
      this.buttons[[...placed][0]].focus({ preventScroll: true });
    }
    this.buttons.forEach((button, photo) => {
      if (!placed.has(photo)) button.style.visibility = "hidden";
    });
  }

  /* ------------------------------------------------------------ gestos */

  private listen() {
    const { host, options, wall } = this;
    const { signal } = this.lifetime;
    const on = <K extends keyof HTMLElementEventMap>(
      type: K,
      handler: (event: HTMLElementEventMap[K]) => void,
    ) => host.addEventListener(type, handler, { signal });

    on("pointerdown", (event) => {
      this.dragged = false;
      this.pressed = photoAt(event);
      this.pressedAt = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      if (!event.isPrimary || event.button !== 0) return;
      this.drag = {
        id: event.pointerId, x: event.clientX, y: event.clientY, moving: false,
        lastX: event.clientX, lastAt: event.timeStamp, speed: 0,
      };
      if (event.pointerType !== "mouse") wall.hover(photoAt(event));
    });
    on("pointermove", (event) => {
      if (event.pointerType === "mouse" && !options.still) {
        const box = host.getBoundingClientRect();
        wall.look(((event.clientX - box.left) / box.width) * 2 - 1);
        if (!this.drag) wall.hover(photoAt(event));
      }
      this.moveDrag(event);
    });
    on("pointerup", (event) => this.endDrag(event));
    on("pointercancel", (event) => this.endDrag(event));
    on("pointerleave", (event) => {
      if (event.pointerType !== "mouse") return;
      wall.look(0);
      wall.hover(null);
    });
    // Com a parede girando, o navegador pode não gerar o clique: o toque vale por si
    on("touchend", (event) => {
      const [touch] = event.changedTouches;
      const { x, y, time } = this.pressedAt;
      const moved = Math.hypot(touch.clientX - x, touch.clientY - y);
      const isTap =
        event.cancelable &&
        event.touches.length === 0 &&
        !this.dragged &&
        moved < TAP_REACH &&
        event.timeStamp - time < TAP_TIME;
      if (!isTap || this.pressed === null) return;
      event.preventDefault();
      options.onOpen(this.pressed);
    });
    // O fim de um arraste também gera um clique: ele não abre a foto
    host.addEventListener(
      "click",
      (event) => {
        if (this.dragged && event.detail > 0) {
          event.stopPropagation();
          return;
        }
        // Pelo teclado não há toque antes
        const photo = event.detail > 0 ? this.pressed : photoAt(event);
        if (photo !== null) options.onOpen(photo);
      },
      { signal, capture: true },
    );
    on("dragstart", (event) => event.preventDefault());
    on("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      this.nudge(event.key === "ArrowRight" ? 1 : -1);
    });
    on("focusin", () => {
      if (!this.raf) this.draw(0);
    });
    on("focusout", () => {
      if (!this.raf) requestAnimationFrame(() => this.draw(0));
    });
  }

  private moveDrag(event: PointerEvent) {
    const { drag, options, host, wall } = this;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    if (!drag.moving) {
      // De pé, o gesto é da página: o navegador rola e cancela este ponteiro
      if (Math.abs(dx) < DRAG_START || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
      drag.moving = true;
      this.dragged = true;
      drag.lastX = event.clientX;
      drag.lastAt = event.timeStamp;
      wall.hover(null);
      host.setPointerCapture(event.pointerId);
      host.toggleAttribute("data-dragging", true);
      return;
    }
    const moved = event.clientX - drag.lastX;
    const passed = event.timeStamp - drag.lastAt;
    if (passed > 0) drag.speed = drag.speed * 0.4 + ((moved / passed) * 1000) * 0.6;
    drag.lastX = event.clientX;
    drag.lastAt = event.timeStamp;
    if (!options.still) wall.drag(moved);
  }

  private endDrag(event: PointerEvent) {
    const { drag, options, wall } = this;
    if (!drag || drag.id !== event.pointerId) return;
    this.drag = null;
    this.host.toggleAttribute("data-dragging", false);
    if (event.pointerType !== "mouse") wall.hover(null);
    if (!drag.moving) return;
    const stopped = event.timeStamp - drag.lastAt > 90;
    if (!options.still) wall.release(stopped ? 0 : drag.speed);
    else if (Math.abs(event.clientX - drag.x) > 40) this.nudge(event.clientX < drag.x ? 1 : -1);
  }

  private onScroll() {
    const moved = window.scrollY - this.scrollY;
    this.scrollY = window.scrollY;
    // Um salto do menu não é um empurrão
    if (this.raf && Math.abs(moved) < 400) this.wall.scroll(moved);
  }
}

function photoAt(event: Event): number | null {
  const button = event.target instanceof Element && event.target.closest("[data-photo]");
  return button ? Number(button.getAttribute("data-photo")) : null;
}
