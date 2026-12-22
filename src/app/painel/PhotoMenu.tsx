"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { STORY_CHAPTERS, type StoryChapter } from "@/data/couple";
import { mediaFromSrc, type Album } from "@/lib/album";
import {
  addPhotos,
  movePhoto,
  removePhoto,
  swapInto,
} from "@/lib/album-edit";

interface PhotoMenuProps {
  src: string;
  album: Album;
  chapter: StoryChapter;
  /** Só fotos enviadas podem ser apagadas. */
  canDelete: boolean;
  /** Está no álbum salvo: apagar quebraria o site. */
  isPublished: boolean;
  onEdit: (album: Album) => void;
  /** Devolve a mensagem de erro, ou null se apagou. */
  onDelete: () => Promise<string | null>;
  onClose: () => void;
}

const SLOT_ACTIONS = [
  "Usar como grande",
  "Usar como pequena 1",
  "Usar como pequena 2",
];
const ITEM =
  "flex min-h-11 w-full cursor-pointer items-center rounded-md px-3 py-2 text-left hover:bg-surface disabled:cursor-default disabled:opacity-60";

export function PhotoMenu({
  src,
  album,
  chapter,
  canDelete,
  isPublished,
  onEdit,
  onDelete,
  onClose,
}: PhotoMenuProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<"menu" | "chapters" | "delete">("menu");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const photos = album[chapter.id];
  const position = photos.indexOf(src);
  const media = mediaFromSrc(src, chapter.title);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = "";
    };
  }, []);

  const item = (label: string, onClick: () => void, disabled = false) => (
    <li key={label}>
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={ITEM}
      >
        {label}
      </button>
    </li>
  );

  const confirmDelete = async () => {
    setDeleting(true);
    const problem = await onDelete();
    // Se apagou, este menu já foi fechado
    if (problem) {
      setError(problem);
      setDeleting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Opções da foto"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-bg-elevated text-text-primary backdrop:bg-[#0e1826]/60 sm:my-auto sm:rounded-2xl"
    >
      <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="relative h-40">
          <Image
            src={src}
            alt={media?.alt ?? ""}
            fill
            sizes="24rem"
            className="object-contain"
          />
        </div>

        <ul className="mt-3">
          {view === "menu" && position >= 0 && (
            <>
              {SLOT_ACTIONS.map(
                (label, slot) =>
                  slot !== position &&
                  slot < photos.length &&
                  item(label, () =>
                    onEdit(swapInto(album, chapter.id, src, slot)),
                  ),
              )}
              {position > 0 &&
                item("Mover para antes", () =>
                  onEdit(movePhoto(album, chapter.id, src, -1)),
                )}
              {position < photos.length - 1 &&
                item("Mover para depois", () =>
                  onEdit(movePhoto(album, chapter.id, src, 1)),
                )}
              {item("Mudar de capítulo", () => setView("chapters"))}
              {item("Tirar do capítulo", () =>
                onEdit(removePhoto(album, src)),
              )}
            </>
          )}

          {view === "menu" && position < 0 && (
            <>
              {item("Colocar neste capítulo", () =>
                onEdit(addPhotos(album, chapter.id, [src])),
              )}
              {canDelete &&
                item("Apagar para sempre", () => setView("delete"), isPublished)}
              {canDelete && isPublished && (
                <li className="px-3 text-sm text-text-secondary">
                  Para apagar, primeiro publique o site sem esta foto.
                </li>
              )}
            </>
          )}

          {view === "chapters" &&
            STORY_CHAPTERS.filter(({ id }) => id !== chapter.id).map(
              ({ id, title }) =>
                item(title, () => onEdit(addPhotos(album, id, [src]))),
            )}

          {view === "delete" && (
            <>
              <li className="px-3 py-2">
                Apagar esta foto para sempre? Não dá para desfazer.
              </li>
              {item(
                deleting ? "Apagando…" : "Sim, apagar para sempre",
                () => void confirmDelete(),
                deleting,
              )}
            </>
          )}

          <li className="mt-2 border-t border-border pt-2">
            <button
              type="button"
              onClick={view === "menu" ? onClose : () => setView("menu")}
              className={`${ITEM} text-accent-strong`}
            >
              {view === "menu" ? "Fechar" : "Voltar"}
            </button>
          </li>
        </ul>
        <p role="alert" className="px-3 text-sm text-accent-strong">
          {error}
        </p>
      </div>
    </dialog>
  );
}
