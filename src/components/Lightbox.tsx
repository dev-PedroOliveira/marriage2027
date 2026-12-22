"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { StoryMedia } from "@/data/couple";

interface LightboxProps {
  title: string;
  items: StoryMedia[];
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}

const SWIPE_MIN = 45;
const BUTTON =
  "inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/15 focus-visible:outline-white";

export function Lightbox({
  title,
  items,
  index,
  onChange,
  onClose,
}: LightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const item = items[index];

  const step = (delta: number) =>
    onChange((index + delta + items.length) % items.length);

  // <dialog> nativo: prende o foco, fecha com Esc e devolve o foco à foto clicada
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") step(-1);
        if (event.key === "ArrowRight") step(1);
      }}
      onTouchStart={(event) => {
        touchX.current =
          event.touches.length === 1 ? event.touches[0].clientX : null;
      }}
      onTouchEnd={(event) => {
        if (touchX.current === null) return;
        const moved = event.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(moved) > SWIPE_MIN) step(moved > 0 ? -1 : 1);
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#0e1826]/95 text-white backdrop:bg-transparent"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <p className="min-w-0 truncate font-serif text-xl">{title}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className={BUTTON}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          className="relative mx-4 min-h-0 flex-1 sm:mx-20"
        >
          <Image
            key={item.src}
            src={item.src}
            alt={item.alt}
            fill
            loading="eager"
            sizes="100vw"
            className="pointer-events-none object-contain"
          />
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Anterior"
            className={BUTTON}
          >
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>
          <div className="text-center" aria-live="polite">
            {item.caption && (
              <p className="font-serif text-lg italic sm:text-xl">
                {item.caption}
              </p>
            )}
            <p className="text-xs text-white/75">
              {index + 1} de {items.length}
            </p>
          </div>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Próxima"
            className={BUTTON}
          >
            <ChevronRight className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </div>
    </dialog>
  );
}
