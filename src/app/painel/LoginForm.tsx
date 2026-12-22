"use client";

import { useActionState } from "react";
import { entrar } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(entrar, { error: null });

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-8">
      <form action={formAction} className="w-full max-w-xs text-center">
        <h1 className="font-serif text-4xl font-normal">Fotos do site</h1>
        <label
          htmlFor="painel-senha"
          className="mt-8 block text-sm text-text-secondary"
        >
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
          className="mt-3 h-12 w-full border-b border-accent bg-transparent text-center text-xl focus-visible:border-b-2 focus-visible:border-accent-strong focus-visible:outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="mt-7 h-12 w-full cursor-pointer rounded-full bg-accent-strong px-6 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Entrando…" : "Entrar"}
        </button>
        <p
          id="painel-erro"
          role="status"
          className="mt-4 min-h-10 text-sm text-accent-strong"
        >
          {pending ? null : state.error}
        </p>
      </form>
    </main>
  );
}
