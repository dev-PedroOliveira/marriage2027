"use client";

import { useActionState } from "react";
import { entrar } from "./actions";
import { PANEL, PRIMARY } from "./ui";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(entrar, { error: null });

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-8">
      <form action={formAction} className={`${PANEL} w-full max-w-sm sm:p-6`}>
        <h1 className="text-xl font-semibold">Fotos do site</h1>
        <label htmlFor="painel-senha" className="mt-6 block text-sm font-medium">
          Senha
        </label>
        <input
          id="painel-senha"
          name="senha"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          required
          aria-describedby="painel-erro"
          className="mt-1.5 h-11 w-full rounded-lg border border-neutral-400 bg-white px-3 text-base"
        />
        <p
          id="painel-erro"
          role="status"
          className="mt-2 min-h-5 text-sm text-red-700"
        >
          {pending ? null : state.error}
        </p>
        <button
          type="submit"
          disabled={pending}
          className={`${PRIMARY} mt-3 w-full`}
        >
          {pending ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
