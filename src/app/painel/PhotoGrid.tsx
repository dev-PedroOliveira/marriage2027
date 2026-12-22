import { CheckSquare } from "lucide-react";
import { mediaFromSrc } from "@/lib/album";
import { PhotoTile } from "./PhotoTile";
import { PANEL, SECONDARY } from "./ui";

interface PhotoGridProps {
  title: string;
  photos: string[];
  /** Número da primeira foto da grade. */
  firstNumber: number;
  /** Texto de cada foto para o leitor de tela, antes do número. */
  label: string;
  altContext: string;
  emptyText: string;
  markOf?: (src: string) => string | undefined;
  /** null: fora do modo de seleção. */
  selection: string[] | null;
  onStartSelection: () => void;
  onToggle: (src: string) => void;
  onOpen: (src: string) => void;
  onRemove?: (src: string) => void;
}

export function PhotoGrid({
  title,
  photos,
  firstNumber,
  label,
  altContext,
  emptyText,
  markOf,
  selection,
  onStartSelection,
  onToggle,
  onOpen,
  onRemove,
}: PhotoGridProps) {
  return (
    <section className={PANEL}>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {photos.length > 0 && !selection && (
          <button
            type="button"
            onClick={onStartSelection}
            className={SECONDARY}
          >
            <CheckSquare className="h-4 w-4" aria-hidden="true" />
            Selecionar
          </button>
        )}
      </div>
      {photos.length > 0 ? (
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {photos.map((src, index) => {
            const mark = markOf?.(src);
            return (
              <li key={src}>
                <PhotoTile
                  src={src}
                  alt={mediaFromSrc(src, altContext)?.alt ?? "foto"}
                  label={`${label} ${firstNumber + index}${mark ? `, ${mark.toLowerCase()}` : ""}`}
                  mark={mark}
                  badge={String(firstNumber + index)}
                  sizes="(max-width: 640px) 33vw, 12rem"
                  selected={selection ? selection.includes(src) : undefined}
                  onClick={() => (selection ? onToggle(src) : onOpen(src))}
                  onRemove={onRemove && (() => onRemove(src))}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-neutral-600">{emptyText}</p>
      )}
    </section>
  );
}
