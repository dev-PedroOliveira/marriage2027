import { breezeIs, subscribeBreeze } from "./breeze";

/** Um quadrado do desenho das flores: cada pétala usa um pedaço dele. */
const CELL = 100;
/** Onde começa cada pétala no desenho e o contorno dela, canto a canto. */
const CUTS = [
  { x: 0, corners: [58, 46, 12, 46] },
  { x: 96, corners: [46, 58, 46, 12] },
  { x: 399, corners: [58, 46, 12, 46] },
];
const MOLD = 96;
/** Quanto elas podem sair da janela antes de voltar pelo outro lado. */
const EDGE = 60;

interface Petal {
  cut: number;
  /** De 0 a 1: as mais perto são maiores, mais rápidas e mais visíveis. */
  depth: number;
  size: number;
  x: number;
  y: number;
  speed: number;
  fall: number;
  phase: number;
  sway: number;
  angle: number;
  spin: number;
  /** Quanto dela aparece: some aos poucos quando a brisa cai pela metade. */
  shown: number;
}

const between = (min: number, max: number) => min + Math.random() * (max - min);

function cutPetals(atlas: HTMLImageElement): HTMLCanvasElement[] {
  return CUTS.map(({ x, corners }) => {
    const mold = document.createElement("canvas");
    mold.width = MOLD;
    mold.height = MOLD;
    const ctx = mold.getContext("2d");
    if (!ctx) throw new Error("canvas indisponível");
    ctx.beginPath();
    ctx.roundRect(0, 0, MOLD, MOLD, corners);
    ctx.clip();
    ctx.drawImage(atlas, x, 0, CELL, CELL, 0, 0, MOLD, MOLD);
    return mold;
  });
}

/** Uma brisa contínua de pétalas pela janela, com uma rajada entre uma parte e outra do site. */
export class PetalFlight {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly molds: HTMLCanvasElement[];
  private readonly lifetime = new AbortController();
  private readonly cleanups: (() => void)[] = [];
  private petals: Petal[] = [];
  private width = 0;
  private height = 0;
  private density = 1;
  private gust = 0;
  private scroll = 0;
  private raf = 0;
  private last = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    atlas: HTMLImageElement,
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas indisponível");
    this.ctx = ctx;
    this.molds = cutPetals(atlas);

    const resized = new ResizeObserver(() => this.measure());
    resized.observe(canvas);
    this.cleanups.push(() => resized.disconnect(), subscribeBreeze(() => this.sync()));
    document.addEventListener("visibilitychange", () => this.sync(), {
      signal: this.lifetime.signal,
    });
    this.watchParts();
    this.measure();
    this.sync();
  }

  destroy() {
    this.lifetime.abort();
    cancelAnimationFrame(this.raf);
    for (const cleanup of this.cleanups) cleanup();
  }

  /** Rajada quando outra parte do site chega ao meio da janela. */
  private watchParts() {
    let current: Element | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting || target === current) continue;
          if (current) this.gust = 1;
          current = target;
        }
      },
      { rootMargin: "-49% 0px" },
    );
    document.querySelectorAll("main section").forEach((part) => observer.observe(part));
    this.cleanups.push(() => observer.disconnect());
  }

  private measure() {
    const { canvas } = this;
    this.width = canvas.clientWidth;
    this.height = canvas.clientHeight;
    this.density = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(this.width * this.density);
    canvas.height = Math.round(this.height * this.density);
    const total = this.small ? 9 : Math.min(20, Math.round(this.width / 95));
    while (this.petals.length < total) {
      this.petals.push(this.grow(between(-40, this.width)));
    }
    this.petals.length = total;
    // Mudar o tamanho apaga o canvas
    this.draw();
  }

  private get small() {
    return this.width < 600;
  }

  private grow(x: number): Petal {
    const depth = Math.random();
    const { small } = this;
    return {
      cut: Math.floor(Math.random() * CUTS.length),
      depth,
      size: small ? between(15, 20) + depth * 13 : between(17, 23) + depth * 20,
      x,
      y: between(-0.1, 0.92) * this.height,
      speed: (small ? 26 : 46) * (0.7 + depth * 0.8),
      fall: between(5, 16) * (0.7 + depth * 0.6),
      phase: between(0, 6.3),
      sway: between(0.5, 1.1),
      angle: between(0, 6.3),
      spin: between(-0.7, 0.7),
      shown: 1,
    };
  }

  private sync() {
    const runs = !document.hidden && !breezeIs("stop");
    if (runs && !this.raf) {
      this.last = performance.now();
      this.scroll = window.scrollY;
      this.raf = requestAnimationFrame(this.frame);
    } else if (!runs && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    this.move(dt, now / 1000);
    this.draw();
  };

  private move(dt: number, seconds: number) {
    const { petals, height, width } = this;
    const scrolled = window.scrollY - this.scroll;
    this.scroll = window.scrollY;
    this.gust *= Math.exp(-dt * 0.75);
    const few = breezeIs("half") ? Math.ceil(petals.length / 2) : petals.length;
    const loop = height + EDGE * 2;

    petals.forEach((petal, i) => {
      petal.x += petal.speed * (1 + this.gust * 3.2) * dt;
      petal.y +=
        (petal.fall + Math.sin(seconds * petal.sway + petal.phase) * 14) * dt -
        scrolled * (0.35 + petal.depth * 0.45);
      petal.angle += petal.spin * (1 + this.gust * 2) * dt;
      // Também vale para os saltos do menu, que passam de várias janelas
      petal.y = ((((petal.y + EDGE) % loop) + loop) % loop) - EDGE;
      petal.shown += ((i < few ? 1 : 0) - petal.shown) * (1 - Math.exp(-2.5 * dt));
      if (petal.x > width + 50) petals[i] = { ...this.grow(between(-160, -40)), shown: petal.shown };
    });
  }

  private draw() {
    const { ctx, density, petals } = this;
    const seconds = this.last / 1000;
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    for (const petal of petals) {
      if (petal.shown < 0.02) continue;
      const { size } = petal;
      ctx.save();
      ctx.globalAlpha = (0.5 + petal.depth * 0.3) * petal.shown;
      ctx.translate(petal.x, petal.y);
      ctx.rotate(petal.angle);
      // Vira de perfil de tempos em tempos
      ctx.scale(1, 0.32 + 0.68 * Math.abs(Math.cos(seconds * petal.sway * 0.8 + petal.phase)));
      ctx.drawImage(this.molds[petal.cut], -size / 2, -size / 2, size, size);
      ctx.restore();
    }
  }
}
