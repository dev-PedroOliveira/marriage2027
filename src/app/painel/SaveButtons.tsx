import { PRIMARY, SECONDARY } from "./ui";

export interface SaveButtonsProps {
  dirty: boolean;
  saving: boolean;
  storageReady: boolean;
  onDiscard: () => void;
  onSave: () => void;
}

export function SaveButtons({
  dirty,
  saving,
  storageReady,
  onDiscard,
  onSave,
}: SaveButtonsProps) {
  return (
    <>
      <button
        type="button"
        disabled={!dirty || saving}
        onClick={onDiscard}
        className={SECONDARY}
      >
        Descartar
      </button>
      <button
        type="button"
        disabled={!dirty || saving || !storageReady}
        onClick={onSave}
        className={PRIMARY}
      >
        {saving ? "Publicando…" : "Salvar e publicar"}
      </button>
    </>
  );
}
