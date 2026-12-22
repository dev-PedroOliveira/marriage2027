import { PANEL, SECONDARY } from "./ui";

export interface UploadProgress {
  done: number;
  total: number;
}

/** Capítulo escolhido no envio ou, na capa, a posição da flor. */
export type UploadTarget = string | number;

export interface FailedUpload {
  file: File;
  target: UploadTarget;
  reason: string;
  canRetry: boolean;
}

interface UploadStatusProps {
  progress: UploadProgress | null;
  failed: FailedUpload[];
  onRetry: (failed: FailedUpload[]) => void;
  onDismiss: () => void;
}

export function UploadStatus({
  progress,
  failed,
  onRetry,
  onDismiss,
}: UploadStatusProps) {
  const retryable = failed.filter(({ canRetry }) => canRetry);
  return (
    <>
      <div role="status">
        {progress && (
          <div className={PANEL}>
            <p className="text-sm font-medium">
              Enviando {Math.min(progress.done + 1, progress.total)} de{" "}
              {progress.total}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-200">
              <div
                className="h-full bg-blue-600 transition-[width]"
                style={{ width: `${(100 * progress.done) / progress.total}%` }}
              />
            </div>
          </div>
        )}
      </div>
      {failed.length > 0 && (
        <div role="alert" className={`${PANEL} text-sm`}>
          <p className="font-semibold">Algumas fotos não foram enviadas</p>
          <ul className="mt-2 space-y-1">
            {failed.map(({ file, reason }, index) => (
              <li key={index} className="break-words">
                <strong className="font-medium">{file.name}</strong>: {reason}
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            {retryable.length > 0 && (
              <button
                type="button"
                onClick={() => onRetry(retryable)}
                className={SECONDARY}
              >
                Tentar de novo
              </button>
            )}
            <button type="button" onClick={onDismiss} className={SECONDARY}>
              Dispensar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
