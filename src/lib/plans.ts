import { INITIAL_YEAR_GOALS, type YearGoal } from "@/data/couple";

/** Um plano da lista publicada, igual para todo mundo. */
export type Plan = YearGoal;

// Só por segurança
export const MAX_PLANS = 100;
export const MAX_PLAN_LENGTH = 140;
const MAX_ID_LENGTH = 80;

export const initialPlans = (): Plan[] => INITIAL_YEAR_GOALS;

export const newPlanId = () =>
  `plano-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function validPlan(value: unknown): Plan | null {
  if (typeof value !== "object" || value === null) return null;
  const { id, title } = value as Record<string, unknown>;
  if (typeof id !== "string" || typeof title !== "string") return null;
  if (!id || id.length > MAX_ID_LENGTH) return null;
  const text = title.trim();
  return text && text.length <= MAX_PLAN_LENGTH ? { id, title: text } : null;
}

function uniquePlans(list: unknown[]): Plan[] {
  const seen = new Set<string>();
  return list.flatMap((item) => {
    const plan = validPlan(item);
    if (!plan || seen.has(plan.id)) return [];
    seen.add(plan.id);
    return plan;
  });
}

/** Para salvar: null se qualquer plano estiver fora do esperado. */
export function validatePlans(value: unknown): Plan[] | null {
  if (!Array.isArray(value) || value.length > MAX_PLANS) return null;
  const plans = uniquePlans(value);
  return plans.length === value.length ? plans : null;
}

/**
 * Para ler: sem a lista (arquivo antigo), valem os planos iniciais; vazia é
 * escolha do Pedro; um item estranho só some da lista.
 */
export function readPlans(value: unknown): Plan[] {
  return Array.isArray(value)
    ? uniquePlans(value).slice(0, MAX_PLANS)
    : initialPlans();
}

/* ---------- Edição: nenhuma altera a lista recebida ---------- */

/** `delta` -1 sobe; 1 desce. */
export function movePlan(plans: Plan[], index: number, delta: -1 | 1): Plan[] {
  const next = [...plans];
  [next[index], next[index + delta]] = [next[index + delta], next[index]];
  return next;
}
