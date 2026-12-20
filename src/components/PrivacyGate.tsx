"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { Lock } from "lucide-react";

const UNLOCK_STORAGE_KEY = "noiva2026-unlocked-v1";
const EXPECTED_DIGITS = "09082027";
const unlockListeners = new Set<() => void>();

function getClientUnlocked(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(UNLOCK_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getServerUnlocked(): boolean {
  return false;
}

function subscribeUnlocked(callback: () => void): () => void {
  unlockListeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === UNLOCK_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    unlockListeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function persistUnlocked() {
  try {
    window.localStorage.setItem(UNLOCK_STORAGE_KEY, "true");
  } catch {
    // Ignore storage errors in restricted environments
  }
  unlockListeners.forEach((listener) => listener());
}

export function PrivacyGate() {
  const unlocked = useSyncExternalStore(
    subscribeUnlocked,
    getClientUnlocked,
    getServerUnlocked,
  );

  const [value, setValue] = useState("");
  const [errorHint, setErrorHint] = useState<string | null>(null);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (unlocked) {
      document.body.style.overflow = "";
      return;
    }
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [unlocked]);

  const triggerUnlock = () => {
    setErrorHint(null);
    setExiting(true);
    window.setTimeout(() => {
      persistUnlocked();
    }, 320);
  };

  const handleChange = (raw: string) => {
    setValue(raw);
    if (errorHint) setErrorHint(null);
    const digits = raw.replace(/\D/g, "");
    if (digits === EXPECTED_DIGITS) {
      triggerUnlock();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const digits = value.replace(/\D/g, "");
    if (digits === EXPECTED_DIGITS) {
      triggerUnlock();
    } else {
      setErrorHint("Dica: o nosso grande dia em agosto de 2027 💙");
    }
  };

  if (unlocked) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-gate-title"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg)] px-6 py-12 transition-opacity duration-300 ${
        exiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Brilho suave em azul bebê */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div
          className="absolute left-1/2 top-1/3 h-[460px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{
            background:
              "radial-gradient(ellipse at center, var(--accent-soft) 0%, transparent 70%)",
          }}
        />
      </div>

      <div className="mx-auto flex w-full max-w-md flex-col items-center rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-8 text-center shadow-[0_20px_60px_rgba(19,37,62,0.08)] sm:p-10">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] font-serif text-lg text-[var(--text-primary)]">
          L<span className="text-[var(--accent-strong)]">&amp;</span>P
        </span>

        <h1
          id="privacy-gate-title"
          className="mt-6 font-serif text-3xl font-normal tracking-tight text-[var(--text-primary)] sm:text-4xl"
        >
          Um presente para Luíza
        </h1>

        <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
          Digite a data do nosso sim para entrar
        </p>

        <form onSubmit={handleSubmit} className="mt-7 w-full space-y-3">
          <label htmlFor="wedding-date-passcode" className="sr-only">
            Data do casamento
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <input
              id="wedding-date-passcode"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              value={value}
              onChange={(event) => handleChange(event.target.value)}
              placeholder="09.08.2027"
              className="h-12 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-11 pr-4 text-center font-mono text-base tracking-[0.18em] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus-visible:border-[var(--accent-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)]"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[var(--accent-strong)] px-6 text-sm font-medium text-[var(--accent-foreground)] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-elevated)]"
          >
            Entrar
          </button>
        </form>

        {errorHint && (
          <p
            role="alert"
            className="mt-4 text-xs font-medium text-[var(--accent-strong)]"
          >
            {errorHint}
          </p>
        )}
      </div>
    </div>
  );
}
