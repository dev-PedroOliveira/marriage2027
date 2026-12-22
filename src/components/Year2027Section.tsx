"use client";

import {
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { Check, Lock } from "lucide-react";
import {
  INITIAL_TIME_CAPSULES,
  INITIAL_YEAR_GOALS,
  type YearGoal,
} from "@/data/couple";
import { WeddingPlace } from "./WeddingPlace";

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

  return (
    <section id="2027" className="scroll-mt-16 pb-12 sm:pb-16">
      <WeddingPlace />
      <div className="mx-auto mt-10 max-w-3xl px-5 sm:mt-14 sm:px-8 md:px-0">
        <header className="text-center">
          <h2 className="font-title text-[2.5rem] leading-[1.05] font-normal text-accent-strong sm:text-6xl">
            2027, o nosso ano
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-text-secondary sm:text-lg">
            Quatro mensagens guardadas para você abrir no dia certo, até o nosso
            9 de agosto.
          </p>
          {/* Só no computador do Pedro: em produção, abriria as surpresas antes da hora */}
          {process.env.NODE_ENV === "development" && (
            <button
              type="button"
              onClick={() => setPreviewUnlocked((prev) => !prev)}
              aria-pressed={previewUnlocked}
              className="mt-4 cursor-pointer py-2 text-sm text-accent-strong underline underline-offset-4"
            >
              {previewUnlocked ? "Sair da prévia" : "Prévia do Pedro"}
            </button>
          )}
        </header>

        {/* Cápsulas do tempo */}
        <ul className="mt-10 border-t border-border">
          {INITIAL_TIME_CAPSULES.map((capsule) => {
            const unlockMs = new Date(capsule.unlockDateIso).getTime();
            const isUnlocked =
              previewUnlocked || (now !== null && now >= unlockMs);
            const isOpen = isUnlocked && Boolean(openCapsules[capsule.id]);

            return (
              <li key={capsule.id} className="border-b border-border py-7">
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
                  <div className="min-w-0 flex-1 basis-64">
                    <h3 className="font-title text-[1.625rem] leading-tight font-normal">
                      {capsule.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                      {capsule.previewHint}
                    </p>
                  </div>

                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => toggleCapsuleOpen(capsule.id)}
                      aria-expanded={isOpen}
                      aria-label={`${isOpen ? "Fechar" : "Abrir"}: ${capsule.title}`}
                      className="cursor-pointer rounded-full bg-accent-strong px-5 py-2.5 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
                    >
                      {isOpen ? "Fechar" : "Abrir"}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-sm text-text-secondary">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Abre em {formatUnlockDate(capsule.unlockDateIso)}
                    </span>
                  )}
                </div>

                {isOpen && (
                  <p className="mt-5 rounded-xl bg-surface px-6 py-6 font-serif text-xl leading-relaxed sm:px-8 sm:text-2xl sm:leading-relaxed">
                    {capsule.message}
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        {/* Lista de planos */}
        <div className="mt-16">
          <header className="text-center">
            <h2 className="font-title text-4xl font-normal text-accent-strong sm:text-5xl">
              Nossos planos
            </h2>
            <p className="mt-3 text-text-secondary">
              {completedCount} de {goals.length} realizados
            </p>
          </header>

          <ul className="mt-8">
            {goals.map((goal) => (
              <li key={goal.id}>
                <button
                  type="button"
                  onClick={() => toggleGoal(goal.id)}
                  aria-pressed={goal.done}
                  className="group flex w-full cursor-pointer items-center gap-4 py-3.5 text-left"
                >
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      goal.done
                        ? "border-accent-strong bg-accent-strong text-accent-foreground"
                        : "border-accent text-transparent group-hover:border-accent-strong"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span
                    className={
                      goal.done ? "text-text-secondary line-through" : ""
                    }
                  >
                    {goal.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <form
            onSubmit={handleAddGoal}
            className="mt-4 flex items-center gap-3 border-b border-accent"
          >
            <label htmlFor="new-goal-input" className="sr-only">
              Adicionar novo plano para 2027
            </label>
            <input
              id="new-goal-input"
              type="text"
              value={newGoalTitle}
              onChange={(event) => setNewGoalTitle(event.target.value)}
              placeholder="Escreva mais um plano nosso"
              className="h-12 min-w-0 flex-1 bg-transparent text-base placeholder:text-text-secondary"
            />
            <button
              type="submit"
              className="h-12 cursor-pointer px-2 text-sm font-medium text-accent-strong"
            >
              Adicionar
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
