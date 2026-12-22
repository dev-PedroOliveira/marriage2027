/** O que os componentes React conhecem de uma cena em andamento. */
export interface Scene {
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

export interface SceneOptions {
  /** `prefers-reduced-motion`: personagens parados. */
  still: boolean;
  /** Sem WebGL ou contexto perdido: a cena deve sumir. */
  onFail: () => void;
}
