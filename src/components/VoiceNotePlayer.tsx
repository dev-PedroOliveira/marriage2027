"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

interface VoiceNotePlayerProps {
  audioSrc?: string | null;
  label?: string;
}

const DEMO_DURATION = 45;

// Alturas determinísticas (0–100%) para 32 barras — zero aleatoriedade no render (hidratação segura)
const WAVEFORM_BARS = [
  28, 44, 62, 38, 76, 92, 54, 40,
  84, 96, 66, 48, 72, 88, 60, 34,
  52, 78, 94, 68, 44, 82, 90, 58,
  42, 74, 86, 64, 36, 56, 70, 32,
] as const;

function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function VoiceNotePlayer({
  audioSrc = null,
  label = "Nota de voz · Pedro",
}: VoiceNotePlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(DEMO_DURATION);
  const [tick, setTick] = useState(0);

  const hasAudio = Boolean(audioSrc && audioSrc.trim().length > 0);

  // Modo demonstração suave (sem requisições HTTP quando audioSrc é null)
  useEffect(() => {
    if (hasAudio || !isPlaying) return;

    const interval = setInterval(() => {
      setTick((prev) => prev + 1);
      setCurrentTime((prev) => {
        const next = prev + 0.25;
        if (next >= DEMO_DURATION) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
    }, 250);

    return () => clearInterval(interval);
  }, [hasAudio, isPlaying]);

  // Sincronização de áudio HTML5 real quando audioSrc estiver presente
  useEffect(() => {
    if (!hasAudio) return;
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      setTick((prev) => prev + 1);
    };
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [hasAudio]);

  const togglePlayback = () => {
    if (hasAudio && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        void audioRef.current.play();
        setIsPlaying(true);
      }
      return;
    }

    setIsPlaying((prev) => !prev);
  };

  const handleSeek = (barIndex: number) => {
    const ratio = (barIndex + 0.5) / WAVEFORM_BARS.length;
    const targetTime = ratio * duration;
    setCurrentTime(targetTime);
    if (hasAudio && audioRef.current) {
      audioRef.current.currentTime = targetTime;
    }
  };

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const activeCount = Math.floor(progressRatio * WAVEFORM_BARS.length);

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      {hasAudio && audioSrc && (
        <audio ref={audioRef} src={audioSrc} preload="metadata" />
      )}

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={isPlaying ? "Pausar nota de voz" : "Reproduzir nota de voz"}
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--accent-strong)] text-[var(--accent-foreground)] transition-opacity duration-200 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-strong)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
        >
          {isPlaying ? (
            <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="truncate font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-secondary)]">
              {label}
            </span>
            <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div
            role="group"
            aria-label="Forma de onda do áudio"
            className="flex h-9 items-center gap-[3px]"
          >
            {WAVEFORM_BARS.map((baseHeight, index) => {
              const isPlayed = index < activeCount;
              const isCurrent = isPlaying && index === activeCount;
              const pulseOffset =
                isPlaying && index <= activeCount + 2
                  ? ((tick + index) % 3 === 0 ? 12 : -6)
                  : 0;
              const heightPct = Math.max(
                18,
                Math.min(100, baseHeight + pulseOffset),
              );

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => handleSeek(index)}
                  aria-label={`Ir para barra ${index + 1} de ${WAVEFORM_BARS.length}`}
                  className="flex h-full flex-1 cursor-pointer items-center justify-center focus-visible:outline-none"
                >
                  <span
                    className={`w-full rounded-full transition-all duration-200 ${
                      isPlayed || isCurrent
                        ? "bg-[var(--accent-strong)]"
                        : "bg-[var(--border)] hover:bg-[var(--accent)]/70"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {!hasAudio && (
        <p className="mt-2.5 pl-15 font-mono text-[11px] text-[var(--text-secondary)]">
          Áudio do Pedro · pronto para gravar
        </p>
      )}
    </div>
  );
}
