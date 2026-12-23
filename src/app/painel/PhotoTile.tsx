import Image from "next/image";
import { Check, Trash2 } from "lucide-react";

interface PhotoTileProps {
  src: string;
  alt: string;
  /** Posição da foto, para o leitor de tela: "Destaque 1", "Foto 4"… */
  label: string;
  badge?: string;
  /** Aviso no alto da foto, como "Na capa". */
  mark?: string;
  aspect?: string;
  sizes: string;
  /** undefined: fora do modo de seleção. */
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
  onRemove?: () => void;
}

export function PhotoTile({
  src,
  alt,
  label,
  badge,
  mark,
  aspect = "aspect-square",
  sizes,
  selected,
  disabled,
  onClick,
  onRemove,
}: PhotoTileProps) {
  const selecting = selected !== undefined;
  return (
    <div className={`group relative ${aspect}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        aria-label={`${label}: ${alt}`}
        aria-haspopup={selecting ? undefined : "dialog"}
        aria-pressed={selected}
        className="absolute inset-0 cursor-pointer overflow-hidden rounded-lg bg-neutral-200 disabled:cursor-default"
      >
        <Image
          src={src}
          alt=""
          fill
          sizes={sizes}
          className={`object-cover ${disabled ? "opacity-40" : ""}`}
        />
        {mark && (
          <span className="absolute top-1.5 left-1.5 rounded bg-blue-600 px-1.5 py-0.5 text-xs font-medium text-white">
            {mark}
          </span>
        )}
        {badge && (
          <span className="absolute bottom-1.5 left-1.5 rounded bg-white/90 px-1.5 py-0.5 text-xs font-medium">
            {badge}
          </span>
        )}
        {selecting && (
          <span
            className={`absolute inset-0 rounded-lg ${selected ? "bg-blue-600/25 ring-4 ring-blue-600 ring-inset" : ""}`}
          >
            <span
              className={`absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white ${selected ? "bg-blue-600 text-white" : "bg-black/30"}`}
            >
              {selected && <Check className="h-4 w-4" aria-hidden="true" />}
            </span>
          </span>
        )}
      </button>
      {onRemove && !selecting && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Tirar do capítulo. ${label}: ${alt}`}
          title="Tirar do capítulo"
          className="absolute top-0 right-0 flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg transition-opacity pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-neutral-900 shadow-sm hover:text-red-700">
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  );
}
