import { mediaFromSrc } from "@/lib/album";
import type { StoryChapter } from "@/data/couple";
import { PhotoTile } from "./PhotoTile";
import { PANEL } from "./ui";

/** As três primeiras fotos do capítulo, em ordem. */
export const SLOTS = ["Destaque 1", "Destaque 2", "Destaque 3"];

interface HighlightsProps {
  chapter: StoryChapter;
  photos: string[];
  onOpen: (src: string) => void;
  onRemove: (src: string) => void;
}

export function Highlights({
  chapter,
  photos,
  onOpen,
  onRemove,
}: HighlightsProps) {
  return (
    <section className={PANEL}>
      <h3 className="text-sm font-semibold">Destaques</h3>
      <p className="mt-1 text-sm text-neutral-600">
        São as maiores fotos do capítulo e começam no centro da tela.
      </p>
      <div className="mt-3 grid grid-cols-3 gap-3 sm:max-w-[36rem]">
        {SLOTS.map((label, index) => {
          const src = photos[index];
          return (
            <div key={label}>
              {src ? (
                <PhotoTile
                  src={src}
                  alt={mediaFromSrc(src, chapter.title)?.alt ?? "foto"}
                  label={label}
                  badge={label}
                  aspect="aspect-[3/4]"
                  sizes="(max-width: 640px) 33vw, 12rem"
                  onClick={() => onOpen(src)}
                  onRemove={() => onRemove(src)}
                />
              ) : (
                <div
                  className="flex aspect-[3/4] items-center justify-center rounded-lg border border-dashed border-neutral-400 p-2 text-center text-xs text-neutral-600"
                >
                  {label}: vazia
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
