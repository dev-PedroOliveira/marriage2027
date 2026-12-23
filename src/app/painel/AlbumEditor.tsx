"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import type { FotoDaFlor } from "@/components/capa/fotos";
import { STORY_CHAPTERS } from "@/data/couple";
import {
  HIDDEN_KEY,
  isUploadedPhoto,
  MAX_PHOTOS,
  mediaFromSrc,
  ORIGINAL_PHOTOS,
  publishedPhotos,
} from "@/lib/album";
import {
  addPhotos,
  hidePhotos,
  removePhotos,
  restoreHidden,
  storedPhotos,
} from "@/lib/album-edit";
import {
  buildCover,
  coverPhotos,
  initialFocus,
  setFlower,
  toSaved,
  type SiteContent,
  type SiteSnapshot,
} from "@/lib/cover";
import { apagarFoto, salvarAlbum } from "./actions";
import {
  BottomStack,
  MobileSaveBar,
  NoticeBar,
  SelectionBar,
} from "./BottomStack";
import { ChapterNav, COVER_VIEW, PLANS_VIEW } from "./ChapterNav";
import { CoverGrid, flowerName } from "./CoverGrid";
import { CoverPicker } from "./CoverPicker";
import { ChapterPicker, DeleteConfirm } from "./dialogs";
import { FrameDialog } from "./FrameDialog";
import { Highlights, SLOTS } from "./Highlights";
import { PhotoGrid } from "./PhotoGrid";
import { ChapterPhotoMenu, FlowerMenu, StoredPhotoMenu } from "./PhotoMenu";
import { PlansEditor } from "./PlansEditor";
import { SaveButtons } from "./SaveButtons";
import { TopBar } from "./TopBar";
import { PANEL, PHOTO_TYPES, photoCount, SECONDARY } from "./ui";
import { UnreadablePhotoError, uploadPhoto } from "./upload";
import {
  UploadStatus,
  type FailedUpload,
  type UploadProgress,
  type UploadTarget,
} from "./UploadStatus";

const PARALLEL_UPLOADS = 3;
const NOTICE_MS = 6000;

interface Notice {
  text: string;
  /** Erros ficam na tela até serem fechados. */
  isError?: boolean;
  /** "Desfazer" só vale enquanto o conteúdo ainda for `after`. */
  undo?: { before: SiteContent; after: SiteContent };
}

type OpenDialog =
  | { type: "photo"; src: string }
  | { type: "move"; srcs: string[] }
  | { type: "delete"; srcs: string[] }
  | { type: "flower"; slot: number }
  | { type: "pick"; slot: number }
  | { type: "frame"; slot: number; photo: FotoDaFlor };

