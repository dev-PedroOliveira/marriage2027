"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { StoryMedia } from "@/data/couple";
import { useStill } from "../useStill";
import { GalleryEngine } from "./engine";
import type { Rect } from "./geometry";
import styles from "./gallery.module.css";

export interface GalleryHandle {
  rectOf: (photo: number) => Rect | null;
  lift: (photo: number | null) => void;
  /** Endereço da foto como já está na tela. */
  preview: (photo: number) => string | undefined;
}

interface GalleryProps {
  /** As três primeiras são as escolhidas no painel. */
  images: StoryMedia[];
  title: string;
  /** Com a ampliação aberta. */
  paused: boolean;
  /** Durante o pedido, as fotos quase param. */
  calm: boolean;
  handle: Ref<GalleryHandle>;
  onOpen: (photo: number) => void;
  className?: string;
}

/** As fotos do capítulo em uma parede curva, de ponta a ponta da tela. */
export function Gallery({
  images, title, paused, calm, handle, onOpen, className,
}: GalleryProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const plainRef = useRef<HTMLDivElement>(null);
  const engine = useRef<GalleryEngine | null>(null);
  const opened = useRef(onOpen);
  const state = useRef({ paused, calm });
  const still = useStill();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    opened.current = onOpen;
    state.current = { paused, calm };
    engine.current?.setPaused(paused);
    engine.current?.setCalm(calm);
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host || failed) return;
    const created = new GalleryEngine(host, {
      images,
      still,
      onOpen: (photo) => opened.current(photo),
      onFail: () => setFailed(true),
    });
    engine.current = created;
    created.setPaused(state.current.paused);
    created.setCalm(state.current.calm);
    return () => {
      engine.current = null;
      created.destroy();
    };
  }, [images, still, failed]);

  useImperativeHandle(
    handle,
    () => ({
      rectOf: (photo) =>
        engine.current?.rectOf(photo) ??
        plainRef.current?.children[photo]?.getBoundingClientRect() ??
        null,
      lift: (photo) => engine.current?.lift(photo),
      preview: (photo) => engine.current?.preview(photo),
    }),
    [],
  );

  if (failed) {
    return (
      <div role="group" aria-label={`Fotos: ${title}`} className={className}>
        <div ref={plainRef} className={styles.plain}>
          {images.map((image, photo) => (
            <button
              key={image.src}
              type="button"
              aria-label={`Abrir foto: ${image.alt}`}
              style={{ aspectRatio: Math.min(1.4, Math.max(0.62, image.width / image.height)) }}
              onClick={() => onOpen(photo)}
            >
              <Image
                src={image.src}
                alt=""
                width={image.width}
                height={image.height}
                sizes="(max-width: 600px) 60vw, 30vw"
              />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div role="group" aria-label={`Fotos: ${title}`} className={className}>
      <div ref={hostRef} className={`${styles.host} h-full w-full`} />
      {still && images.length > 3 && (
        <div className={styles.arrows}>
          <button type="button" aria-label="Fotos anteriores" onClick={() => engine.current?.nudge(-1)}>
            <ChevronLeft aria-hidden className="h-5 w-5" />
          </button>
          <button type="button" aria-label="Próximas fotos" onClick={() => engine.current?.nudge(1)}>
            <ChevronRight aria-hidden className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
