"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { FotoDaFlor } from "@/components/capa/fotos";
import { clampFocus, MAX_ZOOM, maxRadius, type Focus } from "@/lib/cover";
import { flowerName } from "./CoverGrid";
import { FlowerCrop } from "./FlowerCrop";
import { Sheet } from "./Sheet";
import { PRIMARY, SECONDARY } from "./ui";

/** Quanto cada toque nas setas move a foto, em fração do círculo. */
const KEY_STEP = 0.04;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
};

interface FrameDialogProps {
  slot: number;
  /** A foto com o enquadramento inicial. */
  photo: FotoDaFlor;
  onUse: (foco: Focus) => void;
  onClose: () => void;
}

export function FrameDialog({ slot, photo, onUse, onClose }: FrameDialogProps) {
  const [focus, setFocus] = useState(() => clampFocus(photo.foco, photo));
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const zoom = maxRadius(photo) / focus.raio;

  /** Move a foto em frações da largura do círculo: para a direita e para baixo é positivo. */
  const move = (dx: number, dy: number) =>
    setFocus((current) =>
      clampFocus(
        {
          ...current,
          x: current.x - dx * 2 * current.raio,
          y: current.y - (dy * 2 * current.raio * photo.width) / photo.height,
        },
        photo,
      ),
    );

  const handleDrag = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    // Só o primeiro dedo move
    if (from?.id !== event.pointerId) return;
    const size = event.currentTarget.clientWidth;
    move((event.clientX - from.x) / size, (event.clientY - from.y) / size);
    drag.current = { id: from.id, x: event.clientX, y: event.clientY };
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === event.pointerId) drag.current = null;
  };

  const handleKey = (event: KeyboardEvent) => {
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    move(...step);
  };

  return (
    <Sheet title={`Enquadrar a ${flowerName(slot)}`} onClose={onClose}>
      <h2 className="font-semibold">Enquadrar a {flowerName(slot)}</h2>
      <p className="mt-0.5 text-sm text-neutral-600">
        Arraste a foto. O que ficar no círculo aparece na flor.
      </p>
      <div
        role="application"
        tabIndex={0}
        aria-label="Posição da foto. Arraste ou use as setas do teclado."
        onPointerDown={(event) => {
          if (drag.current) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
          };
        }}
        onPointerMove={handleDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={handleKey}
        className="relative mx-auto mt-4 aspect-square w-[min(100%,22rem,max(11rem,calc(92dvh-15rem)))] cursor-grab touch-none rounded-full select-none active:cursor-grabbing"
      >
        <FlowerCrop photo={{ ...photo, foco: focus }} width={352} />
      </div>
      <label className="mt-4 flex min-h-11 items-center gap-3 text-sm">
        Zoom
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.02}
          value={zoom}
          aria-valuetext={`${zoom.toFixed(1).replace(".", ",")} vezes`}
          onChange={(event) => {
            const raio = maxRadius(photo) / Number(event.target.value);
            setFocus((current) => clampFocus({ ...current, raio }, photo));
          }}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-blue-600"
        />
      </label>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <button type="button" onClick={onClose} className={SECONDARY}>
          Cancelar
        </button>
        <button type="button" onClick={() => onUse(focus)} className={PRIMARY}>
          Usar
        </button>
      </div>
    </Sheet>
  );
}
