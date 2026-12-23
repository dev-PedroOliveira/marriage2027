import { initialPlans, newPlanId, type Plan } from "./plans";

/**
 * O que mudou só neste aparelho. Guardar as diferenças, e não a lista, faz os
 * planos publicados depois aparecerem também para quem já mexeu.
 */
export interface LocalChanges {
  done: string[];
  removed: string[];
  added: Plan[];
}

const KEY = "noiva2026-planos-v2";
/** Guardava a lista inteira, com `done` em cada plano. */
const OLD_KEY = "noiva2026-goals-v1";

const NONE: LocalChanges = { done: [], removed: [], added: [] };

/* ---------- Leitura ---------- */

const asList = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];
const isText = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

function asPlans(value: unknown): (Plan & { done: boolean })[] {
  return asList(value).flatMap((item) => {
    const { id, title, done } = (item ?? {}) as Record<string, unknown>;
    return isText(id) && isText(title) ? { id, title, done: done === true } : [];
  });
}

function parse(raw: string | null): unknown {
  try {
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

function fromOldList(saved: unknown): LocalChanges {
  const plans = asPlans(saved);
  const initial = new Set(initialPlans().map(({ id }) => id));
  return {
    done: plans.flatMap(({ id, done }) => (done ? id : [])),
    removed: [],
    added: plans.flatMap(({ id, title }) =>
      initial.has(id) ? [] : { id, title },
    ),
  };
}

export function readChanges(raw: string | null, oldRaw: string | null): LocalChanges {
  const saved = parse(raw);
  if (typeof saved !== "object" || saved === null) {
    return fromOldList(parse(oldRaw));
  }
  const { done, removed, added } = saved as Record<string, unknown>;
  return {
    done: asList(done).filter(isText),
    removed: asList(removed).filter(isText),
    added: asPlans(added).map(({ id, title }) => ({ id, title })),
  };
}

/* ---------- Lista na tela ---------- */

export interface ShownPlan extends Plan {
  done: boolean;
}

/** Os publicados e, depois deles, os adicionados aqui. */
export function mergePlans(published: Plan[], changes: LocalChanges): ShownPlan[] {
  const ids = new Set(published.map(({ id }) => id));
  return [...published, ...changes.added.filter(({ id }) => !ids.has(id))]
    .filter(({ id }) => !changes.removed.includes(id))
    .map(({ id, title }) => ({ id, title, done: changes.done.includes(id) }));
}

/* ---------- Mudanças ---------- */

const without = (list: string[], id: string) => list.filter((it) => it !== id);

export const toggleDone = (changes: LocalChanges, id: string): LocalChanges => ({
  ...changes,
  done: changes.done.includes(id)
    ? without(changes.done, id)
    : [...changes.done, id],
});

export const addPlan = (changes: LocalChanges, title: string): LocalChanges => ({
  ...changes,
  added: [...changes.added, { id: newPlanId(), title }],
});

/** O removido continua guardado, marcado como tal, para dar para desfazer. */
export const removePlan = (changes: LocalChanges, id: string): LocalChanges => ({
  ...changes,
  removed: [...without(changes.removed, id), id],
});

export const restorePlan = (changes: LocalChanges, id: string): LocalChanges => ({
  ...changes,
  removed: without(changes.removed, id),
});

/* ---------- Armazenamento ---------- */

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached = NONE;

export function getChanges(): LocalChanges {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw !== cachedRaw) {
      cached = readChanges(raw, window.localStorage.getItem(OLD_KEY));
      cachedRaw = raw;
    }
  } catch {
    // Sem localStorage, vale o que mudou nesta visita
  }
  return cached;
}

export const getServerChanges = () => NONE;

export function subscribeChanges(callback: () => void): () => void {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

export function saveChanges(next: LocalChanges) {
  const raw = JSON.stringify(next);
  cached = next;
  try {
    window.localStorage.setItem(KEY, raw);
    cachedRaw = raw;
  } catch {
    // Sem localStorage, a mudança vale só nesta visita
  }
  listeners.forEach((listener) => listener());
}
