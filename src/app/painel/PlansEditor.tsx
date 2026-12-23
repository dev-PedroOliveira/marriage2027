"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import {
  MAX_PLAN_LENGTH,
  MAX_PLANS,
  movePlan,
  newPlanId,
  type Plan,
} from "@/lib/plans";
import { PANEL, SECONDARY } from "./ui";

const ICON_BUTTON =
  "inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors enabled:hover:bg-neutral-100 disabled:cursor-default disabled:opacity-30";
const FIELD =
  "min-h-11 w-full min-w-0 rounded-lg border border-neutral-300 bg-white px-3 text-base";

type Action = "up" | "down" | "remove";

interface PlansEditorProps {
  plans: Plan[];
  /** Com `text`, a mudança mostra o aviso com "Desfazer". */
  onEdit: (plans: Plan[], text?: string) => void;
}

export function PlansEditor({ plans, onEdit }: PlansEditorProps) {
  const [title, setTitle] = useState("");
  const listRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  /** O botão que deve receber o foco depois que a lista mudar. */
  const nextFocus = useRef<{ index: number; action: Action } | null>(null);
  const full = plans.length >= MAX_PLANS;

  useEffect(() => {
    if (!nextFocus.current) return;
    const { index, action } = nextFocus.current;
    nextFocus.current = null;
    const row = listRef.current?.children[index];
    const button =
      row?.querySelector<HTMLButtonElement>(`[data-action="${action}"]:enabled`) ??
      row?.querySelector<HTMLButtonElement>("button:enabled");
    (button ?? inputRef.current)?.focus();
  }, [plans]);

  const move = (index: number, delta: -1 | 1) => {
    nextFocus.current = {
      index: index + delta,
      action: delta === -1 ? "up" : "down",
    };
    onEdit(movePlan(plans, index, delta));
  };

  const remove = (index: number) => {
    nextFocus.current = {
      index: Math.min(index, plans.length - 2),
      action: "remove",
    };
    onEdit(
      plans.filter((_, i) => i !== index),
      "Plano removido.",
    );
  };

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = title.trim();
    if (!text || full) return;
    onEdit([...plans, { id: newPlanId(), title: text }]);
    setTitle("");
  };

  return (
    <section className={`${PANEL} max-w-3xl`}>
      {plans.length === 0 && (
        <p className="pb-3 text-sm text-neutral-600">
          Nenhum plano. No site aparece “Escrevam aqui o primeiro plano.”
        </p>
      )}
      <ol ref={listRef} className="space-y-3 sm:space-y-2">
        {plans.map((plan, index) => {
          const name = `plano ${index + 1}`;
          return (
            <li
              key={plan.id}
              className="flex flex-wrap items-center justify-end gap-x-1 sm:flex-nowrap"
            >
              {/* No celular o texto ocupa duas linhas; Enter não quebra a linha */}
              <textarea
                rows={1}
                value={plan.title}
                maxLength={MAX_PLAN_LENGTH}
                aria-label={`Texto do ${name}`}
                aria-invalid={plan.title.trim() === "" || undefined}
                onChange={(event) =>
                  onEdit(
                    plans.map((it) =>
                      it.id === plan.id
                        ? { ...it, title: event.target.value.replace(/\s*\n\s*/g, " ") }
                        : it,
                    ),
                  )
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.preventDefault();
                }}
                className={`${FIELD} field-sizing-content resize-none py-2 max-sm:min-h-16.5 aria-invalid:border-red-600`}
              />
              <button
                type="button"
                data-action="up"
                disabled={index === 0}
                onClick={() => move(index, -1)}
                aria-label={`Subir o ${name}`}
                className={ICON_BUTTON}
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-action="down"
                disabled={index === plans.length - 1}
                onClick={() => move(index, 1)}
                aria-label={`Descer o ${name}`}
                className={ICON_BUTTON}
              >
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-action="remove"
                onClick={() => remove(index)}
                aria-label={`Remover o ${name}`}
                className={ICON_BUTTON}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>

      <form
        onSubmit={add}
        className="mt-4 flex gap-2 border-t border-neutral-200 pt-4"
      >
        <input
          ref={inputRef}
          type="text"
          value={title}
          maxLength={MAX_PLAN_LENGTH}
          disabled={full}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={full ? `Limite de ${MAX_PLANS} planos` : "Novo plano"}
          aria-label="Novo plano"
          className={`${FIELD} disabled:bg-neutral-100`}
        />
        <button
          type="submit"
          disabled={full || title.trim() === ""}
          className={SECONDARY}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Adicionar
        </button>
      </form>
    </section>
  );
}
