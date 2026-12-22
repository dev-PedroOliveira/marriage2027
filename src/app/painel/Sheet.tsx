"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

interface SheetProps {
  title: string;
  onClose: () => void;
  /** Mais larga no computador, para grades de fotos. */
  wide?: boolean;
  children: ReactNode;
}

/** <dialog> nativo: prende o foco, fecha com Esc e devolve o foco a quem o abriu. */
export function Sheet({ title, onClose, wide, children }: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);

  // Layout effect: fecha antes de sair da página, senão o foco não é devolvido
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // Um arraste que começa dentro e termina fora não pode fechar
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressedOutside.current) {
          onClose();
        }
      }}
      className={`mx-auto mt-auto mb-0 max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white text-neutral-900 backdrop:bg-black/50 sm:my-auto sm:rounded-2xl ${wide ? "max-w-2xl" : "max-w-md"}`}
    >
      <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </dialog>
  );
}
