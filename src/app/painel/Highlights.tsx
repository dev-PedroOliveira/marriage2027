import { mediaFromSrc } from "@/lib/album";
import type { StoryChapter } from "@/data/couple";
import { PhotoTile } from "./PhotoTile";
import { PANEL } from "./ui";

/** As três primeiras fotos do capítulo, em ordem. */
export const SLOTS = ["Grande", "Pequena 1", "Pequena 2"];
const ASPECTS = ["aspect-[4/5]", "aspect-square", "aspect-[3/4]"];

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
      {/* As mesmas proporções do site; a largura máxima segura a altura no computador */}
      <div className="mt-3 grid grid-cols-[2fr_1fr] items-center gap-3 sm:max-w-[40rem] sm:grid-cols-[1.6fr_1fr_1fr]">
        {SLOTS.map((label, index) => {
          const src = photos[index];
          const aspect = ASPECTS[index];
          return (
            <div key={label} className={index === 0 ? "row-span-2 sm:row-span-1" : ""}>
              {src ? (
                <PhotoTile
                  src={src}
                  alt={mediaFromSrc(src, chapter.title)?.alt ?? "foto"}
                  label={label}
                  badge={label}
                  aspect={aspect}
                  sizes={
                    index === 0
                      ? "(max-width: 640px) 100vw, 30rem"
                      : "(max-width: 640px) 50vw, 15rem"
                  }
                  onClick={() => onOpen(src)}
                  onRemove={() => onRemove(src)}
                />
              ) : (
                <div
                  className={`flex items-center justify-center rounded-lg border border-dashed border-neutral-400 p-2 text-center text-xs text-neutral-600 ${aspect}`}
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
