"use client";

import { useState, type Ref } from "react";
import { MotionConfig, motion } from "framer-motion";
import type { StoryChapter } from "@/data/couple";
import { Lightbox } from "./Lightbox";
import { MediaTile } from "./MediaTile";
import { CenaBento } from "./personagens/CenaBento";
import { CenaPedido } from "./personagens/CenaPedido";
import styles from "./StorySection.module.css";

// A montagem usa até três fotos; as demais ficam no álbum do capítulo
const FEATURED = 3;
const BENTO_CHAPTER = "nossa-familia";
const PROPOSAL_CHAPTER = "nosso-pedido";

interface ChapterProps {
  chapter: StoryChapter;
  flipped: boolean;
  /** Títulos e fotos servem de chão para os personagens. */
  floors: boolean;
  /** Lugar à direita do link do álbum. */
  besideAlbum?: Ref<HTMLSpanElement>;
  onOpen: (mediaIndex: number) => void;
}

function Chapter({
  chapter,
  flipped,
  floors,
  besideAlbum,
  onOpen,
}: ChapterProps) {
  const [albumOpen, setAlbumOpen] = useState(false);
  const [big, small, side] = chapter.images;
  const album = chapter.images.slice(FEATURED);
  const albumId = `album-${chapter.id}`;

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className={styles.pair} data-flipped={flipped || undefined}>
        {big && (
          <div
            className={styles.photos}
            data-count={Math.min(chapter.images.length, FEATURED)}
          >
            <div className={styles.big}>
              <MediaTile
                item={big}
                aspect="h-full"
                sizes="(max-width: 1024px) 65vw, 28rem"
                floor={floors}
                onOpen={() => onOpen(0)}
              />
            </div>
            {small && (
              <div className={styles.small}>
                <MediaTile
                  item={small}
                  aspect="h-full"
                  sizes="(max-width: 1024px) 30vw, 14rem"
                  floor={floors}
                  onOpen={() => onOpen(1)}
                />
              </div>
            )}
            {side && (
              <div className={styles.side}>
                <MediaTile
                  item={side}
                  aspect="h-full"
                  sizes="(max-width: 1024px) 36vw, 16rem"
                  onOpen={() => onOpen(2)}
                />
                {/* Foto em arco: só dá para pisar no alto, não nos cantos */}
                {floors && (
                  <span aria-hidden data-piso="caixa" className={styles.top} />
                )}
              </div>
            )}
          </div>
        )}
        <div className={big ? styles.text : styles.textAlone}>
          <p className="text-sm text-accent-strong">{chapter.era}</p>
          <h2 data-piso={floors ? "texto" : undefined}>{chapter.title}</h2>
          <p className={styles.description}>{chapter.description}</p>
        </div>
      </div>

      {(album.length > 0 || besideAlbum) && (
        <div className={styles.album}>
          <div className="flex items-baseline justify-center gap-6 whitespace-nowrap">
            {album.length > 0 && (
              <button
                type="button"
                onClick={() => setAlbumOpen((open) => !open)}
                aria-expanded={albumOpen}
                aria-controls={albumId}
                className="cursor-pointer border-b border-accent py-1.5 font-serif text-xl italic text-accent-strong transition-colors hover:border-accent-strong"
              >
                {albumOpen ? (
                  "Fechar o álbum"
                ) : besideAlbum ? (
                  <>
                    Abrir o álbum
                    <span className="sm:hidden"> ({album.length})</span>
                    <span className="max-sm:hidden">
                      , com mais {album.length} memórias
                    </span>
                  </>
                ) : (
                  `Abrir o álbum, com mais ${album.length} memórias`
                )}
              </button>
            )}
            {besideAlbum && <span ref={besideAlbum} />}
          </div>

          {album.length > 0 && (
            <div
              id={albumId}
              hidden={!albumOpen}
              className="mt-6 columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4"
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
          )}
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

  const [replaySlot, setReplaySlot] = useState<HTMLSpanElement | null>(null);
  const paused = active !== null;

  return (
    <MotionConfig reducedMotion="user">
      <div id="historia" className="scroll-mt-16">
        {chapters.map((chapter, i) => {
          const bento = chapter.id === BENTO_CHAPTER;
          const proposal = chapter.id === PROPOSAL_CHAPTER;
          return (
            <section
              key={chapter.id}
              className={styles.chapter}
              data-tone={i % 2 === 0 ? "blue" : "paper"}
              data-stage={bento ? "bento" : proposal ? "pedido" : undefined}
            >
              <Chapter
                chapter={chapter}
                flipped={i % 2 === 1}
                floors={proposal}
                besideAlbum={proposal ? setReplaySlot : undefined}
                onOpen={(index) => setActive({ chapter, index })}
              />
              {/* Os palcos ocupam a largura toda da janela */}
              {bento && <CenaBento paused={paused} />}
              {proposal && (
                <CenaPedido paused={paused} replaySlot={replaySlot} />
              )}
            </section>
          );
        })}

        {active && (
          <Lightbox
            title={active.chapter.title}
            items={active.chapter.images}
            index={active.index}
            onChange={(index) => setActive({ ...active, index })}
            onClose={() => setActive(null)}
          />
        )}
      </div>
    </MotionConfig>
  );
}
