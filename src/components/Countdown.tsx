"use client";

import { useSyncExternalStore } from "react";
import { COUPLE } from "@/data/couple";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  finished: boolean;
}

const TARGET_MS = new Date(COUPLE.weddingDateIso).getTime();

let currentNow = 0;
let intervalId: ReturnType<typeof setInterval> | null = null;
const clockListeners = new Set<() => void>();

function subscribeClock(callback: () => void): () => void {
  if (clockListeners.size === 0) {
    currentNow = Date.now();
    intervalId = setInterval(() => {
      currentNow = Date.now();
      clockListeners.forEach((listener) => listener());
    }, 1000);
  }
  clockListeners.add(callback);

  return () => {
    clockListeners.delete(callback);
    if (clockListeners.size === 0 && intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };
}

function getClientNow(): number {
  if (currentNow === 0) {
    currentNow = Date.now();
  }
  return currentNow;
}

function getServerNow(): null {
  return null;
}

function computeTimeLeft(nowMs: number): TimeLeft {
  const diff = Math.max(0, TARGET_MS - nowMs);
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, finished: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, finished: false };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function Countdown() {
  const now = useSyncExternalStore(subscribeClock, getClientNow, getServerNow);
  const timeLeft = now !== null ? computeTimeLeft(now) : null;

  const units = timeLeft
    ? [
        { label: "dias", value: String(timeLeft.days) },
        { label: "horas", value: pad2(timeLeft.hours) },
        { label: "min", value: pad2(timeLeft.minutes) },
        { label: "seg", value: pad2(timeLeft.seconds) },
      ]
    : [
        { label: "dias", value: "---" },
        { label: "horas", value: "--" },
        { label: "min", value: "--" },
        { label: "seg", value: "--" },
      ];

  return (
    <div
      data-ledge="countdown-card"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 backdrop-blur-sm sm:p-5"
    >
      <div className="flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
        <span>Contagem para o sim</span>
        <span className="text-[var(--accent-strong)]">{COUPLE.weddingDateDisplay}</span>
      </div>

      {timeLeft?.finished ? (
        <p className="mt-4 font-serif text-2xl italic text-[var(--accent-strong)] sm:text-3xl">
          É hoje · {COUPLE.weddingDateDisplay}
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-4">
          {units.map((unit) => (
            <div
              key={unit.label}
              className="flex flex-col items-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/80 px-2.5 py-2.5 text-center sm:px-3.5 sm:py-3"
            >
              <span className="font-mono text-2xl font-medium tabular-nums tracking-tight text-[var(--text-primary)] sm:text-4xl">
                {unit.value}
              </span>
              <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                {unit.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
