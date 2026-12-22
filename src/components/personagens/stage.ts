import { append, appendHidden } from "./dom";
import styles from "./personagens.module.css";

/** Altura da linha do chão a partir da base do palco. */
export const GROUND = 24;
const MAX_STEP = 0.033;

interface StageOptions {
  onFrame: (dt: number, now: number, elapsed: number) => void;
  /** 60% do palco apareceu pela primeira vez. */
  onStart?: () => void;
  /** A janela mudou de largura: `move` leva um x antigo para o lugar novo. */
  onResize: (move: (x: number) => number) => void;
  /** Mantém o relógio andando com o palco fora da tela. */
  runsOffscreen?: () => boolean;
  /** Movimento reduzido: um desenho parado, refeito só quando a janela muda. */
  still?: boolean;
}

const scaleFor = (width: number) => (width >= 600 ? 1.05 : 0.82);

/**
 * Um palco com relógio próprio: fora da tela o tempo para, e a cena espera a
 * pessoa voltar. As medidas são lidas uma vez por quadro, antes de desenhar.
 */
export class Stage {
  readonly root: HTMLDivElement;
  width = 0;
  height = 0;
  scale = 1;
  /** Linha do chão e altura da janela, em pixels da janela. */
  groundTop = 0;
  viewport = 0;
  clock = 0;
  visible = false;
  /** Segundos em que o roteiro fica parado, com os personagens ainda vivos. */
  hold = 0;

  private queue: { at: number; resolve: () => void }[] = [];
  private raf = 0;
  private last = 0;
  private paused = false;
  private started = false;
  private readonly lifetime = new AbortController();
  private readonly observer: IntersectionObserver | ResizeObserver;

  constructor(
    private readonly host: HTMLElement,
    private readonly options: StageOptions,
  ) {
    this.root = append(host, "div", styles.scene);
    this.measure();
    if (options.still) {
      const resized = new ResizeObserver(() => this.drawStill());
      resized.observe(host);
      this.observer = resized;
      return;
    }

    const seen = new IntersectionObserver(
      ([entry]) => {
        this.visible = entry.isIntersecting;
        if (entry.intersectionRatio >= 0.6 && !this.started) {
          this.started = true;
          options.onStart?.();
        }
        this.sync();
      },
      { threshold: [0, 0.6] },
    );
    seen.observe(host);
    this.observer = seen;
    document.addEventListener("visibilitychange", () => this.sync(), {
      signal: this.signal,
    });
  }

  /** Encerra todos os ouvintes ligados à cena. */
  get signal(): AbortSignal {
    return this.lifetime.signal;
  }

  /** Fator das distâncias e velocidades da cena. */
  get k(): number {
    return this.scale / 1.5;
  }

  /** y, dentro do palco, da linha do chão. */
  get groundY(): number {
    return this.height - GROUND;
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.sync();
  }

  /** Espera no relógio da cena, não no do computador. */
  sleep(seconds: number): Promise<void> {
    return new Promise((resolve) =>
      this.queue.push({ at: this.clock + seconds, resolve }),
    );
  }

  /** `y` é a altura em relação à linha do chão. */
  hearts(x: number, y: number, count: number) {
    for (let i = 0; i < count; i += 1) {
      const heart = appendHidden(this.root, "div", styles.heart, "♥");
      heart.style.left = `${x - 10 + Math.random() * 50 - 25}px`;
      heart.style.top = `${this.groundY + y}px`;
      heart.style.animationDelay = `${i * 160}ms`;
      heart.addEventListener("animationend", () => heart.remove());
    }
  }

  destroy() {
    this.lifetime.abort();
    this.observer.disconnect();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.queue = [];
    this.root.remove();
  }

  private drawStill() {
    this.measure();
    this.options.onFrame(1, 1, 0);
  }

  private shouldRun(): boolean {
    if (this.options.still || this.signal.aborted) return false;
    if (this.paused || document.hidden) return false;
    if (this.visible) return true;
    return this.options.runsOffscreen?.() ?? false;
  }

  private sync() {
    if (!this.shouldRun()) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else if (!this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  private measure() {
    const box = this.host.getBoundingClientRect();
    const before = this.width;
    this.height = box.height;
    this.groundTop = box.top + box.height - GROUND;
    this.viewport = window.innerHeight;
    if (box.width === before) return;
    this.width = box.width;
    this.scale = scaleFor(window.innerWidth);
    if (!before) return;
    // Quem espera fora do palco continua fora; o resto acompanha o meio
    this.options.onResize((x) => {
      if (x < 0) return x;
      return x + (box.width - before) * (x > before ? 1 : 0.5);
    });
  }

  private frame = (time: number) => {
    this.raf = 0;
    if (!this.shouldRun()) return;
    this.measure();
    const elapsed = Math.max(0.001, (time - this.last) / 1000);
    const dt = Math.min(MAX_STEP, elapsed);
    this.last = time;
    if (this.hold > 0) this.hold -= dt;
    else {
      this.clock += dt;
      const ready = this.queue.filter((item) => item.at <= this.clock);
      this.queue = this.queue.filter((item) => item.at > this.clock);
      for (const item of ready) item.resolve();
    }
    this.options.onFrame(dt, time / 1000, elapsed);
    this.raf = requestAnimationFrame(this.frame);
  };
}
