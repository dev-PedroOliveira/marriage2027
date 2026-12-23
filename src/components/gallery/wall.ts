import type { StoryMedia } from "@/data/couple";
import { clamp, ease, mod, type Quad, type Space, type View } from "./geometry";

/**
 * Curva da parede e o trecho dela que cabe na tela, em larguras da tela, e
 * quanto a perspectiva aumenta as pontas. No computador elas viram uns 44 graus;
 * no celular, 27: a curva aparece sem espremer os rostos.
 */
const WIDE = { radius: 0.62, seen: 0.955, edge: 1.21 };
const PHONE = { radius: 1, seen: 0.96, edge: 1.125 };
const DISTANCE = 1.05;
const FEATURED = 3;
/** Pixels por segundo, na largura de um computador. */
const DRIFT = 27;
/** Ritmo do vai e vem das fileiras curtas. */
const SWING = 0.3;

interface Item {
  photo: number;
  w: number;
  h: number;
  /** Centro ao longo da parede, com a fileira parada. */
  at: number;
}

interface Row {
  items: Item[];
  /** Comprimento da fileira, com os espaços. */
  length: number;
  /** Dá a volta inteira; senão, vai e volta devagar. */
  loops: boolean;
  offset: number;
  speed: number;
  direction: 1 | -1;
  /** 0: centrada; -1 e 1: encostada na emenda, em cima e embaixo. */
  side: -1 | 0 | 1;
}

/** A pessoa está dentro de um cilindro de fotos, que gira devagar. */
export class Wall {
  view: View = { x: 0, y: 0, distance: 1, radius: 1, limit: 1 };
  /** Largura da maior foto na tela, para escolher o tamanho do arquivo. */
  detail = 300;
  private rows: Row[] = [];
  private space: Space = { width: 1, height: 1, phone: false };
  private gap = 14;
  private clock = 0;
  private dragging = false;
  private lookX = 0;
  private lookTarget = 0;
  private hovering = false;

  constructor(private readonly images: StoryMedia[]) {}

  private get shape() {
    return this.space.phone ? PHONE : WIDE;
  }

  private get seen(): number {
    return this.space.width * this.shape.seen;
  }

  /** Raio dos cantos das fotos. */
  get corner(): number {
    return this.space.phone ? 10 : 16;
  }

  layout(space: Space) {
    this.space = space;
    this.gap = space.phone ? 8 : 14;
    this.view = {
      x: space.width / 2,
      y: space.height / 2,
      distance: space.width * DISTANCE,
      radius: space.width * this.shape.radius,
      limit: this.shape.seen / 2 / this.shape.radius,
    };
    const before = this.rows;
    this.rows = this.arrange();
    this.rows.forEach((row, i) => {
      row.offset = before[i]?.offset ?? 0;
    });
    this.detail = Math.max(...this.rows.flatMap((row) => row.items.map(({ w }) => w)));
  }

  private arrange(): Row[] {
    const { height, phone } = this.space;
    const { edge } = this.shape;
    const total = this.images.length;
    const all = this.images.map((_, i) => i);
    const usable = height - 16;
    // No celular, com menos fotos, só se as duas fileiras saírem grandes
    const enough = phone ? (total >= 16 ? 290 : 380) : 330;
    if (total >= (phone ? 5 : 16) && usable >= enough) {
      const tall = (usable / edge - this.gap) / 2;
      const [, second, third] = all;
      const rest = all.slice(FEATURED);
      const top = [0, ...rest.filter((_, i) => i % 2 === 0)];
      const bottom = [second, third, ...rest.filter((_, i) => i % 2 === 1)];
      return [this.row(top, tall, -1), this.row(bottom, tall, 1)];
    }
    // Uma fileira: no celular, tão alta quanto couber; no computador, com umas sete na tela
    const wanted = 7;
    const average = all.reduce((sum, i) => sum + this.aspect(i), 0) / total;
    const many =
      !phone && total >= wanted ? this.seen / (wanted - 1.4) - this.gap : Infinity;
    const most = Math.min(usable / 1.06, many / average / 0.86);
    const row = this.row(all, most, 0);
    // Só quem chega às pontas cresce com a perspectiva
    return row.length < this.seen * 0.6
      ? [row]
      : [this.row(all, Math.min(usable / edge, most), 0)];
  }

  /** A proporção da própria foto; só as muito compridas são cortadas. */
  private aspect(photo: number): number {
    const { width, height } = this.images[photo];
    return clamp(width / height, 0.62, this.space.phone ? 1 : 1.4);
  }

