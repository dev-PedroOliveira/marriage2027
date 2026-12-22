"use client";

import { useState } from "react";
import { STORY_CHAPTERS } from "@/data/couple";
import { Sheet } from "./Sheet";
import { DANGER, photoCount, PLAIN, SECONDARY } from "./ui";

interface ChapterPickerProps {
  count: number;
  /** Capítulo onde as fotos já estão, que não aparece na lista. */
  currentId: string | null;
  onPick: (chapterId: string) => void;
  onClose: () => void;
}

export function ChapterPicker({
  count,
  currentId,
  onPick,
  onClose,
}: ChapterPickerProps) {
  const title = `Colocar ${photoCount(count)} em…`;
  return (
    <Sheet title={title} onClose={onClose}>
      <h2 className="px-4 py-2 font-semibold">{title}</h2>
      <ul>
        {STORY_CHAPTERS.filter(({ id }) => id !== currentId).map((chapter) => (
          <li key={chapter.id}>
            <button
              type="button"
              onClick={() => onPick(chapter.id)}
              className={`${PLAIN} w-full justify-start text-left`}
            >
              {chapter.title}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onClose}
        className={`${SECONDARY} mt-3 w-full`}
      >
        Cancelar
      </button>
    </Sheet>
  );
}

interface DeleteConfirmProps {
  /** Enviadas: somem de vez. */
  forever: number;
  /** Originais: só ficam ocultas. */
  hidden: number;
  /** Enviadas que ainda estão no site publicado e não podem ser apagadas. */
  blocked: number;
  /** Fotos da capa, que também não podem ser apagadas. */
  onCover: number;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function DeleteConfirm({
  forever,
  hidden,
  blocked,
  onCover,
  onConfirm,
  onClose,
}: DeleteConfirmProps) {
  const [deleting, setDeleting] = useState(false);
  return (
    <Sheet title="Apagar fotos" onClose={deleting ? () => {} : onClose}>
      <h2 className="font-semibold">
        Apagar {photoCount(forever)} para sempre?
      </h2>
      <p className="mt-2 text-sm">Não dá para desfazer.</p>
      {hidden > 0 && (
        <p className="mt-2 text-sm">
          {photoCount(hidden)} que {hidden === 1 ? "veio" : "vieram"} com o site
          também {hidden === 1 ? "sai" : "saem"} do painel, mas dá para
          restaurar depois.
        </p>
      )}
      {blocked > 0 && (
        <p className="mt-2 text-sm">
          {photoCount(blocked)} {blocked === 1 ? "continua" : "continuam"} aqui,
          porque ainda {blocked === 1 ? "está" : "estão"} no site publicado.
          Publique as mudanças antes de apagar.
        </p>
      )}
      {onCover > 0 && (
        <p className="mt-2 text-sm">
          {photoCount(onCover)} {onCover === 1 ? "continua" : "continuam"} aqui,
          porque {onCover === 1 ? "está" : "estão"} na capa.
        </p>
      )}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={deleting}
          onClick={onClose}
          className={SECONDARY}
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={() => {
            setDeleting(true);
            void onConfirm();
          }}
          className={DANGER}
        >
          {deleting ? "Apagando…" : "Apagar"}
        </button>
      </div>
    </Sheet>
  );
}
