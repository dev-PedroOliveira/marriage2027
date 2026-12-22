import type { ReactNode } from "react";
import { FolderInput, ImageMinus, Trash2, X } from "lucide-react";
import { DANGER, PLAIN, SECONDARY } from "./ui";

/** Tudo que flutua no pé da tela: avisos, seleção e, no celular, salvar. */
export function BottomStack({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 lg:pb-4 lg:pl-70 *:pointer-events-auto">
      {children}
    </div>
  );
}

interface NoticeBarProps {
  text: string;
  isError: boolean;
  onUndo?: () => void;
  onClose: () => void;
}

export function NoticeBar({ text, isError, onUndo, onClose }: NoticeBarProps) {
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`mx-3 mb-3 flex max-w-lg items-center gap-1 rounded-lg py-1 pr-1 pl-4 text-sm text-white shadow-lg sm:mx-auto ${isError ? "bg-red-700" : "bg-neutral-900"}`}
    >
      <p className="mr-auto py-2">{text}</p>
      {onUndo && (
        <button
          type="button"
          onClick={onUndo}
          className="min-h-11 cursor-pointer rounded-lg px-3 font-semibold text-blue-300 hover:bg-white/10 focus-visible:outline-white"
        >
          Desfazer
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label="Fechar aviso"
        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10 focus-visible:outline-white"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

const BAR =
  "border-t border-neutral-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]";

interface SelectionBarProps {
  count: number;
  /** Nas guardadas, as ações são colocar e apagar. */
  isStored: boolean;
  onMove: () => void;
  onRemove: () => void;
  onDelete: () => void;
  onCancel: () => void;
}

export function SelectionBar({
  count,
  isStored,
  onMove,
  onRemove,
  onDelete,
  onCancel,
}: SelectionBarProps) {
  return (
    <div
      role="group"
      aria-label="Fotos selecionadas"
      className={`${BAR} lg:mx-auto lg:flex lg:max-w-2xl lg:items-center lg:gap-4 lg:rounded-xl lg:border lg:shadow-lg`}
    >
      <div className="flex items-center justify-between lg:mr-auto lg:gap-2">
        <p role="status" className="text-sm font-medium">
          {count === 1 ? "1 selecionada" : `${count} selecionadas`}
        </p>
        <button type="button" onClick={onCancel} className={PLAIN}>
          Cancelar
        </button>
      </div>
      <div className="mt-1 grid grid-cols-2 gap-2 lg:mt-0">
        <button
          type="button"
          disabled={count === 0}
          onClick={onMove}
          className={`${SECONDARY} px-2 whitespace-nowrap lg:px-4`}
        >
          <FolderInput className="h-4 w-4" aria-hidden="true" />
          {isStored ? "Colocar em…" : "Mudar de capítulo"}
        </button>
        {isStored ? (
          <button
            type="button"
            disabled={count === 0}
            onClick={onDelete}
            className={DANGER}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Apagar
          </button>
        ) : (
          <button
            type="button"
            disabled={count === 0}
            onClick={onRemove}
            className={SECONDARY}
          >
            <ImageMinus className="h-4 w-4" aria-hidden="true" />
            Tirar
          </button>
        )}
      </div>
    </div>
  );
}

export function MobileSaveBar({ children }: { children: ReactNode }) {
  return (
    <div className={`${BAR} grid grid-cols-[auto_1fr] gap-3 lg:hidden`}>
      {children}
    </div>
  );
}
