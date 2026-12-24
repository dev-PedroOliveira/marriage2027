/** Os dias das cartas do varal, contados em Brasília (UTC-3, sem horário de verão). */

const DAY_MS = 86_400_000;
const BRASILIA_MS = 3 * 3_600_000;

const dayOf = (ms: number) => Math.floor((ms - BRASILIA_MS) / DAY_MS);

export const today = () => dayOf(Date.now());
export const dayOfDate = (iso: string) => dayOf(Date.parse(iso));

/** Avisa na virada da meia-noite, e quando a pessoa volta para a página. */
export function subscribeToday(callback: () => void): () => void {
  let timer = 0;
  const wait = () => {
    const left = DAY_MS - ((Date.now() - BRASILIA_MS) % DAY_MS);
    timer = window.setTimeout(() => {
      callback();
      wait();
    }, left + 50);
  };
  wait();
  // Com o celular bloqueado, o relógio da página para
  const back = () => {
    window.clearTimeout(timer);
    callback();
    wait();
  };
  document.addEventListener("visibilitychange", back);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", back);
  };
}

const dayAndMonth = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
  timeZone: "America/Sao_Paulo",
});

/** "14 de abril", "1º de janeiro": conforme o navegador, o "º" vem ou não */
export const formatDay = (iso: string) =>
  dayAndMonth.format(new Date(iso)).replace(/^1º? /, "1º ");

/* ---------- Quais já foram abertas, só neste aparelho ---------- */

const KEY = "noiva2026-cartas-v1";
const NONE: string[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached = NONE;

function parse(raw: string | null): string[] {
  try {
    const saved: unknown = raw === null ? null : JSON.parse(raw);
    return Array.isArray(saved)
      ? saved.filter((id): id is string => typeof id === "string")
      : NONE;
  } catch {
    return NONE;
  }
}

export function getOpened(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw !== cachedRaw) {
      cached = parse(raw);
      cachedRaw = raw;
    }
  } catch {
    // Sem localStorage, vale o que foi aberto nesta visita
  }
  return cached;
}

export const getServerOpened = () => NONE;

export function subscribeOpened(callback: () => void): () => void {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

export function markOpened(id: string) {
  const opened = getOpened();
  if (opened.includes(id)) return;
  cached = [...opened, id];
  const raw = JSON.stringify(cached);
  try {
    window.localStorage.setItem(KEY, raw);
    cachedRaw = raw;
  } catch {
    // Sem localStorage, vale só nesta visita
  }
  listeners.forEach((listener) => listener());
}
