/** Esperas, em ms, antes de baixar de novo o que falhou. */
const WAITS = [1000, 3000, 8000];

/** Novas tentativas de um download: três seguidas, e mais quando a conexão ou a página volta. */
export class Retry {
  /** Falhou e ainda não foi pedido de novo. */
  waiting = false;
  private failures = 0;
  private timer = 0;
  private readonly lifetime = new AbortController();

  constructor(private readonly attempt: () => void) {
    const { signal } = this.lifetime;
    const back = () => {
      if (!document.hidden) this.now();
    };
    window.addEventListener("online", back, { signal });
    window.addEventListener("pageshow", back, { signal });
    document.addEventListener("visibilitychange", back, { signal });
  }

  /** Agenda a próxima tentativa. Devolve `false` quando as seguidas acabaram. */
  failed(): boolean {
    window.clearTimeout(this.timer);
    this.waiting = true;
    const wait = WAITS[this.failures];
    if (wait === undefined) return false;
    this.failures += 1;
    this.timer = window.setTimeout(() => this.run(), wait);
    return true;
  }

  /** Tenta já, se estava esperando, e recomeça a conta. */
  now() {
    if (!this.waiting) return;
    this.failures = 0;
    this.run();
  }

  stop() {
    window.clearTimeout(this.timer);
    this.waiting = false;
    this.lifetime.abort();
  }

  private run() {
    window.clearTimeout(this.timer);
    this.waiting = false;
    this.attempt();
  }
}
