import Image from "next/image";
import { Archive, ImageOff, ListChecks, type LucideIcon } from "lucide-react";
import { STORY_CHAPTERS } from "@/data/couple";
import type { FotoDaFlor } from "@/components/capa/fotos";
import type { Album } from "@/lib/album";
import { coverPhotos, FLOWERS, type Cover } from "@/lib/cover";
import { FlowerCrop } from "./FlowerCrop";
import { photoCount } from "./ui";

/** Itens do menu que não são capítulos. */
export const COVER_VIEW = "capa";
export const PLANS_VIEW = "planos";
export const STORED_VIEW = "guardadas";

// Só para a fileira de botões do celular
const SHORT_TITLES: Record<string, string> = {
  "onde-tudo-comecou": "O começo",
  "oito-anos-juntos": "Crescer juntos",
  "dra-luiza-uerj": "Medicina",
  "nossa-familia": "Bento",
  "nosso-pedido": "O pedido",
  "nossos-dias-14": "Dias 14",
};

interface NavItem {
  id: string;
  title: string;
  short: string;
  count: string;
  /** Para a fileira do celular. */
  shortCount: string | number;
  thumb?: string;
  icon: LucideIcon;
  className?: string;
}

interface ChapterNavProps {
  cover: Cover;
  coverPhoto: FotoDaFlor;
  album: Album;
  planCount: number;
  storedCount: number;
  view: string;
  onChange: (view: string) => void;
}

export function ChapterNav({
  cover,
  coverPhoto,
  album,
  planCount,
  storedCount,
  view,
  onChange,
}: ChapterNavProps) {
  const chosen = coverPhotos(cover).length;
  const items: NavItem[] = [
    {
      id: COVER_VIEW,
      title: "Capa",
      short: "Capa",
      count: `${chosen} de ${FLOWERS}`,
      shortCount: `${chosen} de ${FLOWERS}`,
      icon: ImageOff,
      className: "lg:mb-2 lg:border-b lg:border-neutral-200 lg:pb-3",
    },
    ...STORY_CHAPTERS.map(({ id, title }) => ({
      id,
      title,
      short: SHORT_TITLES[id] ?? title,
      count: photoCount(album[id].length),
      shortCount: album[id].length,
      thumb: album[id][0],
      icon: ImageOff,
    })),
    {
      id: PLANS_VIEW,
      title: "Planos",
      short: "Planos",
      count: planCount === 1 ? "1 plano" : `${planCount} planos`,
      shortCount: planCount,
      icon: ListChecks,
      className: "lg:mt-2 lg:border-t lg:border-neutral-200 lg:pt-3",
    },
    {
      id: STORED_VIEW,
      title: "Guardadas",
      short: "Guardadas",
      count: photoCount(storedCount),
      shortCount: storedCount,
      icon: Archive,
      className: "lg:mt-2 lg:border-t lg:border-neutral-200 lg:pt-3",
    },
  ];

  return (
    <nav
      aria-label="Partes do site"
      className="sticky top-14 z-10 border-b border-neutral-200 bg-white lg:top-16 lg:h-[calc(100dvh-4rem)] lg:w-70 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-b-0"
    >
      <ul className="flex gap-2 overflow-x-auto px-4 py-2 lg:flex-col lg:gap-1 lg:p-3">
        {items.map((item) => {
          const { id, title, thumb, icon: Icon } = item;
          const active = id === view;
          return (
            <li key={id} className={`shrink-0 ${item.className ?? ""}`}>
              <button
                type="button"
                aria-current={active ? "true" : undefined}
                onClick={(event) => {
                  event.currentTarget.scrollIntoView({
                    block: "nearest",
                    inline: "center",
                  });
                  onChange(id);
                }}
                className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg border px-3 text-left text-sm transition-colors lg:border-transparent lg:p-2 ${
                  active
                    ? "border-blue-600 bg-blue-50 font-medium text-blue-800"
                    : "border-neutral-300 hover:bg-neutral-100"
                }`}
              >
                <span
                  className={`relative hidden h-12 w-12 shrink-0 items-center justify-center overflow-hidden text-neutral-600 lg:flex ${id === COVER_VIEW ? "rounded-full" : "rounded-md bg-neutral-200"}`}
                >
                  {id === COVER_VIEW ? (
                    <FlowerCrop photo={coverPhoto} width={48} />
                  ) : thumb ? (
                    <Image
                      src={thumb}
                      alt=""
                      fill
                      sizes="3rem"
                      className="object-cover"
                    />
                  ) : (
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <span className="whitespace-nowrap lg:hidden">
                  {item.short}{" "}
                  <span className="font-normal">({item.shortCount})</span>
                </span>
                <span className="hidden min-w-0 lg:block">
                  <span className="block leading-snug">{title}</span>
                  <span className="block text-xs font-normal text-neutral-600">
                    {item.count}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
