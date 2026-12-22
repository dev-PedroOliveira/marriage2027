import { NEW_YEAR_LETTER } from "@/data/couple";
import { VoiceNotePlayer } from "./VoiceNotePlayer";

export function LetterSection() {
  const { title, dateLabel, paragraphs, signature, audioSrc } = NEW_YEAR_LETTER;

  return (
    <section
      id="carta"
      className="scroll-mt-16 bg-surface px-4 py-20 sm:px-8 sm:py-28"
    >
      {/* Papel de carta: folha branca com filete interno */}
      <article className="mx-auto max-w-3xl bg-bg-elevated p-2.5 shadow-[0_24px_60px_-24px_rgba(27,47,73,0.22)] sm:p-4">
        <div className="border border-border px-5 py-12 sm:px-16 sm:py-20">
          <header className="text-center">
            <p className="text-sm text-accent-strong">{dateLabel}</p>
            <h2 className="mt-3 font-serif text-4xl leading-[1.05] font-normal sm:text-5xl">
              {title}
            </h2>
          </header>

          {/* O player só aparece quando houver um áudio de verdade */}
          {audioSrc && (
            <div className="mt-10">
              <VoiceNotePlayer audioSrc={audioSrc} />
            </div>
          )}

          <div className="mt-10 space-y-6 font-serif text-[1.375rem] leading-[1.55] sm:text-2xl sm:leading-[1.55]">
            {paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <p className="mt-12 text-right font-serif text-3xl italic text-accent-strong">
            {signature}
          </p>
        </div>
      </article>
    </section>
  );
}
