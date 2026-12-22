"use client";

import { useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import type { StoryChapter } from "@/data/couple";
import { Lightbox } from "./Lightbox";
import { MediaTile } from "./MediaTile";
import { CenaBento } from "./personagens/CenaBento";
import { CenaPedido } from "./personagens/CenaPedido";

// Capa + duas fotos de apoio; as demais ficam no álbum do capítulo
const FEATURED = 3;
const BENTO_CHAPTER = "nossa-familia";
const PROPOSAL_CHAPTER = "nosso-pedido";

interface ChapterProps {
  chapter: StoryChapter;
  flipped: boolean;
  /** Títulos e fotos servem de chão para os personagens. */
  floors: boolean;
  onOpen: (mediaIndex: number) => void;
}

function Chapter({ chapter, flipped, floors, onOpen }: ChapterProps) {
  const [albumOpen, setAlbumOpen] = useState(false);
  const wide = chapter.layout === "wide";
  const [cover, ...support] = chapter.images.slice(0, FEATURED);
  const album = chapter.images.slice(FEATURED);
  // Sem foto nenhuma, o capítulo é só o texto, centralizado
  const centered = wide || !cover;
  const albumId = `album-${chapter.id}`;

  const text = (
    <div className={centered ? "mx-auto max-w-2xl text-center" : ""}>
      <p className="text-sm text-accent-strong">{chapter.era}</p>
      <h3
        data-piso={floors ? "texto" : undefined}
        className="mt-2 font-serif text-4xl leading-[1.05] font-normal sm:text-5xl"
      >
        {chapter.title}
      </h3>
      <p className="mt-4 max-w-[60ch] leading-relaxed text-text-secondary">
        {chapter.description}
      </p>
    </div>
  );

  const supportTiles = support.length > 0 && (
    <div
      className={
        wide && support.length === 1
          ? "mx-auto w-1/2"
          : "grid grid-cols-2 gap-3 sm:gap-5"
      }
    >
      {support.map((item, i) => (
        <MediaTile
          key={item.src}
          item={item}
          aspect={wide ? "aspect-[4/5]" : "aspect-[3/4]"}
          sizes={
            wide
              ? "(max-width: 1152px) 50vw, 34rem"
              : "(max-width: 1024px) 50vw, 17rem"
          }
          floor={floors}
          onOpen={() => onOpen(i + 1)}
        />
      ))}
    </div>
  );

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
    >
      {centered ? (
        <div className="space-y-8 sm:space-y-10">
          {text}
          {cover && (
            <MediaTile
              item={cover}
              aspect="aspect-[4/3] sm:aspect-[16/9]"
              sizes="(max-width: 1152px) 100vw, 70rem"
              floor={floors}
              onOpen={() => onOpen(0)}
            />
          )}
          {supportTiles && (
            <div className="mx-auto max-w-3xl">{supportTiles}</div>
          )}
        </div>
      ) : (
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
          {cover && (
            <div className={flipped ? "lg:order-2" : ""}>
              <MediaTile
                item={cover}
                aspect="aspect-[4/5]"
                sizes="(max-width: 1024px) 100vw, 34rem"
                floor={floors}
                onOpen={() => onOpen(0)}
              />
            </div>
          )}
          <div className="space-y-8">
            {text}
            {supportTiles}
          </div>
        </div>
      )}

      {album.length > 0 && (
        <div className="mt-8 text-center sm:mt-10">
          <button
            type="button"
            onClick={() => setAlbumOpen((open) => !open)}
            aria-expanded={albumOpen}
            aria-controls={albumId}
            className="cursor-pointer border-b border-accent py-2 font-serif text-xl italic text-accent-strong transition-colors hover:border-accent-strong"
          >
            {albumOpen
              ? "Fechar o álbum"
              : `Abrir o álbum, com mais ${album.length} memórias`}
          </button>

          <div
            id={albumId}
            hidden={!albumOpen}
            className="mt-8 columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4"
          >
            {albumOpen &&
              album.map((item, i) => (
                <div
                  key={item.src}
                  className="mb-3 break-inside-avoid sm:mb-4"
                >
                  <MediaTile
                    item={item}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 17rem"
                    floor={floors}
                    onOpen={() => onOpen(i + FEATURED)}
                  />
                </div>
              ))}
          </div>
        </div>
      )}
    </motion.article>
  );
}

export function StorySection({ chapters }: { chapters: StoryChapter[] }) {
  const [active, setActive] = useState<{
    chapter: StoryChapter;
    index: number;
  } | null>(null);

  const paused = active !== null;

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="historia"
        className="scroll-mt-16 py-20 sm:py-28"
      >
        <div className="px-5 sm:px-8">
          <header className="mx-auto max-w-2xl text-center">
            <h2 className="font-serif text-5xl font-normal sm:text-6xl">
              Nossa história
            </h2>
            <p className="mt-4 leading-relaxed text-text-secondary sm:text-lg">
              Oito anos de caminhada, rumo aos nove em 14 de abril e ao dia
              mais bonito das nossas vidas.
            </p>
          </header>
        </div>

        <div className="mt-16 space-y-24 sm:mt-24 sm:space-y-36">
          {chapters.map((chapter, i) => (
            <div key={chapter.id}>
              <div className="px-5 sm:px-8">
                <div className="mx-auto max-w-6xl">
                  <Chapter
                    chapter={chapter}
                    flipped={i % 2 === 1}
                    floors={chapter.id === PROPOSAL_CHAPTER}
                    onOpen={(index) => setActive({ chapter, index })}
                  />
                </div>
              </div>
              {/* Os palcos ocupam a largura toda da janela */}
              {chapter.id === BENTO_CHAPTER && <CenaBento paused={paused} />}
              {chapter.id === PROPOSAL_CHAPTER && (
                <CenaPedido paused={paused} />
              )}
            </div>
          ))}
        </div>

        {active && (
          <Lightbox
            title={active.chapter.title}
            items={active.chapter.images}
            index={active.index}
            onChange={(index) => setActive({ ...active, index })}
            onClose={() => setActive(null)}
          />
        )}
      </section>
    </MotionConfig>
  );
}
