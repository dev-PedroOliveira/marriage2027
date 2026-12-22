import type { FotoDaFlor } from "@/components/capa/fotos";
import type { Cover } from "@/lib/cover";
import { FlowerCrop } from "./FlowerCrop";
import { PANEL } from "./ui";

export const flowerName = (slot: number) => `Flor ${slot + 1}`;

interface CoverGridProps {
  cover: Cover;
  /** As oito fotos que o site mostra, já com as provisórias. */
  photos: FotoDaFlor[];
  onOpen: (slot: number) => void;
}

export function CoverGrid({ cover, photos, onOpen }: CoverGridProps) {
  return (
    <section className={PANEL}>
      {/* No computador, a largura acompanha a altura da janela: as oito cabem sem rolar */}
      <ol className="mx-auto grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4 lg:max-w-[clamp(36rem,calc((100dvh-18rem)*2.1),68rem)] lg:gap-x-6">
        {photos.map((photo, slot) => {
          const chosen = cover[slot] !== null;
          return (
            <li key={photo.src}>
              <button
                type="button"
                onClick={() => onOpen(slot)}
                aria-haspopup="dialog"
                aria-label={`${flowerName(slot)}${chosen ? "" : ", provisória"}: ${photo.alt}`}
                className="group flex w-full cursor-pointer flex-col items-center gap-2 rounded-lg text-sm"
              >
                <span
                  className={`relative block aspect-square w-full rounded-full ring-2 ring-offset-2 transition-shadow group-hover:ring-blue-600 ${chosen ? "ring-neutral-300" : "ring-neutral-200"}`}
                >
                  <FlowerCrop photo={photo} width={250} />
                </span>
                <span className="flex min-h-6 flex-wrap items-center justify-center gap-x-2 gap-y-1">
                  <span className="font-medium">{flowerName(slot)}</span>
                  {!chosen && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-900">
                      Provisória
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
