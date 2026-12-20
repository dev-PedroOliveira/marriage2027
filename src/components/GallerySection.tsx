"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Film, X } from "lucide-react";
import { GALLERY_ITEMS, type GalleryMediaItem } from "@/data/gallery";

type FilterType = "all" | "image" | "video";

const PAGE_SIZE = 16;

export function GallerySection() {
  const [filter, setFilter] = useState<FilterType>("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const photoCount = useMemo(
    () => GALLERY_ITEMS.filter((item) => item.type === "image").length,
    [],
  );
  const videoCount = useMemo(
    () => GALLERY_ITEMS.filter((item) => item.type === "video").length,
    [],
  );

  const filteredItems = useMemo(() => {
    if (filter === "all") return GALLERY_ITEMS;
    return GALLERY_ITEMS.filter((item) => item.type === filter);
  }, [filter]);

  const displayedItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount],
  );

  const remaining = Math.max(0, filteredItems.length - displayedItems.length);

  const handleFilterChange = (next: FilterType) => {
    setFilter(next);
    setVisibleCount(PAGE_SIZE);
    setLightboxIndex(null);
  };

  const activeItem: GalleryMediaItem | null =
    lightboxIndex !== null ? (filteredItems[lightboxIndex] ?? null) : null;

  const goPrev = useCallback(() => {
    setLightboxIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return null;
      return (prev - 1 + filteredItems.length) % filteredItems.length;
    });
  }, [filteredItems.length]);

  const goNext = useCallback(() => {
    setLightboxIndex((prev) => {
      if (prev === null || filteredItems.length === 0) return null;
      return (prev + 1) % filteredItems.length;
    });
  }, [filteredItems.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxIndex(null);
      } else if (event.key === "ArrowLeft") {
        goPrev();
      } else if (event.key === "ArrowRight") {
        goNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goNext, goPrev, lightboxIndex]);

  const filterButtons: { key: FilterType; label: string; count: number }[] = [
    { key: "all", label: "Tudo", count: GALLERY_ITEMS.length },
    { key: "image", label: "Fotos", count: photoCount },
    { key: "video", label: "Vídeos", count: videoCount },
  ];

  return (
    <section
      id="memorias"
      className="scroll-mt-20 border-t border-[var(--border)] px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="mx-auto max-w-6xl">
        {/* Cabeçalho centralizado */}
        <header
          data-ledge="gallery-header"
          className="mx-auto flex max-w-2xl flex-col items-center text-center"
        >
          <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-strong)]">
            NOSSOS REGISTROS · {GALLERY_ITEMS.length} MEMÓRIAS
          </span>

          <h2 className="mt-5 font-serif text-4xl font-normal tracking-tight text-[var(--text-primary)] sm:text-5xl">
            Galeria de Memórias
          </h2>

          {/* Filtros em pills centralizados */}
          <div
            role="tablist"
            aria-label="Filtrar memórias"
            className="mt-8 flex flex-wrap items-center justify-center gap-2"
          >
            {filterButtons.map((btn) => {
              const active = filter === btn.key;
              return (
                <button
                  key={btn.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleFilterChange(btn.key)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)] ${
                    active
                      ? "border-[var(--accent-strong)] bg-[var(--accent-strong)] text-[var(--accent-foreground)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--accent-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span>{btn.label}</span>
                  <span
                    className={`font-mono text-[11px] ${
                      active ? "opacity-85" : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {btn.count}
                  </span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Grid masonry responsivo */}
        <div className="mt-12 columns-2 gap-3 space-y-3 sm:columns-3 sm:gap-4 sm:space-y-4 lg:columns-4">
          {displayedItems.map((item, idx) => (
            <div key={item.id} className="break-inside-avoid">
              <button
                type="button"
                onClick={() => setLightboxIndex(idx)}
                aria-label={`Abrir ${item.type === "video" ? "vídeo" : "foto"}: ${item.alt}`}
                className="group relative block w-full cursor-pointer overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
              >
                {item.type === "video" ? (
                  <>
                    <video
                      src={item.src}
                      muted
                      loop
                      playsInline
                      autoPlay
                      preload="metadata"
                      className="block h-auto w-full transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#0c1421]/75 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white backdrop-blur-sm">
                      <Film className="h-3 w-3" aria-hidden="true" />
                      Vídeo
                    </span>
                  </>
                ) : (
                  <Image
                    src={item.src}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    loading="lazy"
                    sizes="(max-width: 640px) 48vw, (max-width: 1024px) 32vw, 24vw"
                    className="block h-auto w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                  />
                )}
              </button>
            </div>
          ))}
        </div>

        {/* Paginação progressiva */}
        {remaining > 0 && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-6 py-3 text-sm font-medium text-[var(--text-primary)] shadow-sm transition-colors hover:border-[var(--accent-strong)] hover:text-[var(--accent-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)]"
            >
              Carregar mais memórias (restam {remaining})
            </button>
          </div>
        )}
      </div>

      {/* Lightbox completo com navegação por setas e teclado */}
      {activeItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.alt}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1421]/90 p-4 backdrop-blur-md sm:p-8"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col items-center"
          >
            {/* Barra superior do lightbox */}
            <div className="mb-3 flex w-full items-center justify-between gap-4">
              <span className="font-mono text-xs tracking-[0.16em] text-white/80">
                {lightboxIndex + 1} / {filteredItems.length}
              </span>

              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Fechar galeria"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Mídia principal + setas laterais */}
            <div className="relative flex h-[72vh] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-[#0c1421]">
              {activeItem.type === "video" ? (
                <video
                  key={activeItem.id}
                  src={activeItem.src}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <Image
                  key={activeItem.id}
                  src={activeItem.src}
                  alt={activeItem.alt}
                  fill
                  sizes="92vw"
                  className="object-contain"
                  priority
                />
              )}

              {filteredItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Anterior"
                    className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-[#0c1421]/70 text-white backdrop-blur-sm transition-colors hover:bg-[#0c1421]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Próxima"
                    className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-[#0c1421]/70 text-white backdrop-blur-sm transition-colors hover:bg-[#0c1421]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