  /** A primeira no centro, a segunda à direita, a terceira à esquerda; depois, em volta. */
  private row(photos: number[], tall: number, side: Row["side"]): Row {
    const items = photos.map((photo) => {
      const h = photo < FEATURED ? tall : tall * (this.space.phone ? 0.9 : 0.83);
      return { photo, h, w: h * this.aspect(photo), at: 0 };
    });
    const [first, second, third, ...rest] = items;
    const order = third
      ? [third, first, second, ...rest]
      : items;
    let at = 0;
    for (const item of order) {
      item.at = at + item.w / 2;
      at += item.w + this.gap;
    }
    const widest = Math.max(...items.map(({ w }) => w));
    const loops = at >= this.seen + widest;
    // Dando a volta, o centro é a foto escolhida; sem volta, é o meio da fileira
    const middle = loops ? first.at : (at - this.gap) / 2;
    for (const item of order) item.at -= middle;
    if (loops) for (const item of order) item.at = mod(item.at + at / 2, at) - at / 2;
    return {
      items: order,
      length: at,
      loops,
      offset: 0,
      speed: 0,
      direction: side === 1 ? 1 : -1,
      side,
    };
  }

  /** Até onde uma fileira curta pode ir para cada lado. */
  private reach(row: Row): number {
    return Math.max(this.space.phone ? 14 : 34, (row.length - this.seen) / 2 + 26);
  }

  /** `pace`: 1 é o passo normal; perto de 0, quase parado. */
  step(dt: number, pace: number) {
    this.clock += dt * pace;
    this.lookX = ease(this.lookX, this.lookTarget, dt, 2.5);
    const drift = DRIFT * clamp(this.space.width / 1366, 0.55, 1.3) * pace * (this.hovering ? 0.3 : 1);
    for (const row of this.rows) {
      if (this.dragging) continue;
      if (row.loops) {
        row.speed = ease(row.speed, row.direction * drift, dt, 1.5);
        row.offset += row.speed * dt;
        continue;
      }
      const reach = this.reach(row);
      const rest = Math.sin(this.clock * SWING + (row.side + 1)) * reach * 0.8 * row.direction;
      row.speed = ease(row.speed, 0, dt, 2.2);
      row.offset += row.speed * dt;
      row.offset = ease(row.offset, rest, dt, Math.abs(row.speed) > 30 ? 0.2 : 0.9 * Math.max(pace, 0.02));
      row.offset = clamp(row.offset, -reach * 1.5, reach * 1.5);
    }
  }

  /** O que está na tela, do meio para as pontas, que ficam mais perto. */
  quads(): Quad[] {
    const { height } = this.space;
    const quads: Quad[] = [];
    const limit = this.seen / 2 + 40;
    for (const row of this.rows) {
      for (const { photo, w, h, at } of row.items) {
        let along = at + row.offset - this.lookX * this.space.width * 0.015;
        if (row.loops) along = mod(along + row.length / 2, row.length) - row.length / 2;
        if (Math.abs(along) - w / 2 > limit) continue;
        quads.push({
          photo,
          y: height / 2 + row.side * (h / 2 + this.gap / 2),
          turn: along / this.view.radius,
          w,
          h,
        });
      }
    }
    return quads.sort((a, b) => Math.abs(a.turn) - Math.abs(b.turn));
  }

  /** As próximas a aparecer, para já carregar. */
  upcoming(): number[] {
    const next: [number, number][] = [];
    for (const row of this.rows) {
      for (const { photo, w, at } of row.items) {
        let along = at + row.offset;
        if (row.loops) along = mod(along + row.length / 2, row.length) - row.length / 2;
        const outside = Math.abs(along) - w / 2 - this.seen / 2;
        if (outside > 0 && outside < this.seen * 0.45) next.push([outside, photo]);
      }
    }
    return next.sort(([a], [b]) => a - b).map(([, photo]) => photo);
  }

  drag(dx: number) {
    this.dragging = true;
    for (const row of this.rows) {
      const reach = this.reach(row) * 1.2;
      const past = !row.loops && Math.abs(row.offset) > reach && Math.sign(row.offset) === Math.sign(dx);
      row.offset += past ? dx * 0.25 : dx;
      row.speed = 0;
    }
  }

  release(velocity: number) {
    this.dragging = false;
    for (const row of this.rows) row.speed = clamp(velocity, -3200, 3200);
  }

  scroll(dy: number) {
    const limit = this.space.width * 0.55;
    for (const row of this.rows) {
      const push = row.direction * Math.abs(dy) * 1.1;
      row.speed = clamp(row.speed + push, -limit, limit);
    }
  }

  /** Setas: 1 avança, -1 volta. */
  nudge(step: 1 | -1, still: boolean) {
    const jump = this.space.width * 0.42;
    for (const row of this.rows) {
      if (still) {
        row.offset -= step * jump;
        if (!row.loops) row.offset = clamp(row.offset, -this.reach(row), this.reach(row));
      } else {
        // Com o atrito de step(), dá perto de `jump`
        row.speed = -step * jump * (row.loops ? 1.5 : 2.2);
      }
    }
  }

  hover(photo: number | null) {
    this.hovering = photo !== null;
  }

  /** Ponto de vista do mouse, de -1 a 1. */
  look(x: number) {
    this.lookTarget = x;
  }
}
