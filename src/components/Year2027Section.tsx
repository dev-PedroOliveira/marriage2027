"use client";

import {
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { Check, Eye, EyeOff, Lock, Plus, Unlock } from "lucide-react";
import {
  INITIAL_TIME_CAPSULES,
  INITIAL_YEAR_GOALS,
  type YearGoal,
} from "@/data/couple";

const GOALS_STORAGE_KEY = "noiva2026-goals-v1";
const goalListeners = new Set<() => void>();
let cachedGoalsRaw: string | null | undefined = undefined;
let cachedGoalsValue: YearGoal[] = INITIAL_YEAR_GOALS;

function getClientGoals(): YearGoal[] {
  if (typeof window === "undefined") {
    return INITIAL_YEAR_GOALS;
  }
  try {
    const raw = window.localStorage.getItem(GOALS_STORAGE_KEY);
    if (raw === cachedGoalsRaw) {
      return cachedGoalsValue;
    }
    cachedGoalsRaw = raw;
    if (!raw) {
      cachedGoalsValue = INITIAL_YEAR_GOALS;
      return cachedGoalsValue;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      cachedGoalsValue = parsed as YearGoal[];
      return cachedGoalsValue;
    }
  } catch {
    // Fallback to initial goals on invalid JSON or storage restrictions
  }
  cachedGoalsValue = INITIAL_YEAR_GOALS;
  return cachedGoalsValue;
}

function getServerGoals(): YearGoal[] {
  return INITIAL_YEAR_GOALS;
}

function subscribeGoals(callback: () => void): () => void {
  goalListeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === GOALS_STORAGE_KEY) {
      cachedGoalsRaw = undefined;
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    goalListeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function persistGoals(next: YearGoal[]) {
  const serialized = JSON.stringify(next);
  cachedGoalsRaw = serialized;
  cachedGoalsValue = next;
  try {
    window.localStorage.setItem(GOALS_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage errors in restricted environments
  }
  goalListeners.forEach((listener) => listener());
}

// Timestamp estável no cliente para checagem de desbloqueio sem divergência SSR/CSR
let clientSnapshotNow: number | null = null;
function subscribeNoop(): () => void {
  return () => {};
}
function getClientNowSnapshot(): number {
  if (clientSnapshotNow === null) {
    clientSnapshotNow = Date.now();
  }
  return clientSnapshotNow;
}
function getServerNowSnapshot(): null {
  return null;
}

function formatUnlockDate(iso: string): string {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return iso;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

export function Year2027Section() {
  const now = useSyncExternalStore(
    subscribeNoop,
    getClientNowSnapshot,
    getServerNowSnapshot,
  );
  const goals = useSyncExternalStore(
    subscribeGoals,
    getClientGoals,
    getServerGoals,
  );

  const [previewUnlocked, setPreviewUnlocked] = useState(false);
  const [openCapsules, setOpenCapsules] = useState<Record<string, boolean>>({});
  const [newGoalTitle, setNewGoalTitle] = useState("");

  const toggleCapsuleOpen = (id: string) => {
    setOpenCapsules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleGoal = (id: string) => {
    const next = goals.map((goal) =>
      goal.id === id ? { ...goal, done: !goal.done } : goal,
    );
    persistGoals(next);
  };

  const handleAddGoal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newGoalTitle.trim();
    if (!trimmed) return;

    const nextGoal: YearGoal = {
      id: `goal-${Date.now()}`,
      title: trimmed,
      category: "Nosso plano",
      done: false,
    };
    persistGoals([...goals, nextGoal]);
    setNewGoalTitle("");
  };

  const completedCount = goals.filter((goal) => goal.done).length;
  const progressPercent =
    goals.length > 0 ? Math.round((completedCount / goals.length) * 100) : 0;

  return (
    <section
      id="2027"
      className="scroll-mt-20 border-t border-[var(--border)] px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-5xl">
        {/* Cabeçalho centralizado */}
        <header className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-strong)]">
            2027 · O NOSSO ANO
          </span>

          <h2 className="mt-5 font-serif text-4xl font-normal tracking-tight text-[var(--text-primary)] sm:text-5xl">
            Cápsulas &amp; Planos de 2027
          </h2>
        </header>

        {/* Bloco A — Cápsulas do Tempo */}
        <div className="mt-14">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-2xl font-normal text-[var(--text-primary)] sm:text-3xl">
                Cápsulas do Tempo
              </h3>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Mensagens guardadas para cada marco até o nosso 9 de agosto.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPreviewUnlocked((prev) => !prev)}
              aria-pressed={previewUnlocked}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)] ${
                previewUnlocked
                  ? "border-[var(--accent-strong)] bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--accent-strong)] hover:text-[var(--text-primary)]"
              }`}
            >
              {previewUnlocked ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Prévia do Pedro
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {INITIAL_TIME_CAPSULES.map((capsule) => {
              const unlockMs = new Date(capsule.unlockDateIso).getTime();
              const isDateUnlocked = now !== null && now >= unlockMs;
              const isUnlocked = isDateUnlocked || previewUnlocked;
              const isOpen = Boolean(openCapsules[capsule.id]);

              return (
                <article
                  key={capsule.id}
                  data-ledge={`capsule-${capsule.id}`}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-[0_6px_24px_rgba(19,37,62,0.03)] transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--accent-strong)]">
                        {isUnlocked ? (
                          <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {isUnlocked
                          ? "Desbloqueada"
                          : `Abre em ${formatUnlockDate(capsule.unlockDateIso)}`}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                        {formatUnlockDate(capsule.unlockDateIso)}
                      </span>
                    </div>

                    <h4 className="mt-3 font-serif text-2xl font-normal text-[var(--text-primary)]">
                      {capsule.title}
                    </h4>

                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {capsule.previewHint}
                    </p>

                    {isUnlocked && isOpen && (
                      <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm leading-relaxed text-[var(--text-primary)]">
                        {capsule.message}
                      </div>
                    )}
                  </div>

                  <div className="mt-5">
                    {isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => toggleCapsuleOpen(capsule.id)}
                        aria-expanded={isOpen}
                        className="inline-flex cursor-pointer items-center rounded-full border border-[var(--accent-strong)]/40 bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--accent-strong)] transition-colors hover:bg-[var(--accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)]"
                      >
                        {isOpen ? "Fechar cápsula" : "Abrir cápsula"}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-secondary)]">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        Bloqueada até {formatUnlockDate(capsule.unlockDateIso)}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Bloco B — Planos de 2027 (Checklist interativo) */}
        <div
          data-ledge="goals-card"
          className="mt-12 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-sm sm:p-8"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h3 className="font-serif text-2xl font-normal text-[var(--text-primary)] sm:text-3xl">
                Planos de 2027
              </h3>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Nossa lista viva de sonhos para realizar juntos antes e depois do sim.
              </p>
            </div>

            <span className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--accent-strong)]">
              {completedCount} / {goals.length} concluídos
            </span>
          </div>

          {/* Barra de progresso */}
          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progresso dos planos de 2027"
            className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface)]"
          >
            <div
              className="h-full rounded-full bg-[var(--accent-strong)] transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Lista de metas */}
          <ul className="mt-6 space-y-2.5">
            {goals.map((goal) => (
              <li key={goal.id}>
                <button
                  type="button"
                  onClick={() => toggleGoal(goal.id)}
                  aria-pressed={goal.done}
                  className="flex w-full cursor-pointer items-start gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/65 px-4 py-3.5 text-left transition-colors hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)]"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      goal.done
                        ? "border-[var(--accent-strong)] bg-[var(--accent-strong)] text-[var(--accent-foreground)]"
                        : "border-[var(--border)] bg-[var(--bg-elevated)] text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span
                      className={`block text-sm leading-snug sm:text-base ${
                        goal.done
                          ? "text-[var(--text-secondary)] line-through"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {goal.title}
                    </span>
                    <span className="mt-1 inline-block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-secondary)]">
                      {goal.category}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {/* Formulário para adicionar nova meta */}
          <form
            onSubmit={handleAddGoal}
            className="mt-6 flex flex-col gap-2.5 sm:flex-row"
          >
            <label htmlFor="new-goal-input" className="sr-only">
              Adicionar novo plano para 2027
            </label>
            <input
              id="new-goal-input"
              type="text"
              value={newGoalTitle}
              onChange={(event) => setNewGoalTitle(event.target.value)}
              placeholder="Adicionar um novo plano nosso para 2027..."
              className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/80 focus-visible:border-[var(--accent-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)] sm:flex-1"
            />
            <button
              type="submit"
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent-strong)] px-5 text-sm font-medium text-[var(--accent-foreground)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-elevated)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Adicionar
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
