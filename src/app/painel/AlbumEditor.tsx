"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ImagePlus } from "lucide-react";
import { STORY_CHAPTERS } from "@/data/couple";
import {
  isUploadedPhoto,
  mediaFromSrc,
  MAX_PHOTOS,
  ORIGINAL_PHOTOS,
  type Album,
  type AlbumSnapshot,
} from "@/lib/album";
import { addPhotos, storedPhotos } from "@/lib/album-edit";
import { apagarFoto, sair, salvarAlbum } from "./actions";
import { PhotoMenu } from "./PhotoMenu";
import { UnreadablePhotoError, uploadPhoto } from "./upload";

const SLOTS = ["Grande", "Pequena 1", "Pequena 2"];
const PARALLEL_UPLOADS = 3;
const GHOST_BUTTON =
  "inline-flex h-11 cursor-pointer items-center justify-center rounded-full border border-accent px-5 text-sm font-medium text-accent-strong transition-colors hover:bg-surface disabled:cursor-default disabled:opacity-60";
const SOLID_BUTTON =
  "inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-accent-strong px-5 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-60";

interface FailedUpload {
  file: File;
  reason: string;
  canRetry: boolean;
}

interface AlbumEditorProps {
  snapshot: AlbumSnapshot;
  uploaded: string[];
  storageReady: boolean;
}

