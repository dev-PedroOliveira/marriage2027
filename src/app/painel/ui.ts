const BUTTON =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors disabled:cursor-default disabled:opacity-50";

export const PRIMARY = `${BUTTON} bg-blue-600 text-white enabled:hover:bg-blue-700`;
export const SECONDARY = `${BUTTON} border border-neutral-300 bg-white enabled:hover:bg-neutral-100`;
export const DANGER = `${BUTTON} bg-red-600 text-white enabled:hover:bg-red-700`;
export const PLAIN = `${BUTTON} enabled:hover:bg-neutral-100`;
export const PANEL = "rounded-xl border border-neutral-200 bg-white p-4";

/** Este `accept` faz o iPhone converter HEIC em JPEG. */
export const PHOTO_TYPES = "image/jpeg,image/png,image/webp";

export const photoCount = (count: number) =>
  count === 1 ? "1 foto" : `${count} fotos`;