interface AlbumEditorProps {
  snapshot: SiteSnapshot;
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
  const [draft, setDraft] = useState<SiteContent>({
    album: snapshot.album,
    cover: snapshot.cover,
    plans: snapshot.plans,
  });
  const { album, cover, plans } = draft;
  const [uploaded, setUploaded] = useState(initialUploaded);
  const [view, setView] = useState(COVER_VIEW);
  const [selection, setSelection] = useState<string[] | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [failed, setFailed] = useState<FailedUpload[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  // undefined: capa, planos ou guardadas
  const chapter = STORY_CHAPTERS.find(({ id }) => id === view);
  const isCover = view === COVER_VIEW;
  const isPlans = view === PLANS_VIEW;
  const flowers = buildCover(cover);
  const onCover = coverPhotos(cover);
  const stored = storedPhotos([...ORIGINAL_PHOTOS, ...uploaded], album);
  const hiddenCount = album[HIDDEN_KEY].length;
  const onSite = new Set(publishedPhotos(saved.album));
  const dirty =
    JSON.stringify(toSaved(draft)) !== JSON.stringify(toSaved(saved));
  const uploading = progress !== null;
  const visibleNotice =
    notice?.undo && notice.undo.after !== draft ? null : notice;

  /** Por que a foto ainda não pode ser apagada; null se pode. */
  const blockedReason = (src: string): string | null => {
    if (onCover.includes(src)) {
      return "Esta foto está na capa. Tire-a de lá antes de apagar.";
    }
    if (coverPhotos(saved.cover).includes(src)) {
      return "Esta foto ainda está na capa publicada. Publique as mudanças antes de apagar.";
    }
    // Apagar uma enviada quebraria a página; as originais só ficam ocultas
    return isUploadedPhoto(src) && onSite.has(src)
      ? "Esta foto ainda está no site publicado. Publique as mudanças antes de apagar."
      : null;
  };
  const isBlocked = (src: string) => blockedReason(src) !== null;
  const isOnCover = (src: string) =>
    onCover.includes(src) || coverPhotos(saved.cover).includes(src);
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
  const edit = (change: Partial<SiteContent>, text?: string) => {
    const next = { ...draft, ...change };
    setDraft(next);
    setSelection(null);
    setDialog(null);
    setNotice(text ? { text, undo: { before: draft, after: next } } : null);
  };

  const changeView = (next: string) => {
    setView(next);
    setSelection(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const remove = (srcs: string[]) =>
    edit(
      { album: removePhotos(album, srcs) },
      srcs.length === 1
        ? "Foto tirada do capítulo."
        : `${srcs.length} fotos tiradas do capítulo.`,
    );

  const place = (srcs: string[], chapterId: string) => {
    const title = STORY_CHAPTERS.find(({ id }) => id === chapterId)?.title;
    edit(
      { album: addPhotos(album, chapterId, srcs) },
      `${photoCount(srcs.length)} em “${title}”.`,
    );
  };

  /** Originais só ficam ocultas e dá para desfazer; enviadas exigem confirmação. */
  const requestDelete = (srcs: string[]) => {
    if (!srcs.some((src) => isUploadedPhoto(src) || isBlocked(src))) {
      edit(
        { album: hidePhotos(album, srcs) },
        srcs.length === 1 ? "Foto apagada." : `${srcs.length} fotos apagadas.`,
      );
    } else if (srcs.some((src) => isUploadedPhoto(src) && !isBlocked(src))) {
      setDialog({ type: "delete", srcs });
    } else {
      // Nada some para sempre: não há o que confirmar, só avisar o que ficou
      void confirmDelete(srcs);
    }
  };

  const confirmDelete = async (srcs: string[]) => {
    const deleted: string[] = [];
    const kept: string[] = [];
    const hidden: string[] = [];
    for (const src of srcs) {
      if (isBlocked(src)) {
        kept.push(src);
      } else if (!isUploadedPhoto(src)) {
        hidden.push(src);
      } else {
        const ok = await apagarFoto(src).then(
          (result) => result.ok,
          () => false,
        );
        (ok ? deleted : kept).push(src);
      }
    }
    setUploaded((current) => current.filter((src) => !deleted.includes(src)));
    // Um envio pode ter terminado enquanto as fotos eram apagadas
    setDraft((current) => ({
      ...current,
      album: hidePhotos(current.album, hidden),
    }));
    setDialog(null);
    setSelection(kept.length > 0 && selection ? kept : null);
    const done = srcs.length - kept.length;
    setNotice(
      kept.length > 0
        ? {
            isError: true,
            text: `${photoCount(kept.length)} não ${kept.length === 1 ? "pôde ser apagada" : "puderam ser apagadas"}. ${
              kept.every(isOnCover)
                ? "Tire da capa e publique as mudanças antes de apagar."
                : "Confira a internet e se as mudanças já foram publicadas."
            }`,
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
    const content: SiteContent = {
      ...draft,
      plans: plans.map(({ id, title }) => ({ id, title: title.trim() })),
    };
    if (content.plans.some(({ title }) => title === "")) {
      setNotice({
        isError: true,
        text: "Há um plano sem texto. Escreva ou remova antes de publicar.",
      });
      return;
    }
    setDraft(content);
    setSaving(true);
    setNotice(null);
    try {
      const result = await salvarAlbum(toSaved(content), saved.version);
      if (result.ok) setSaved({ version: result.version, ...content });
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

  /** Abre o enquadramento da foto; a flor só muda em "Usar". */
  const frame = (slot: number, src: string) => {
    const media = mediaFromSrc(src, "Capa");
    if (!media) return;
    const photo = { ...media, foco: initialFocus(media) };
    setDialog({ type: "frame", slot, photo });
  };

  /** A foto enviada já entra na flor; o enquadramento abre se nada estiver aberto. */
  const placeUploaded = (slot: number, src: string) => {
    const media = mediaFromSrc(src, "Capa");
    if (!media) return;
    const photo = { ...media, foco: initialFocus(media) };
    setDraft((current) => ({
      ...current,
      cover: setFlower(current.cover, slot, { src, foco: photo.foco }),
    }));
    setDialog((current) => current ?? { type: "frame", slot, photo });
  };

  const handleUpload = async (files: File[], target: UploadTarget) => {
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
    if (srcs.length > 0) {
      if (typeof target === "number") {
        placeUploaded(target, srcs[0]);
      } else {
        setDraft((current) => ({
          ...current,
          album: addPhotos(current.album, target, srcs),
        }));
      }
    }
    setFailed(failures);
    setProgress(null);
  };

  const save = {
    dirty,
    saving,
    storageReady,
    onDiscard: () =>
      edit(
        { album: saved.album, cover: saved.cover, plans: saved.plans },
        "Mudanças descartadas.",
      ),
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
          cover={cover}
          coverPhoto={flowers[0]}
          album={album}
          planCount={plans.length}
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
                {chapter?.title ??
                  (isCover ? "Capa" : isPlans ? "Planos" : "Guardadas")}
              </h2>
              <p className="mt-0.5 text-sm text-neutral-600">
                {isCover
                  ? "As oito fotos que se abrem nas flores."
                  : isPlans
                    ? "A lista “Nossos planos”, igual para todo mundo."
                    : chapter
                      ? photoCount(album[chapter.id].length)
                      : `${photoCount(stored.length)}. Estas fotos não aparecem nos capítulos.`}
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
            <input
              ref={fileInput}
              type="file"
              accept={PHOTO_TYPES}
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

          {isCover ? (
            <CoverGrid
              cover={cover}
              photos={flowers}
              onOpen={(slot) => setDialog({ type: "flower", slot })}
            />
          ) : isPlans ? (
            <PlansEditor
              plans={plans}
              onEdit={(next, text) => edit({ plans: next }, text)}
            />
          ) : chapter ? (
            <>
              <Highlights
                chapter={chapter}
                photos={album[chapter.id]}
                onOpen={gridProps.onOpen}
                onRemove={(src) => remove([src])}
              />
              <PhotoGrid
                {...gridProps}
                title="Outras fotos"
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
                title="Fotos fora dos capítulos"
                photos={stored}
                firstNumber={1}
                label="Guardada"
                altContext="guardada"
                markOf={(src) => (onCover.includes(src) ? "Na capa" : undefined)}
                emptyText="Nenhuma foto guardada."
              />
              {hiddenCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    edit(
                      { album: restoreHidden(album) },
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
                setDraft(visibleNotice.undo!.before);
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
            onEdit={(next) => edit({ album: next })}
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
            blockedReason={blockedReason(dialog.src)}
            onPlace={() => setDialog({ type: "move", srcs: [dialog.src] })}
            onDelete={() => requestDelete([dialog.src])}
            onClose={() => setDialog(null)}
          />
        ))}
      {dialog?.type === "flower" && (
        <FlowerMenu
          title={flowerName(dialog.slot)}
          src={flowers[dialog.slot].src}
          alt={flowers[dialog.slot].alt}
          cover={cover}
          slot={dialog.slot}
          onSwap={() => setDialog({ type: "pick", slot: dialog.slot })}
          // Enquadrar uma provisória a escolhe; as apagadas não podem voltar assim
          onFrame={
            album[HIDDEN_KEY].includes(flowers[dialog.slot].src)
              ? undefined
              : () =>
                  setDialog({
                    type: "frame",
                    slot: dialog.slot,
                    photo: flowers[dialog.slot],
                  })
          }
          onEdit={(next, text) => edit({ cover: next }, text)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "pick" && (
        <CoverPicker
          slot={dialog.slot}
          album={album}
          stored={stored}
          taken={onCover}
          canUpload={storageReady && !uploading}
          onPick={(src) => frame(dialog.slot, src)}
          onUpload={(file) => {
            setDialog(null);
            void handleUpload([file], dialog.slot);
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "frame" && (
        <FrameDialog
          slot={dialog.slot}
          photo={dialog.photo}
          onUse={(foco) =>
            edit(
              {
                cover: setFlower(cover, dialog.slot, {
                  src: dialog.photo.src,
                  foco,
                }),
              },
              `${flowerName(dialog.slot)} atualizada.`,
            )
          }
          onClose={() => setDialog(null)}
        />
      )}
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
          hidden={
            dialog.srcs.filter((src) => !isUploadedPhoto(src) && !isBlocked(src))
              .length
          }
          blocked={
            dialog.srcs.filter((src) => isBlocked(src) && !isOnCover(src)).length
          }
          onCover={dialog.srcs.filter(isOnCover).length}
          onConfirm={() => confirmDelete(dialog.srcs)}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
