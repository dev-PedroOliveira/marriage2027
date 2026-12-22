import Image from "next/image";
import { Archive, ImageOff } from "lucide-react";
import { STORY_CHAPTERS } from "@/data/couple";
import type { Album } from "@/lib/album";
import { photoCount } from "./ui";

/** Item aberto quando não é um capítulo. */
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

interface ChapterNavProps {
  album: Album;
  storedCount: number;
  view: string;
  onChange: (view: string) => void;
}

export function ChapterNav({
  album,
  storedCount,
  view,
  onChange,
}: ChapterNavProps) {
  const items = [
    ...STORY_CHAPTERS.map(({ id, title }) => ({
      id,
      title,
      short: SHORT_TITLES[id] ?? title,
      count: album[id].length,
      cover: album[id][0],
    })),
    {
      id: STORED_VIEW,
      title: "Guardadas",
      short: "Guardadas",
      count: storedCount,
      cover: undefined,
    },
  ];

  return (
    <nav
      aria-label="Capítulos"
      className="sticky top-14 z-10 border-b border-neutral-200 bg-white lg:top-16 lg:h-[calc(100dvh-4rem)] lg:w-70 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-b-0"
    >
      <ul className="flex gap-2 overflow-x-auto px-4 py-2 lg:flex-col lg:gap-1 lg:p-3">
        {items.map(({ id, title, short, count, cover }) => {
          const active = id === view;
          const Placeholder = id === STORED_VIEW ? Archive : ImageOff;
          return (
            <li
              key={id}
              className={`shrink-0 ${id === STORED_VIEW ? "lg:mt-2 lg:border-t lg:border-neutral-200 lg:pt-3" : ""}`}
            >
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
                <span className="relative hidden h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-neutral-200 text-neutral-600 lg:flex">
                  {cover ? (
                    <Image
                      src={cover}
                      alt=""
                      fill
                      sizes="3rem"
                      className="object-cover"
                    />
                  ) : (
                    <Placeholder className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <span className="whitespace-nowrap lg:hidden">
                  {short} <span className="font-normal">({count})</span>
                </span>
                <span className="hidden min-w-0 lg:block">
                  <span className="block leading-snug">{title}</span>
                  <span className="block text-xs font-normal text-neutral-600">
                    {photoCount(count)}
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
