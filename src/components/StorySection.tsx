"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Camera, X } from "lucide-react";
import { STORY_CHAPTERS, type StoryImage } from "@/data/couple";

export function StorySection() {
  const [activeImage, setActiveImage] = useState<StoryImage | null>(null);

  useEffect(() => {
    if (!activeImage) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveImage(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeImage]);

  return (
    <section
      id="historia"
      className="scroll-mt-20 border-t border-[var(--border)] px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-5xl">
        {/* Cabeçalho centralizado */}
        <header className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-strong)]">
            14.04.2018 → 09.08.2027
          </span>

          <h2 className="mt-5 font-serif text-4xl font-normal tracking-tight text-[var(--text-primary)] sm:text-5xl">
            Nossa História
          </h2>

          <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            Oito anos de caminhada, rumo aos nove em 14 de abril — e ao dia mais
            bonito das nossas vidas.
          </p>
        </header>

        {/* Linha do tempo vertical editorial */}
        <div className="relative mt-16 pl-6 sm:mt-20 sm:pl-10">
          {/* Linha guia vertical */}
          <div
            aria-hidden="true"
            className="absolute bottom-4 left-[7px] top-3 w-px bg-[var(--border)] sm:left-[11px]"
          />

          <div className="space-y-12 sm:space-y-16">
            {STORY_CHAPTERS.map((chapter, index) => (
              <article
                key={chapter.id}
                data-ledge={`story-${chapter.id}`}
                className="relative rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-[0_8px_30px_rgba(19,37,62,0.04)] transition-colors sm:p-8"
              >
                {/* Ponto da linha do tempo */}
                <span
                  aria-hidden="true"
                  className="absolute -left-[22px] top-8 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-[var(--bg)] bg-[var(--accent)] sm:-left-[34px] sm:h-4 sm:w-4"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-strong)]">
                    {chapter.era}
                  </span>
                  <span className="font-mono text-[11px] tracking-[0.14em] text-[var(--text-secondary)]">
                    0{index + 1} / 0{STORY_CHAPTERS.length}
                  </span>
                </div>

                <h3 className="mt-3 font-serif text-2xl font-normal tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  {chapter.title}
                </h3>

                <p className="mt-1 text-sm font-medium text-[var(--text-secondary)]">
                  {chapter.subtitle}
                </p>

                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                  {chapter.description}
                </p>

                {chapter.awaitingPhotos ? (
                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {[
                      "Pedro pequeno · foto em breve",
                      "Luíza pequena · foto em breve",
                    ].map((label) => (
                      <div
                        key={label}
                        className="flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[var(--accent)]/60 bg-[var(--surface)] px-6 text-center"
                      >
                        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--accent-strong)]">
                          <Camera className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-[var(--text-primary)]">
                            {label}
                          </p>
                          <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                            Fotos do Pedro e da Luíza pequenos · em breve
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className={`mt-6 grid gap-4 ${
                      chapter.images.length === 2
                        ? "grid-cols-1 sm:grid-cols-2"
                        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                    }`}
                  >
                    {chapter.images.map((image) => (
                      <figure key={image.src} className="group flex flex-col">
                        <button
                          type="button"
                          onClick={() => setActiveImage(image)}
                          aria-label={`Ampliar foto: ${image.alt}`}
                          className="relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-elevated)]"
                        >
                          <Image
                            src={image.src}
                            alt={image.alt}
                            fill
                            sizes={
                              chapter.images.length === 2
                                ? "(max-width: 640px) 100vw, 45vw"
                                : "(max-width: 640px) 100vw, (max-width: 1024px) 45vw, 30vw"
                            }
                            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                          />
                        </button>
                        {image.caption && (
                          <figcaption className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {image.caption}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>

      {/* Lightbox leve */}
      {activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeImage.alt}
          onClick={() => setActiveImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1421]/85 p-4 backdrop-blur-md sm:p-8"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setActiveImage(null)}
              aria-label="Fechar foto"
              className="mb-3 ml-auto inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="relative h-[70vh] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#0c1421]">
              <Image
                src={activeImage.src}
                alt={activeImage.alt}
                fill
                sizes="90vw"
                className="object-contain"
                priority
              />
            </div>

            {activeImage.caption && (
              <p className="mt-4 max-w-2xl text-center text-sm text-white/90 sm:text-base">
                {activeImage.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
