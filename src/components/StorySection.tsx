"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import type { StoryChapter } from "@/data/couple";
import { Gallery, type GalleryHandle } from "./gallery/Gallery";
import { Lightbox } from "./Lightbox";
import { CenaBento } from "./personagens/CenaBento";
import { CenaPedido } from "./personagens/CenaPedido";
import { Petals } from "./Petals";
import styles from "./StorySection.module.css";

const SCENES: Record<string, "bento" | "pedido" | undefined> = {
  "nossa-familia": "bento",
  "nosso-pedido": "pedido",
};

interface ChapterProps {
  chapter: StoryChapter;
  tone: "blue" | "paper";
  /** Uma foto está ampliada, neste capítulo ou em outro. */
  paused: boolean;
  /** Foto deste capítulo que está ampliada. */
  open: number | null;
  onOpen: (photo: number | null) => void;
}

function Chapter({ chapter, tone, paused, open, onOpen }: ChapterProps) {
  const { id, era, title, description, images } = chapter;
  const scene = SCENES[id];
  const gallery = useRef<GalleryHandle>(null);
  const { ref, arrived } = useArrival();
  const [proposing, setProposing] = useState(false);
  const [replaySlot, setReplaySlot] = useState<HTMLSpanElement | null>(null);

  const show = (photo: number | null) => {
    onOpen(photo);
    // A foto ampliada deixa o lugar dela vazio na parede
    gallery.current?.lift(photo);
  };

  return (
    <section
      ref={ref}
      className={styles.chapter}
      data-tone={tone}
      data-stage={scene}
      data-empty={images.length === 0 || undefined}
      data-arrived={arrived || undefined}
    >
      <div className={styles.space}>
        <div className={styles.text}>
          <div>
            <p className={styles.era}>
              {era}
              {scene === "pedido" && <span ref={setReplaySlot} />}
            </p>
            {/* No pedido, dá para subir no título */}
            <h2 data-piso={scene === "pedido" ? "" : undefined}>{title}</h2>
          </div>
          <p className={styles.description}>{description}</p>
        </div>
        {images.length > 0 && (
          <Gallery
            images={images}
            title={title}
            paused={paused}
            // Durante o pedido, a cena é o que importa
            calm={proposing}
            handle={gallery}
            onOpen={show}
            className={styles.gallery}
          />
        )}
      </div>

      {/* Os palcos ocupam a largura toda da janela */}
      {scene === "bento" && <CenaBento paused={paused} />}
      {scene === "pedido" && (
        <CenaPedido paused={paused} replaySlot={replaySlot} onProposal={setProposing} />
      )}

      {open !== null && (
        <Lightbox
          title={title}
          items={images}
          index={open}
          onChange={show}
          onClose={() => show(null)}
          origin={(photo) => gallery.current?.rectOf(photo) ?? null}
          preview={(photo) => gallery.current?.preview(photo)}
        />
      )}
    </section>
  );
}

/** Marca a primeira vez que o capítulo aparece na janela. */
function useArrival() {
  const ref = useRef<HTMLElement>(null);
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setArrived(true);
      },
      // Quem rola depressa já encontra o texto no lugar ou quase
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, arrived };
}

export function StorySection({ chapters }: { chapters: StoryChapter[] }) {
  const [active, setActive] = useState<{ id: string; photo: number } | null>(null);

  return (
    <div id="historia" className="scroll-mt-16">
      {chapters.map((chapter, i) => (
        <Fragment key={chapter.id}>
          {i > 0 && <Petals />}
          <Chapter
            chapter={chapter}
            tone={i % 2 === 0 ? "blue" : "paper"}
            paused={active !== null}
            open={active?.id === chapter.id ? active.photo : null}
            onOpen={(photo) =>
              setActive(photo === null ? null : { id: chapter.id, photo })
            }
          />
        </Fragment>
      ))}
      {/* Do último capítulo para a carta */}
      <Petals />
    </div>
  );
}
