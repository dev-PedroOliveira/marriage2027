"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Image from "next/image";
import { flushSync } from "react-dom";
import { X } from "lucide-react";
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
import { PlanFlower } from "./PlanFlower";
import styles from "./plans.module.css";

const UNDO_MS = 7000;

/** A foto do lugar e "Nossos planos": a lista publicada mais o que mudou neste aparelho. */
export function Plans({ plans }: { plans: Plan[] }) {
  const changes = useSyncExternalStore(subscribeChanges, getChanges, getServerChanges);
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<"adding" | "editing" | null>(null);
  /** O último removido continua na lista, como "Desfazer", por alguns segundos. */
  const [undoing, setUndoing] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const newRef = useRef<HTMLButtonElement>(null);

  const rows = mergePlans(plans, undoing ? restorePlan(changes, undoing) : changes);
  const empty = rows.length === 0;
  const adding = mode === "adding";
  const editing = mode === "editing" && !empty;

  useEffect(() => {
    if (!undoing) return;
    undoRef.current?.focus({ preventScroll: true });
    const timer = window.setTimeout(() => {
      // O botão vai sumir: o foco passa para o plano vizinho
      if (document.activeElement === undoRef.current) {
        const row = undoRef.current?.closest("li");
        const near = row?.nextElementSibling ?? row?.previousElementSibling;
        const next = near?.querySelector("button") ?? newRef.current;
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

  // O campo precisa existir e receber o foco dentro do toque: é o que abre o teclado do iPhone
  const startAdding = () => {
    flushSync(() => setMode("adding"));
    inputRef.current?.focus();
  };

  const stopAdding = () => {
    flushSync(() => setMode(null));
    setTitle("");
    newRef.current?.focus({ preventScroll: true });
  };

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = title.trim();
    if (text) {
      flushSync(() => {
        saveChanges(addPlan(getChanges(), text));
        setTitle("");
      });
    }
    // Continua no campo, para o próximo
    inputRef.current?.focus({ preventScroll: true });
    inputRef.current?.scrollIntoView({ block: "nearest" });
  };

  return (
    <section aria-labelledby="titulo-planos" className={styles.plans}>
      <figure className={styles.place}>
        <div>
          <Image
            src="/media/local-casamento.webp"
            alt="O jardim do nosso casamento: o sol entre as árvores altas, a montanha ao fundo e a estufa de vidro no gramado"
            fill
            sizes="(max-width: 767px) 100vw, 55vw"
          />
        </div>
        <figcaption>É aqui que a gente vai dizer sim.</figcaption>
      </figure>

      <div>
        <header className={styles.heading}>
          <h2 id="titulo-planos">Nossos planos</h2>
          <p>Toque em um plano quando a gente realizar.</p>
        </header>

        <ul>
          {rows.map((plan) => (
            <li key={plan.id} className={styles.row}>
              {plan.id === undoing ? (
                <>
                  <p role="status" className={styles.removed}>
                    Plano removido.
                  </p>
                  <button
                    ref={undoRef}
                    type="button"
                    onClick={() => undo(plan.id)}
                    className={styles.action}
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
                    className={styles.plan}
                  >
                    <PlanFlower open={plan.done} />
                    <span className={styles.text}>
                      <span>{plan.title}</span>
                      {/* Para quem ouve a página, o botão já diz que está marcado */}
                      {plan.done && <small aria-hidden>realizado</small>}
                    </span>
                  </button>
                  {editing && (
                    <button
                      type="button"
                      onClick={() => remove(plan.id)}
                      aria-label={`Remover o plano: ${plan.title}`}
                      className={styles.remove}
                    >
                      <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                  )}
                </>
              )}
            </li>
          ))}
          {adding && (
            <li className={styles.row}>
              <form onSubmit={add} className={styles.plan}>
                <PlanFlower open={false} />
                <label htmlFor="novo-plano" className="sr-only">
                  Novo plano para 2027
                </label>
                <input
                  ref={inputRef}
                  id="novo-plano"
                  type="text"
                  value={title}
                  maxLength={MAX_PLAN_LENGTH}
                  autoComplete="off"
                  enterKeyHint="done"
                  onChange={(event) => setTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") stopAdding();
                  }}
                  placeholder="Escreva um plano nosso"
                />
                <button type="submit" className={styles.action}>
                  Adicionar
                </button>
              </form>
            </li>
          )}
        </ul>

        <div className={styles.actions}>
          <button
            ref={newRef}
            type="button"
            onClick={adding ? stopAdding : startAdding}
            className={styles.action}
          >
            {adding ? "Fechar" : "Novo plano"}
          </button>
          {!empty && (
            <button
              type="button"
              onClick={() => setMode(editing ? null : "editing")}
              className={styles.action}
            >
              {editing ? "Pronto" : "Editar"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
