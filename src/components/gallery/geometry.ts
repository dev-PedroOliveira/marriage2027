/** Uma foto colada na parede, em pixels; (0, 0) é o canto de cima da galeria. */
export interface Quad {
  photo: number;
  /** Centro na altura e lugar ao longo da curva, em radianos. */
  y: number;
  turn: number;
  w: number;
  h: number;
}

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Space {
  width: number;
  height: number;
  phone: boolean;
}

/** De onde se olha e a curva da parede. */
export interface View {
  x: number;
  y: number;
  /** Do olho até o fundo da parede. */
  distance: number;
  radius: number;
  /** Até que ângulo a parede aparece na tela. */
  limit: number;
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
export const mod = (value: number, size: number) => ((value % size) + size) % size;
/** Aproxima `value` do alvo sem depender do número de quadros. */
export const ease = (value: number, target: number, dt: number, speed: number) =>
  target + (value - target) * Math.exp(-dt * speed);

/** Retângulo da parte da foto que está na tela, já com a perspectiva. */
export function project(quad: Quad, view: View): Rect {
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  for (const side of [-0.5, 0.5]) {
    const angle = clamp(quad.turn + (quad.w * side) / view.radius, -view.limit, view.limit);
    const nearer = view.radius * (1 - Math.cos(angle));
    const scale = view.distance / Math.max(1, view.distance - nearer);
    const x = view.x + view.radius * Math.sin(angle) * scale;
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.min(box.top, view.y + (quad.y - quad.h / 2 - view.y) * scale);
    box.bottom = Math.max(box.bottom, view.y + (quad.y + quad.h / 2 - view.y) * scale);
  }
  return box;
}
