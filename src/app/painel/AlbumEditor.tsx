"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { STORY_CHAPTERS } from "@/data/couple";
import {
  HIDDEN_KEY,
  isUploadedPhoto,
  MAX_PHOTOS,
  mediaFromSrc,
  ORIGINAL_PHOTOS,
  publishedPhotos,
  type Album,
  type AlbumSnapshot,
} from "@/lib/album";
import {
  addPhotos,
  hidePhotos,
  removePhotos,
  restoreHidden,
  storedPhotos,
} from "@/lib/album-edit";
import { apagarFoto, salvarAlbum } from "./actions";
import {
  BottomStack,
  MobileSaveBar,
  NoticeBar,
  SelectionBar,
} from "./BottomStack";
import { ChapterNav } from "./ChapterNav";
import { ChapterPicker, DeleteConfirm } from "./dialogs";
import { Highlights, SLOTS } from "./Highlights";
import { PhotoGrid } from "./PhotoGrid";
import { ChapterPhotoMenu, StoredPhotoMenu } from "./PhotoMenu";
import { SaveButtons } from "./SaveButtons";
import { TopBar } from "./TopBar";
import { PANEL, photoCount, SECONDARY } from "./ui";
import { UnreadablePhotoError, uploadPhoto } from "./upload";
import {
  UploadStatus,
  type FailedUpload,
  type UploadProgress,
} from "./UploadStatus";

const PARALLEL_UPLOADS = 3;
const NOTICE_MS = 6000;

interface Notice {
  text: string;
  /** Erros ficam na tela até serem fechados. */
  isError?: boolean;
  /** "Desfazer" só vale enquanto o álbum ainda for `after`. */
  undo?: { before: Album; after: Album };
}

