const HALF = Math.PI;
/** Pixels até o gesto virar um arraste. */
const DRAG_START = 6;
/** Radianos por segundo: a partir daqui, um movimento curto já vira a carta. */
const FLICK = 2.2;
const FASTEST = 22;

export interface Pose {
  /** Em torno do eixo vertical. */
  turn: number;
  /** Para a frente e para trás, com o mouse. */
  tip: number;
  /** O balanço no fio. */
  roll: number;
}

interface Grip {
  x: number;
  y: number;
  /** Ângulo de quando a pessoa pegou a carta. */
  from: number;
  far: number;
  at: number;
  speed: number;
}

/** Uma carta pendurada: gira com o dedo, tem inércia e assenta na frente ou no verso. */
export class CardMotion {
  private angle = 0;
  private speed = 0;
  private goal = 0;
  private swing = 0;
  private swingSpeed = 0;
  private mouse = { x: 0, y: 0, goalX: 0, goalY: 0 };
  private grip: Grip | null = null;
  /** O último gesto foi um arraste: o clique que vem dele não conta. */
  dragged = false;

  constructor(
    private readonly order: number,
    /** Movimento reduzido: troca de lado direto, sem balanço. */
    private readonly still: boolean,
  ) {}

  get onBack() {
    return Math.abs(Math.round(this.goal / HALF)) % 2 === 1;
  }

  flip() {
    this.goal += this.onBack ? -HALF : HALF;
    if (this.still) this.angle = this.goal;
  }

  /** Um empurrãozinho, que volta sozinho: mostra que a carta vira. */
  nudge() {
    if (!this.grip && this.goal === 0 && !this.still) this.speed = 9.5;
  }

  /** Mouse sobre a carta, de -0.5 a 0.5 em cada eixo. */
  lean(x: number, y: number) {
    if (this.still) return;
    this.mouse.goalX = x;
    this.mouse.goalY = y;
  }

  grab(x: number, y: number) {
    this.dragged = false;
    this.speed = 0;
    this.grip = { x, y, from: this.angle, far: 0, at: performance.now(), speed: 0 };
  }

  /** `width`: a da carta. Uma largura inteira de arraste dá meia-volta. */
  drag(x: number, y: number, width: number) {
    const { grip } = this;
    if (!grip) return;
    const now = performance.now();
    const passed = Math.max(now - grip.at, 1) / 1000;
    const next = grip.from + ((x - grip.x) / width) * HALF * 1.05;
    grip.far = Math.max(grip.far, Math.hypot(x - grip.x, y - grip.y));
    grip.speed = grip.speed * 0.6 + ((next - this.angle) / passed) * 0.4;
    grip.at = now;
    this.angle = next;
    this.speed = grip.speed; // Inclina a carta no fio durante o arraste
    if (grip.far >= DRAG_START) this.dragged = true;
  }

  release() {
    const { grip } = this;
    if (!grip) return;
    this.grip = null;
    if (!this.dragged) {
      this.speed = 0;
      if (this.still) this.angle = this.goal;
      return;
    }
    const speed = performance.now() - grip.at > 90 ? 0 : grip.speed;
    const start = Math.round(grip.from / HALF) * HALF;
    const turned = this.angle - start;
    const way =
      Math.abs(speed) > FLICK
        ? Math.sign(speed)
        : Math.abs(turned) > HALF * 0.33
          ? Math.sign(turned)
          : 0;
    // Jogada com muita força, passa de meia-volta
    const force = Math.min(Math.abs(speed) / FASTEST, 1) * 0.9;
    const halves = Math.max(1, Math.round(Math.abs(turned) / HALF + force));
    this.goal = start + way * halves * HALF;
    this.speed = Math.min(FASTEST, Math.max(-FASTEST, speed));
    if (this.still) {
      this.angle = this.goal;
      this.speed = 0;
    }
  }

  step(dt: number) {
    if (this.grip) {
      this.speed *= Math.exp(-5 * dt); // Segurada parada, volta ao prumo
    } else {
      for (let i = 0; i < 2; i++) {
        this.speed += (((this.goal - this.angle) * 46 - this.speed * 7.4) * dt) / 2;
        this.angle += (this.speed * dt) / 2;
      }
    }
    // Girar também faz a carta balançar no fio
    this.swingSpeed += (-this.swing * 60 - this.swingSpeed * 4.2 - this.speed * 0.55) * dt;
    this.swing += this.swingSpeed * dt;
    const { mouse } = this;
    const near = 1 - Math.exp(-7 * dt);
    mouse.x += (mouse.goalX - mouse.x) * near;
    mouse.y += (mouse.goalY - mouse.y) * near;
  }

  pose(seconds: number, free: boolean): Pose {
    if (this.still) return { turn: this.angle, tip: 0, roll: 0 };
    const { order, mouse } = this;
    const breeze = Math.sin(seconds * 1.15 + order * 1.7) * (free ? 0.022 : 0.009);
    return {
      turn: this.angle + mouse.x * 0.3 + Math.sin(seconds * 0.8 + order * 2.1) * 0.035,
      tip: mouse.y * 0.16,
      roll: this.swing * 0.05 + breeze,
    };
  }
}