export function AlbumEditor({
  snapshot,
  uploaded: initialUploaded,
  storageReady,
}: AlbumEditorProps) {
  // O estado parte do servidor uma vez; depois, só salvar muda `saved`
  const [saved, setSaved] = useState(snapshot);
  const [album, setAlbum] = useState<Album>(snapshot.album);
  const [uploaded, setUploaded] = useState(initialUploaded);
  const [chapterId, setChapterId] = useState(STORY_CHAPTERS[0].id);
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [failed, setFailed] = useState<FailedUpload[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  const chapter =
    STORY_CHAPTERS.find(({ id }) => id === chapterId) ?? STORY_CHAPTERS[0];
  const photos = album[chapter.id];
  const stored = storedPhotos([...ORIGINAL_PHOTOS, ...uploaded], album);
  const total = Object.values(album).flat().length;
  const dirty = JSON.stringify(album) !== JSON.stringify(saved.album);
  const uploading = progress !== null;

  useEffect(() => {
    if (!dirty && !uploading) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, uploading]);

  const edit = (next: Album) => {
    setAlbum(next);
    setMessage(null);
  };

  const handleSave = async () => {
    if (total > MAX_PHOTOS) {
      setMessage(`O site aceita até ${MAX_PHOTOS} fotos. Agora são ${total}.`);
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const result = await salvarAlbum(album, saved.version);
      if (result.ok) setSaved({ version: result.version, album });
      setMessage(result.ok ? "Publicado." : result.error);
    } catch {
      setMessage(
        "Não foi possível salvar. Confira a internet ou entre no painel em outra aba e tente de novo.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (src: string): Promise<string | null> => {
    try {
      const result = await apagarFoto(src);
      if (!result.ok) return result.error;
    } catch {
      return "Não foi possível apagar. Confira a internet e tente de novo.";
    }
    setUploaded((current) => current.filter((photo) => photo !== src));
    setSelected(null);
    setMessage("Foto apagada.");
    return null;
  };

  const handleUpload = async (files: File[]) => {
    if (files.length === 0 || uploading) return;
    const target = chapter.id;
    const sent: (string | null)[] = files.map(() => null);
    const failures: FailedUpload[] = [];
    let next = 0;
    setMessage(null);
    setFailed([]);
    setProgress({ done: 0, total: files.length });

    const worker = async () => {
      while (next < files.length) {
        const index = next++;
        const file = files[index];
        try {
          sent[index] = await uploadPhoto(file);
        } catch (error) {
          const unreadable = error instanceof UnreadablePhotoError;
          failures.push({
            file,
            canRetry: !unreadable,
            reason: unreadable
              ? "Não consegui abrir esta foto. Tente em JPG."
              : "Falha no envio.",
          });
        }
        setProgress((current) =>
          current && { ...current, done: current.done + 1 },
        );
      }
    };
    await Promise.all(Array.from({ length: PARALLEL_UPLOADS }, worker));

    // Na ordem em que foram escolhidas, não na ordem em que terminaram
    const srcs = sent.filter((src) => src !== null);
    setUploaded((current) => [...current, ...srcs]);
    setAlbum((current) => addPhotos(current, target, srcs));
    setFailed(failures);
    setProgress(null);
  };

  const retryable = failed.filter(({ canRetry }) => canRetry);

  const tile = (src: string, label: string, className: string) => {
    const media = mediaFromSrc(src, chapter.title);
    return (
      <button
        type="button"
        onClick={() => setSelected(src)}
        aria-label={`${label}: ${media?.alt ?? "foto"}`}
        aria-haspopup="dialog"
        className={`relative block w-full cursor-pointer overflow-hidden rounded-md bg-surface ${className}`}
      >
        <Image
          src={src}
          alt=""
          fill
          sizes="(max-width: 640px) 50vw, 20rem"
          className="object-cover"
        />
      </button>
    );
  };

  const slot = (index: number, className: string) => (
    <div>
      {photos[index] ? (
        tile(photos[index], SLOTS[index], className)
      ) : (
        <div
          className={`rounded-md border border-dashed border-accent ${className}`}
        />
      )}
      <p className="mt-1.5 text-center text-sm text-text-secondary">
        {SLOTS[index]}
      </p>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl px-5 pt-6 pb-32">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 className="font-serif text-4xl font-normal">Fotos do site</h1>
        <div className="flex items-center gap-5 text-sm text-accent-strong">
          <Link
            href="/"
            target="_blank"
            className="inline-flex h-11 items-center underline underline-offset-4"
          >
            Ver o site
          </Link>
          <form
            action={sair}
            onSubmit={(event) => {
              if (
                (dirty || uploading) &&
                !window.confirm("Sair sem publicar as mudanças?")
              ) {
                event.preventDefault();
              }
            }}
          >
            <button
              type="submit"
              className="inline-flex h-11 cursor-pointer items-center underline underline-offset-4"
            >
              Sair
            </button>
          </form>
        </div>
      </header>

      {!storageReady && (
        <p className="mt-4 rounded-md bg-surface p-4 text-sm">
          O armazenamento de fotos ainda não foi configurado na Vercel. Dá para
          ver o álbum, mas não para enviar nem publicar.
        </p>
      )}

      <main>
        <label
          htmlFor="capitulo"
          className="mt-6 block text-sm text-text-secondary"
        >
          Capítulo
        </label>
        <select
          id="capitulo"
          value={chapter.id}
          onChange={(event) => setChapterId(event.target.value)}
          className="mt-1.5 h-12 w-full cursor-pointer rounded-md border border-accent bg-bg-elevated px-3 text-base"
        >
          {STORY_CHAPTERS.map(({ id, title }) => (
            <option key={id} value={id}>
              {album[id].length} · {title}
            </option>
          ))}
        </select>

        <section className="mt-10">
          <h2 className="font-serif text-3xl font-normal">Destaques</h2>
          {chapter.layout === "wide" ? (
            <div className="mt-4 space-y-4">
              {slot(0, "aspect-[4/3] sm:aspect-[16/9]")}
              <div className="grid grid-cols-2 gap-3">
                {slot(1, "aspect-[4/5]")}
                {slot(2, "aspect-[4/5]")}
              </div>
            </div>
          ) : (
            <div className="mt-4 grid items-center gap-4 sm:grid-cols-2">
              {slot(0, "aspect-[4/5]")}
              <div className="grid grid-cols-2 gap-3">
                {slot(1, "aspect-[3/4]")}
                {slot(2, "aspect-[3/4]")}
              </div>
            </div>
          )}
        </section>

        <section className="mt-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-3xl font-normal">Álbum</h2>
            <button
              type="button"
              disabled={uploading || !storageReady}
              onClick={() => fileInput.current?.click()}
              className={`${GHOST_BUTTON} gap-2`}
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              Adicionar fotos
            </button>
            {/* Este `accept` faz o iPhone converter HEIC em JPEG */}
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              onChange={(event) => {
                const files = [...(event.target.files ?? [])];
                event.target.value = "";
                void handleUpload(files);
              }}
            />
          </div>

          <p role="status" className="text-sm text-accent-strong">
            {progress && (
              <span className="mt-3 block">
                Enviando {Math.min(progress.done + 1, progress.total)} de{" "}
                {progress.total}
              </span>
            )}
          </p>
          {failed.length > 0 && (
            <div role="alert" className="mt-4 rounded-md bg-surface p-4 text-sm">
              <ul className="space-y-2">
                {failed.map(({ file, reason }, index) => (
                  <li key={index} className="break-words">
                    <strong className="font-medium">{file.name}</strong>:{" "}
                    {reason}
                  </li>
                ))}
              </ul>
              {retryable.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    void handleUpload(retryable.map(({ file }) => file))
                  }
                  className={`${GHOST_BUTTON} mt-4`}
                >
                  Tentar de novo
                </button>
              )}
            </div>
          )}

          {photos.length > SLOTS.length ? (
            <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {photos.slice(SLOTS.length).map((src, index) => (
                <li key={src}>
                  {tile(src, `Álbum, foto ${index + 1}`, "aspect-square")}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-text-secondary">
              Nenhuma foto além dos destaques.
            </p>
          )}
        </section>

        <section className="mt-12">
          <h2 className="font-serif text-3xl font-normal">Fotos guardadas</h2>
          <p className="mt-1 text-sm text-text-secondary">
            Não aparecem no site. Toque em uma para colocar neste capítulo.
          </p>
          {stored.length > 0 && (
            <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {stored.map((src, index) => (
                <li key={src}>
                  {tile(src, `Guardada, foto ${index + 1}`, "aspect-square")}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {(dirty || message) && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-bg-elevated px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-3xl">
            <p role="status" className="text-center text-sm">
              {message}
            </p>
            {dirty && (
              <div className="mt-2 grid grid-cols-[auto_1fr] gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => edit(saved.album)}
                  className={GHOST_BUTTON}
                >
                  Descartar
                </button>
                <button
                  type="button"
                  disabled={saving || !storageReady}
                  onClick={() => void handleSave()}
                  className={SOLID_BUTTON}
                >
                  {saving ? "Publicando…" : "Salvar e publicar"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {selected && (
        <PhotoMenu
          key={selected}
          src={selected}
          album={album}
          chapter={chapter}
          canDelete={isUploadedPhoto(selected)}
          isPublished={Object.values(saved.album).flat().includes(selected)}
          onEdit={(next) => {
            edit(next);
            setSelected(null);
          }}
          onDelete={() => handleDelete(selected)}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
