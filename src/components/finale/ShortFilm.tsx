"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { flushSync } from "react-dom";
import { LoaderCircle, Play } from "lucide-react";
import { askBreeze } from "../petals/breeze";
import styles from "./film.module.css";

type Stage = "cover" | "loading" | "playing" | "failed";

/** O que o botão da capa oferece, conforme até onde o vídeo já foi. */
const INVITES = {
  start: { text: "Assistir", label: "Assistir ao curta da nossa história" },
  middle: { text: "Continuar", label: "Continuar o curta da nossa história" },
  end: {
    text: "Assistir de novo",
    label: "Assistir de novo ao curta da nossa história",
  },
} as const;

const FAILED = "O vídeo não carregou. Toque para tentar de novo.";

/** No iPhone, a tela cheia é do próprio aparelho e não está nos tipos do DOM. */
type PhoneVideo = HTMLVideoElement & { webkitExitFullscreen?: () => void };

/** No computador, devolve quando a tela cheia acaba de fechar. */
function leaveFullscreen(video: PhoneVideo): Promise<void> | undefined {
  if (document.fullscreenElement) return document.exitFullscreen().catch(() => {});
  video.webkitExitFullscreen?.();
}

/** O curta dos dois: a capa em aquarela vira o vídeo no toque e volta no fim. */
export function ShortFilm() {
  const videoRef = useRef<PhoneVideo>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [stage, setStage] = useState<Stage>("cover");
  const [reached, setReached] = useState<keyof typeof INVITES>("start");
  const playing = stage === "playing";
  const failed = stage === "failed";
  const invite = INVITES[reached];

  useEffect(() => (playing ? askBreeze("stop") : undefined), [playing]);

  // A capa precisa voltar antes do foco: escondida, ela não o recebe.
  // Ao fechar a tela cheia, o navegador devolve o foco ao vídeo, então vale de novo depois
  const cover = useCallback((next: "cover" | "failed", leaving?: Promise<void>) => {
    const hadFocus = document.activeElement === videoRef.current;
    const focus = () => buttonRef.current?.focus({ preventScroll: true });
    flushSync(() => setStage(next));
    if (!hadFocus) return;
    focus();
    void leaving?.then(focus);
  }, []);

  const finish = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const leaving = leaveFullscreen(video);
    video.currentTime = 0;
    setReached("end");
    cover("cover", leaving);
  }, [cover]);

  // iPhone: a tela cheia do aparelho fechou. Depois do fim, o tempo já voltou a zero
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const closed = () => {
      if (video.error) return;
      if (video.ended) {
        finish();
        return;
      }
      video.pause();
      if (video.currentTime > 0) setReached("middle");
      cover("cover");
    };
    video.addEventListener("webkitendfullscreen", closed);
    return () => video.removeEventListener("webkitendfullscreen", closed);
  }, [cover, finish]);

  // O play sai direto do toque: depois de uma espera, o iPhone o recusa
  const start = () => {
    const video = videoRef.current;
    if (!video || stage === "loading") return;
    if (failed) video.load();
    video.play().catch((error: unknown) => {
      const stopped = error instanceof DOMException && error.name === "AbortError";
      setStage(stopped ? "cover" : "failed");
    });
    setStage("loading");
  };

  const reveal = () => {
    if (document.activeElement === buttonRef.current) {
      videoRef.current?.focus({ preventScroll: true });
    }
    setStage("playing");
  };

  const fail = () => {
    if (stage === "cover" || !videoRef.current) return;
    cover("failed", leaveFullscreen(videoRef.current));
  };

  return (
    <section id="curta" aria-labelledby="titulo-curta" className={styles.film}>
      <div className={styles.heading}>
        <h2 id="titulo-curta">O curta da nossa história</h2>
        <p>Aperte o play e aumente o som.</p>
      </div>

      <div className={styles.frame}>
        <div className={styles.box}>
          {/* Sem playsInline: no iPhone, o vídeo abre em tela cheia e vira com o aparelho */}
          <video
            ref={videoRef}
            src="/media/curta-nossa-historia.mp4"
            preload="none"
            controls={playing}
            tabIndex={playing ? 0 : -1}
            aria-label="Curta da nossa história"
            onPlaying={reveal}
            onEnded={finish}
            onError={fail}
          />

          <button
            ref={buttonRef}
            type="button"
            onClick={start}
            inert={playing}
            aria-label={failed ? "Tentar de novo o curta da nossa história" : invite.label}
            aria-busy={stage === "loading"}
            className={styles.cover}
          >
            <Image
              src="/media/curta-nossa-historia.webp"
              alt=""
              fill
              sizes="(max-width: 767px) 100vw, 90vw"
            />
            <span className={styles.invite}>
              <span className={styles.circle}>
                {stage === "loading" ? (
                  <LoaderCircle className={styles.waiting} aria-hidden="true" />
                ) : (
                  <Play className={styles.play} aria-hidden="true" />
                )}
              </span>
              <span className={styles.label}>
                {failed ? FAILED : invite.text}
                {!failed && reached !== "middle" && <small>2 min</small>}
              </span>
            </span>
          </button>

          {/* Fora do botão, porque o nome dele esconde o texto de dentro de quem usa leitor de tela */}
          <p role="status" className="sr-only">
            {failed ? FAILED : ""}
          </p>
        </div>
      </div>
    </section>
  );
}
