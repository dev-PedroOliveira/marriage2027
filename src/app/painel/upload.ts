import { MAX_SIDE } from "@/lib/album";

const QUALITY = 0.85;

export class UnreadablePhotoError extends Error {}

/** Reduz e reexporta pelo canvas: aplica a orientação e descarta o EXIF (localização). */
async function toJpeg(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new UnreadablePhotoError();
    }
    const scale = Math.min(
      1,
      MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new UnreadablePhotoError();
    // PNG e WebP transparentes ficariam com fundo preto
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", QUALITY),
    );
    if (!blob) throw new UnreadablePhotoError();
    return { blob, width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function uploadPhoto(file: File): Promise<string> {
  const { blob, width, height } = await toJpeg(file);
  const response = await fetch(`/api/painel/foto?w=${width}&h=${height}`, {
    method: "POST",
    headers: { "Content-Type": "image/jpeg" },
    body: blob,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? "Falha no envio.");
  }
  return (await response.json()).src;
}
