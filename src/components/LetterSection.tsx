"use client";

import { NEW_YEAR_LETTER } from "@/data/couple";
import { VoiceNotePlayer } from "./VoiceNotePlayer";

export function LetterSection() {
  return (
    <section
      id="carta"
      className="scroll-mt-20 border-t border-[var(--border)] px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-col items-center text-center">
          <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-strong)]">
            {NEW_YEAR_LETTER.dateLabel}
          </span>

          <h2 className="mt-5 font-serif text-4xl font-normal tracking-tight text-[var(--text-primary)] sm:text-5xl">
            {NEW_YEAR_LETTER.title}
          </h2>
        </header>

        <article
          data-ledge="letter-card"
          className="mt-12 rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-sm sm:p-10"
        >
          <VoiceNotePlayer audioSrc={NEW_YEAR_LETTER.audioSrc} />

          <div className="mt-8 space-y-5 text-base leading-relaxed text-[var(--text-primary)]/90 sm:text-lg">
            {NEW_YEAR_LETTER.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <p className="mt-8 text-right font-serif text-2xl italic text-[var(--accent-strong)]">
            {NEW_YEAR_LETTER.signature}
          </p>
        </article>
      </div>
    </section>
  );
}
