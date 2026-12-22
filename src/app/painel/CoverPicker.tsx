"use client";

import { useRef } from "react";
import { ImagePlus, X } from "lucide-react";
import { STORY_CHAPTERS } from "@/data/couple";
import { mediaFromSrc, type Album } from "@/lib/album";
import { flowerName } from "./CoverGrid";
import { PhotoTile } from "./PhotoTile";
import { Sheet } from "./Sheet";
import { PHOTO_TYPES, PLAIN, SECONDARY } from "./ui";

interface CoverPickerProps {
  slot: number;
  album: Album;
  stored: string[];
  /** Fotos que já estão em alguma flor: aparecem, mas não dá para escolher. */
  taken: string[];
  canUpload: boolean;
  onPick: (src: string) => void;
  onUpload: (file: File) => void;
  onClose: () => void;
}

export function CoverPicker({
  slot,
  album,
  stored,
  taken,
  canUpload,
  onPick,
  onUpload,
  onClose,
}: CoverPickerProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const title = `Foto da ${flowerName(slot)}`;
  const groups = [
    ...STORY_CHAPTERS.map(({ id, title: name }) => ({ name, photos: album[id] })),
    { name: "Guardadas", photos: stored },
  ].filter(({ photos }) => photos.length > 0);

  return (
    <Sheet title={title} onClose={onClose} wide>
      <div className="sticky top-0 z-10 -mx-4 -mt-4 border-b border-neutral-200 bg-white px-4 pt-2 pb-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className={`${PLAIN} -mr-2 w-11 px-0`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <button
          type="button"
          disabled={!canUpload}
          onClick={() => fileInput.current?.click()}
          className={`${SECONDARY} mt-1 w-full`}
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          Enviar foto nova
        </button>
        <input
          ref={fileInput}
          type="file"
          accept={PHOTO_TYPES}
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onUpload(file);
          }}
        />
      </div>
      {groups.map(({ name, photos }) => (
        <section key={name} className="mt-4">
          <h3 className="text-sm font-semibold">{name}</h3>
          <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {photos.map((src, index) => {
              const isTaken = taken.includes(src);
              return (
                <li key={src}>
                  <PhotoTile
                    src={src}
                    alt={mediaFromSrc(src, name)?.alt ?? "foto"}
                    label={`${name}, foto ${index + 1}${isTaken ? ", já está na capa" : ""}`}
                    mark={isTaken ? "Na capa" : undefined}
                    disabled={isTaken}
                    sizes="(max-width: 640px) 33vw, 8rem"
                    onClick={() => onPick(src)}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </Sheet>
  );
}