type OpenDialog =
  | { type: "photo"; src: string }
  | { type: "move"; srcs: string[] }
  | { type: "delete"; srcs: string[] };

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
  const [view, setView] = useState(STORY_CHAPTERS[0].id);
  const [selection, setSelection] = useState<string[] | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [failed, setFailed] = useState<FailedUpload[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  // undefined: tela das guardadas
  const chapter = STORY_CHAPTERS.find(({ id }) => id === view);
  const stored = storedPhotos([...ORIGINAL_PHOTOS, ...uploaded], album);
  const hiddenCount = album[HIDDEN_KEY].length;
  const onSite = new Set(publishedPhotos(saved.album));
  const dirty = JSON.stringify(album) !== JSON.stringify(saved.album);
  const uploading = progress !== null;
  const visibleNotice =
    notice?.undo && notice.undo.after !== album ? null : notice;

  const isBlocked = (src: string) => isUploadedPhoto(src) && onSite.has(src);
  const altOf = (src: string) =>
    mediaFromSrc(src, chapter?.title ?? "guardada")?.alt ?? "foto";

  useEffect(() => {
    if (!dirty && !uploading) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, uploading]);

  useEffect(() => {
    if (!notice || notice.isError) return;
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  /** Toda edição passa por aqui. Com `text`, mostra o aviso com "Desfazer". */
  const edit = (next: Album, text?: string) => {
    setAlbum(next);
    setSelection(null);
    setDialog(null);
    setNotice(text ? { text, undo: { before: album, after: next } } : null);
  };

  const changeView = (next: string) => {
    setView(next);
    setSelection(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const remove = (srcs: string[]) =>
    edit(
      removePhotos(album, srcs),
      srcs.length === 1
        ? "Foto tirada do capítulo."
        : `${srcs.length} fotos tiradas do capítulo.`,
    );

  const place = (srcs: string[], chapterId: string) => {
    const title = STORY_CHAPTERS.find(({ id }) => id === chapterId)?.title;
    edit(
      addPhotos(album, chapterId, srcs),
      `${photoCount(srcs.length)} em “${title}”.`,
    );
  };

  /** Originais só ficam ocultas e dá para desfazer; enviadas exigem confirmação. */
  const requestDelete = (srcs: string[]) => {
    if (!srcs.some(isUploadedPhoto)) {
      edit(
        hidePhotos(album, srcs),
        srcs.length === 1 ? "Foto apagada." : `${srcs.length} fotos apagadas.`,
      );
    } else if (srcs.some((src) => isUploadedPhoto(src) && !isBlocked(src))) {
      setDialog({ type: "delete", srcs });
    } else {
      // Nenhuma enviada pode sair ainda: não há o que confirmar, só avisar
      void confirmDelete(srcs);
    }
  };

  const confirmDelete = async (srcs: string[]) => {
    const deleted: string[] = [];
    const kept: string[] = [];
    for (const src of srcs.filter(isUploadedPhoto)) {
      const ok =
        !isBlocked(src) &&
        (await apagarFoto(src).then(
          (result) => result.ok,
          () => false,
        ));
      (ok ? deleted : kept).push(src);
    }
    setUploaded((current) => current.filter((src) => !deleted.includes(src)));
    // Um envio pode ter terminado enquanto as fotos eram apagadas
    setAlbum((current) => hidePhotos(current, srcs));
    setDialog(null);
    setSelection(kept.length > 0 && selection ? kept : null);
    const done = srcs.length - kept.length;
    setNotice(
      kept.length > 0
        ? {
            isError: true,
            text: `${photoCount(kept.length)} não ${kept.length === 1 ? "pôde ser apagada" : "puderam ser apagadas"}. Confira a internet e se as mudanças já foram publicadas.`,
          }
        : { text: done === 1 ? "Foto apagada." : `${done} fotos apagadas.` },
    );
  };

  const handleSave = async () => {
    const total = publishedPhotos(album).length;
    if (total > MAX_PHOTOS) {
      setNotice({
        isError: true,
        text: `O site aceita até ${MAX_PHOTOS} fotos. Agora são ${total}.`,
      });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const result = await salvarAlbum(album, saved.version);
      if (result.ok) setSaved({ version: result.version, album });
      setNotice(
        result.ok
          ? { text: "Publicado." }
          : { text: result.error, isError: true },
      );
    } catch {
      setNotice({
        isError: true,
        text: "Não foi possível salvar. Confira a internet ou entre no painel em outra aba e tente de novo.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (files: File[], target: string) => {
    if (files.length === 0 || uploading) return;
    const sent: (string | null)[] = files.map(() => null);
    const failures: FailedUpload[] = [];
    let next = 0;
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
            target,
            canRetry: !unreadable,
            reason: unreadable
              ? "Não consegui abrir esta foto. Tente em JPG."
              : "Falha no envio.",
          });
        }
        setProgress(
          (current) => current && { ...current, done: current.done + 1 },
        );
      }
    };
    await Promise.all(Array.from({ length: PARALLEL_UPLOADS }, worker));

    // Na ordem em que foram escolhidas, não na ordem em que terminaram
    const srcs = sent.filter((src) => src !== null);
    setUploaded((current) => [...current, ...srcs]);
    if (srcs.length > 0) setAlbum((current) => addPhotos(current, target, srcs));
    setFailed(failures);
    setProgress(null);
  };

  const save = {
    dirty,
    saving,
    storageReady,
    onDiscard: () => edit(saved.album, "Mudanças descartadas."),
    onSave: () => void handleSave(),
  };

  const gridProps = {
    selection,
    onStartSelection: () => setSelection([]),
    onToggle: (src: string) =>
      setSelection(
        (current) =>
          current &&
          (current.includes(src)
            ? current.filter((photo) => photo !== src)
            : [...current, src]),
      ),
    onOpen: (src: string) => setDialog({ type: "photo", src }),
  };

  return (
    <>
      <TopBar {...save} uploading={uploading} />
      <div className="lg:flex">
        <ChapterNav
          album={album}
          storedCount={stored.length}
          view={view}
          onChange={changeView}
        />

        <main className="min-w-0 flex-1 space-y-4 px-4 pt-4 pb-48 lg:px-6 lg:pt-6">
          {!storageReady && (
            <p className={`${PANEL} text-sm`}>
              O armazenamento de fotos ainda não foi configurado na Vercel. Dá
              para ver o álbum, mas não para enviar nem publicar.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">
                {chapter?.title ?? "Guardadas"}
              </h2>
              <p className="mt-0.5 text-sm text-neutral-600">
                {photoCount(chapter ? album[chapter.id].length : stored.length)}
                {!chapter && ". Estas fotos não aparecem no site."}
              </p>
            </div>
            {chapter && (
              <button
                type="button"
                disabled={uploading || !storageReady}
                onClick={() => fileInput.current?.click()}
                className={SECONDARY}
              >
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                Adicionar fotos
              </button>
            )}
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
                if (chapter) void handleUpload(files, chapter.id);
              }}
            />
          </div>

          <UploadStatus
            progress={progress}
            failed={failed}
            onRetry={(retry) =>
              void handleUpload(
                retry.map(({ file }) => file),
                retry[0].target,
              )
            }
            onDismiss={() => setFailed([])}
          />

          {chapter ? (
            <>
              <Highlights
                chapter={chapter}
                photos={album[chapter.id]}
                onOpen={gridProps.onOpen}
                onRemove={(src) => remove([src])}
              />
              <PhotoGrid
                {...gridProps}
                title="Álbum"
                photos={album[chapter.id].slice(SLOTS.length)}
                firstNumber={SLOTS.length + 1}
                label="Foto"
                altContext={chapter.title}
                emptyText="Nenhuma foto além dos destaques."
                onRemove={(src) => remove([src])}
              />
            </>
          ) : (
            <>
              <PhotoGrid
                {...gridProps}
                title="Fotos fora do site"
                photos={stored}
                firstNumber={1}
                label="Guardada"
                altContext="guardada"
                emptyText="Nenhuma foto guardada."
              />
              {hiddenCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    edit(
                      restoreHidden(album),
                      `${photoCount(hiddenCount)} de volta às guardadas.`,
                    )
                  }
                  className="min-h-11 cursor-pointer text-left text-sm text-blue-700 underline underline-offset-4"
                >
                  Restaurar fotos apagadas que vieram com o site ({hiddenCount})
                </button>
              )}
            </>
          )}
        </main>
      </div>

      <BottomStack>
        {visibleNotice && (
          <NoticeBar
            text={visibleNotice.text}
            isError={visibleNotice.isError ?? false}
            onUndo={
              visibleNotice.undo &&
              (() => {
                setAlbum(visibleNotice.undo!.before);
                setNotice(null);
              })
            }
            onClose={() => setNotice(null)}
          />
        )}
        {selection ? (
          <SelectionBar
            count={selection.length}
            isStored={!chapter}
            onMove={() => setDialog({ type: "move", srcs: selection })}
            onRemove={() => remove(selection)}
            onDelete={() => requestDelete(selection)}
            onCancel={() => setSelection(null)}
          />
        ) : (
          dirty && (
            <MobileSaveBar>
              <SaveButtons {...save} />
            </MobileSaveBar>
          )
        )}
      </BottomStack>

      {dialog?.type === "photo" &&
        (chapter ? (
          <ChapterPhotoMenu
            src={dialog.src}
            alt={altOf(dialog.src)}
            album={album}
            chapterId={chapter.id}
            onEdit={(next) => edit(next)}
            onChangeChapter={() =>
              setDialog({ type: "move", srcs: [dialog.src] })
            }
            onRemove={() => remove([dialog.src])}
            onClose={() => setDialog(null)}
          />
        ) : (
          <StoredPhotoMenu
            src={dialog.src}
            alt={altOf(dialog.src)}
            isPublished={isBlocked(dialog.src)}
            onPlace={() => setDialog({ type: "move", srcs: [dialog.src] })}
            onDelete={() => requestDelete([dialog.src])}
            onClose={() => setDialog(null)}
          />
        ))}
      {dialog?.type === "move" && (
        <ChapterPicker
          count={dialog.srcs.length}
          currentId={chapter?.id ?? null}
          onPick={(chapterId) => place(dialog.srcs, chapterId)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "delete" && (
        <DeleteConfirm
          forever={
            dialog.srcs.filter((src) => isUploadedPhoto(src) && !isBlocked(src))
              .length
          }
          hidden={dialog.srcs.filter((src) => !isUploadedPhoto(src)).length}
          blocked={dialog.srcs.filter(isBlocked).length}
          onConfirm={() => confirmDelete(dialog.srcs)}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
