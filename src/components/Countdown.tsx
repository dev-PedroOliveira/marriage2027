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

  if (timeLeft?.finished) {
    return (
      <p className="font-serif text-4xl italic">
        É hoje, {COUPLE.weddingDateDisplay}
      </p>
    );
  }

  return (
    <div>
      <p className="text-[0.8125rem] leading-tight">Faltam para o nosso sim</p>
      {/* Colunas fixas: os números mudam sem empurrar o texto */}
      <dl className="mt-1.5 inline-grid grid-cols-[repeat(4,4.25rem)] divide-x divide-accent">
        {units.map((unit) => (
          <div key={unit.label} className="flex flex-col-reverse items-center">
            <dt className="mt-0.5 text-[0.6875rem] leading-tight">
              {unit.label}
            </dt>
            <dd className="font-serif text-[clamp(1.875rem,4svh,2.5rem)] leading-none font-medium [font-variant-numeric:lining-nums_tabular-nums]">
              {unit.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
