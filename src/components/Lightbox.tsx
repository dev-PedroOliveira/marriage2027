"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { StoryMedia } from "@/data/couple";
import { askBreeze } from "./petals/breeze";

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface LightboxProps {
  title: string;
  items: StoryMedia[];
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
  /** Onde a foto está na página: ela cresce daí e volta para lá ao fechar. */
  origin?: (index: number) => Rect | null;
  /** Miniatura já carregada, para a foto não crescer vazia. */
  preview?: (index: number) => string | undefined;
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
  origin,
  preview,
}: LightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const item = items[index];
  const miniature = preview?.(index);

  const step = (delta: number) =>
    onChange((index + delta + items.length) % items.length);

  useEffect(() => askBreeze("stop"), []);

  // <dialog> nativo: prende o foco, fecha com Esc e devolve o foco à foto clicada
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = "";
    };
  }, []);

  // Já aberta e com o tamanho certo, a foto parte de onde estava
  const first = useRef({ origin, index });
  useLayoutEffect(() => {
    const from = first.current.origin?.(first.current.index);
    if (from) travel(dialogRef.current, frameRef.current, from, "open");
  }, []);

  // Fecha antes de sair da página: é aí que o foco volta para a foto
  const finish = () => {
    dialogRef.current?.close();
    onClose();
  };

  const close = () => {
    if (closing.current) return;
    const back = origin?.(index);
    const trip = back && travel(dialogRef.current, frameRef.current, back, "close");
    if (!trip) {
      finish();
      return;
    }
    closing.current = true;
    trip.finished.then(finish, finish);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        close();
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
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-[#0e1826]/95 text-white backdrop:bg-transparent"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <p className="min-w-0 truncate font-serif text-xl">{title}</p>
          <button
            type="button"
            onClick={close}
            aria-label="Fechar"
            className={BUTTON}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
          className="relative mx-4 min-h-0 flex-1 sm:mx-20"
        >
          <div
            ref={frameRef}
            className="pointer-events-none absolute inset-0 bg-contain bg-center bg-no-repeat"
            style={miniature ? { backgroundImage: `url("${miniature}")` } : undefined}
          >
            <Image
              key={item.src}
              src={item.src}
              alt={item.alt}
              data-aspect={item.width / item.height}
              fill
              loading="eager"
              sizes="100vw"
              className="pointer-events-none object-contain"
            />
          </div>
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

/** Leva a foto do lugar dela na página até o centro, ou de volta. */
function travel(
  dialog: HTMLElement | null,
  frame: HTMLElement | null,
  place: Rect,
  way: "open" | "close",
): Animation | null {
  if (!dialog || !frame) return null;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const image = frame.querySelector("img");
  // Uma viagem ainda em curso falsearia a medida
  for (const trip of frame.getAnimations()) trip.cancel();
  const box = frame.getBoundingClientRect();
  const aspect = Number(image?.dataset.aspect) || 1;
  // A foto inteira dentro do quadro, como em object-contain
  const width = Math.min(box.width, box.height * aspect);
  const height = width / aspect;
  const w = place.right - place.left;
  const h = place.bottom - place.top;
  const scale = Math.max(w / width, h / height);
  const x = (place.left + place.right - box.left - box.right) / 2;
  const y = (place.top + place.bottom - box.top - box.bottom) / 2;
  const cutX = (box.width - w / scale) / 2;
  const cutY = (box.height - h / scale) / 2;
  const small = {
    transform: `translate(${x}px, ${y}px) scale(${scale})`,
    clipPath: `inset(${cutY}px ${cutX}px round ${14 / scale}px)`,
  };
  const large = { transform: "none", clipPath: "inset(0px 0px round 0px)" };
  const opening = way === "open";
  const timing: KeyframeAnimationOptions = {
    duration: opening ? 520 : 380,
    easing: "cubic-bezier(0.3, 0, 0.1, 1)",
    fill: opening ? "none" : "forwards",
  };
  const clear = { backgroundColor: "rgba(14, 24, 38, 0)" };
  const dark = { backgroundColor: "rgba(14, 24, 38, 0.95)" };
  dialog.animate(opening ? [clear, dark] : [dark, clear], timing);
  return frame.animate(opening ? [small, large] : [large, small], timing);
}
