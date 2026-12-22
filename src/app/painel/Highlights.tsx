import { mediaFromSrc } from "@/lib/album";
import type { StoryChapter } from "@/data/couple";
import { PhotoTile } from "./PhotoTile";
import { PANEL } from "./ui";

/** As três primeiras fotos do capítulo, em ordem. */
export const SLOTS = ["Grande", "Pequena 1", "Pequena 2"];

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
  const wide = chapter.layout === "wide";
  // As mesmas proporções do site; as larguras máximas seguram a altura no computador
  const grid = wide
    ? "grid-cols-2 lg:max-w-4xl lg:grid-cols-[2.4fr_1fr_1fr]"
    : "grid-cols-[2fr_1fr] sm:max-w-[40rem] sm:grid-cols-[1.6fr_1fr_1fr]";
  const bigCell = wide ? "col-span-2 lg:col-span-1" : "row-span-2 sm:row-span-1";
  const bigAspect = wide ? "aspect-[4/3] sm:aspect-[16/9]" : "aspect-[4/5]";
  const smallAspect = wide ? "aspect-[4/5]" : "aspect-[3/4]";

  return (
    <section className={PANEL}>
      <h3 className="text-sm font-semibold">Destaques</h3>
      <div className={`mt-3 grid items-center gap-3 ${grid}`}>
        {SLOTS.map((label, index) => {
          const src = photos[index];
          const aspect = index === 0 ? bigAspect : smallAspect;
          return (
            <div key={label} className={index === 0 ? bigCell : ""}>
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
