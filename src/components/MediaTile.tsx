"use client";

import Image from "next/image";
import type { StoryMedia } from "@/data/couple";

interface MediaTileProps {
  item: StoryMedia;
  sizes: string;
  onOpen: () => void;
  /** Proporção fixa (ex.: "aspect-[4/5]"). Sem ela, a mídia aparece inteira. */
  aspect?: string;
  /** Os personagens podem pisar em cima desta foto. */
  floor?: boolean;
}

export function MediaTile({ item, sizes, onOpen, aspect, floor }: MediaTileProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      data-piso={floor ? "caixa" : undefined}
      aria-label={`Abrir foto: ${item.alt}`}
      style={aspect ? undefined : { aspectRatio: `${item.width} / ${item.height}` }}
      className={`group relative block w-full cursor-pointer overflow-hidden rounded-md bg-surface ${aspect ?? ""}`}
    >
      <Image
        src={item.src}
        alt=""
        fill
        sizes={sizes}
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
      />
    </button>
  );
}
