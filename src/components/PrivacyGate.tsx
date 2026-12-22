"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";

// Só um toque carinhoso na abertura: não é uma proteção de verdade
const UNLOCK_STORAGE_KEY = "noiva2026-unlocked-v1";
const EXPECTED_DIGITS = "09082027";
const HINT = "Dica: o nosso grande dia em agosto de 2027 💙";
const listeners = new Set<() => void>();
// Mantém aberto nesta visita mesmo se o navegador bloquear o localStorage
let unlockedNow = false;

export function isUnlocked(): boolean {
  if (unlockedNow) return true;
  try {
    return window.localStorage.getItem(UNLOCK_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function subscribeUnlock(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function unlock() {
  unlockedNow = true;
  try {
    window.localStorage.setItem(UNLOCK_STORAGE_KEY, "true");
  } catch {
    // Sem localStorage, a senha só será pedida de novo na próxima visita
  }
  listeners.forEach((listener) => listener());
}

/** Depois da senha, o site começa sempre pela capa. */
function openAtCover() {
  const { hash, pathname, search } = window.location;
  if (hash) window.history.replaceState(window.history.state, "", pathname + search);
  window.scrollTo({ top: 0, behavior: "instant" });
}

export function PrivacyGate() {
  const unlocked = useSyncExternalStore(subscribeUnlock, isUnlocked, () => false);
  const [value, setValue] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (unlocked) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [unlocked]);

  const tryUnlock = (raw: string): boolean => {
    if (raw.replace(/\D/g, "") !== EXPECTED_DIGITS) return false;
    setExiting(true);
    // Fecha o teclado do celular, que empurra a página
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    openAtCover();
    window.setTimeout(() => {
      unlock();
      openAtCover();
    }, 320);
    return true;
  };

  const handleChange = (raw: string) => {
    setValue(raw);
    setHint(null);
    tryUnlock(raw);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!tryUnlock(value)) setHint(HINT);
  };

  if (unlocked) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-gate-title"
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-sky px-6 py-8 transition-opacity duration-300 ${
        exiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex w-full max-w-sm flex-col items-center rounded-t-full border border-accent bg-bg px-8 pt-28 outline outline-offset-[6px] outline-accent/60 pb-12 text-center sm:px-12 sm:pt-32">
        <h1
          id="privacy-gate-title"
          className="font-title text-[2rem] leading-[1.05] font-normal text-accent-strong"
        >
          Um presente para{" "}
          <span className="mt-1 block font-script text-7xl text-text-primary">
            Luiza
          </span>
        </h1>

        <form onSubmit={handleSubmit} className="mt-8 w-full">
          <label
            htmlFor="wedding-date-passcode"
            className="text-sm text-text-secondary"
          >
            Digite a data do nosso sim
          </label>
          <input
            id="wedding-date-passcode"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            value={value}
            onChange={(event) => handleChange(event.target.value)}
            placeholder="dia . mês . ano"
            aria-describedby="passcode-hint"
            className="mt-3 h-12 w-full border-b border-accent bg-transparent text-center font-serif text-2xl focus-visible:border-b-2 focus-visible:border-accent-strong focus-visible:outline-none placeholder:text-text-secondary"
          />
          <button
            type="submit"
            className="mt-7 h-12 w-full cursor-pointer rounded-full bg-accent-strong px-6 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90"
          >
            Entrar
          </button>
        </form>

        <p
          id="passcode-hint"
          role="status"
          className="mt-4 min-h-10 text-sm text-accent-strong"
        >
          {hint}
        </p>
      </div>
    </div>
  );
}
