"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { Check, X } from "lucide-react";
import {
  addPlan,
  getChanges,
  getServerChanges,
  mergePlans,
  removePlan,
  restorePlan,
  saveChanges,
  subscribeChanges,
  toggleDone,
} from "@/lib/local-plans";
import { MAX_PLAN_LENGTH, type Plan } from "@/lib/plans";

const UNDO_MS = 7000;

/** "Nossos planos": a lista publicada mais o que mudou neste aparelho. */
export function PlanList({ plans }: { plans: Plan[] }) {
  const changes = useSyncExternalStore(
    subscribeChanges,
    getChanges,
    getServerChanges,
  );
  const [title, setTitle] = useState("");
  /** O último removido continua na lista, como "Desfazer", por alguns segundos. */
  const [undoing, setUndoing] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);

  const shown = mergePlans(plans, changes);
  const rows = undoing
    ? mergePlans(plans, restorePlan(changes, undoing))
    : shown;
  const completed = shown.filter(({ done }) => done).length;

  useEffect(() => {
    if (!undoing) return;
    undoRef.current?.focus({ preventScroll: true });
    const timer = window.setTimeout(() => {
      // O botão vai sumir: o foco passa para o plano vizinho
      if (document.activeElement === undoRef.current) {
        const row = undoRef.current?.closest("li");
        const near = row?.nextElementSibling ?? row?.previousElementSibling;
        const next = near?.querySelector("button") ?? inputRef.current;
        next?.focus({ preventScroll: true });
      }
      setUndoing(null);
    }, UNDO_MS);
    return () => window.clearTimeout(timer);
  }, [undoing]);

  const remove = (id: string) => {
    saveChanges(removePlan(getChanges(), id));
    setUndoing(id);
  };

  const undo = (id: string) => {
    const row = undoRef.current?.closest("li");
    saveChanges(restorePlan(getChanges(), id));
    setUndoing(null);
    window.requestAnimationFrame(() =>
      row?.querySelector("button")?.focus({ preventScroll: true }),
    );
  };

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = title.trim();
    if (!text) return;
    saveChanges(addPlan(getChanges(), text));
    setTitle("");
  };

  return (
    <div className="mt-16">
      <header className="text-center">
        <h2 className="font-title text-4xl font-normal text-accent-strong sm:text-5xl">
          Nossos planos
        </h2>
        <p className="mt-3 text-text-secondary">
          {shown.length > 0
            ? `${completed} de ${shown.length} realizados`
            : "Escrevam aqui o primeiro plano."}
        </p>
      </header>

      <ul className="mt-8">
        {rows.map((plan) => (
          <li key={plan.id} className="flex min-h-13 items-center gap-1">
            {plan.id === undoing ? (
              <>
                <p role="status" className="flex-1 pl-10 text-text-secondary">
                  Plano removido.
                </p>
                <button
                  ref={undoRef}
                  type="button"
                  onClick={() => undo(plan.id)}
                  className="min-h-11 cursor-pointer px-2 text-sm font-medium text-accent-strong underline underline-offset-4"
                >
                  Desfazer
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => saveChanges(toggleDone(getChanges(), plan.id))}
                  aria-pressed={plan.done}
                  className="group flex min-w-0 flex-1 cursor-pointer items-center gap-4 py-3.5 text-left"
                >
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      plan.done
                        ? "border-accent-strong bg-accent-strong text-accent-foreground"
                        : "border-accent text-transparent group-hover:border-accent-strong"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span
                    className={`min-w-0 wrap-anywhere ${plan.done ? "text-text-secondary line-through" : ""}`}
                  >
                    {plan.title}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => remove(plan.id)}
                  aria-label={`Remover o plano: ${plan.title}`}
                  className="-mr-3.5 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface hover:text-accent-strong"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>

      <form
        onSubmit={add}
        className="mt-4 flex items-center gap-3 border-b border-accent"
      >
        <label htmlFor="new-goal-input" className="sr-only">
          Adicionar novo plano para 2027
        </label>
        <input
          ref={inputRef}
          id="new-goal-input"
          type="text"
          value={title}
          maxLength={MAX_PLAN_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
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
  );
}
