"use client";

import { ArrowDown } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Countdown } from "./Countdown";

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion();

  const itemProps = (delay: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.65, delay, ease: EDITORIAL_EASE },
        };

  return (
    <section
      id="inicio"
      className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-4 pt-24 pb-16 sm:px-6"
    >
      {/* Atmosfera de fundo leve e etérea em azul bebê */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div
          className="absolute left-1/2 top-[-10%] h-[540px] w-[820px] -translate-x-1/2 rounded-full blur-3xl"
          style={{
            background:
              "radial-gradient(ellipse at center, var(--accent-soft) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "radial-gradient(var(--text-primary) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage:
              "radial-gradient(ellipse 68% 58% at 50% 40%, black 20%, transparent 80%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 68% 58% at 50% 40%, black 20%, transparent 80%)",
          }}
        />
      </div>

      <div className="mx-auto flex w-full max-w-4xl flex-col items-center text-center">
        <motion.div {...itemProps(0)}>
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
              aria-hidden="true"
            />
            Réveillon 2026 → 2027 · 8 anos de história
          </span>
        </motion.div>

        <motion.div {...itemProps(0.1)} className="mt-6">
          <h1
            data-ledge="hero-title"
            className="inline-block font-serif text-5xl leading-[0.98] font-normal tracking-[-0.02em] text-[var(--text-primary)] sm:text-7xl md:text-[5.25rem]"
          >
            Para Luíza,
            <span className="block italic text-[var(--accent-strong)]">
              o ano em que tudo vira nós.
            </span>
          </h1>
        </motion.div>

        <motion.p
          {...itemProps(0.2)}
          aria-label="Data do casamento: 09 de agosto de 2027"
          className="mt-6 font-serif text-4xl tracking-[0.12em] text-[var(--text-primary)] sm:text-6xl md:text-7xl"
        >
          09 <span className="text-[var(--accent)]">·</span> 08{" "}
          <span className="text-[var(--accent)]">·</span> 2027
        </motion.p>

        <motion.div
          {...itemProps(0.3)}
          className="mx-auto mt-8 w-full max-w-xl"
        >
          <Countdown />
        </motion.div>

        <motion.div
          {...itemProps(0.4)}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <a
            href="#historia"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-strong)] px-6 py-3 text-sm font-medium text-[var(--accent-foreground)] transition-opacity duration-200 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
          >
            Nossa história
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>

          <a
            href="#2027"
            className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-6 py-3 text-sm font-medium text-[var(--text-primary)] transition-colors duration-200 hover:border-[var(--accent-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)]"
          >
            Planos de 2027
          </a>
        </motion.div>
      </div>

      {/* Indicador discreto de scroll centralizado */}
      <motion.div
        {...itemProps(0.55)}
        className="mx-auto mt-12 hidden w-full max-w-4xl items-center justify-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--text-secondary)]/75 sm:flex"
      >
        <span className="h-px w-8 bg-[var(--border)]" aria-hidden="true" />
        <span>Role para continuar</span>
        <span className="h-px w-8 bg-[var(--border)]" aria-hidden="true" />
      </motion.div>
    </section>
  );
}
