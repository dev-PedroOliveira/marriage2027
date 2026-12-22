import {
  STORED_PHOTOS,
  STORY_CHAPTERS,
  type StoryChapter,
  type StoryMedia,
} from "@/data/couple";

/**
 * id do capítulo -> endereços em ordem: 1º = grande, 2º e 3º = pequenas, resto = álbum.
 * A chave reservada `HIDDEN_KEY` guarda as fotos originais "apagadas" no painel.
 */
export type Album = Record<string, string[]>;

export interface AlbumSnapshot {
  version: string | null;
  album: Album;
}

export const HIDDEN_KEY = "ocultas";
/** Capítulos que já existiram: num álbum salvo antes, as fotos deles voltam para as guardadas. */
const RETIRED_CHAPTERS = ["o-nosso-lugar"];
export const MAX_PHOTOS = 300;
export const MAX_SIDE = 1600;

/** Nome dado a toda foto enviada; as medidas fazem parte dele. */
export const PHOTO_NAME =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}-([1-9]\d{0,3})x([1-9]\d{0,3})\.jpg$/;
const UPLOAD_BASE =
  /^(?:\/album-local\/|https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/fotos\/)([^/]+)$/i;

const ORIGINALS = new Map(
  [...STORY_CHAPTERS.flatMap((chapter) => chapter.images), ...STORED_PHOTOS].map(
    (image) => [image.src, image],
  ),
);

export const ORIGINAL_PHOTOS = [...ORIGINALS.keys()];

export function isOriginalPhoto(src: string): boolean {
  return ORIGINALS.has(src);
}

export function initialAlbum(): Album {
  const chapters = STORY_CHAPTERS.map((chapter) => [
    chapter.id,
    chapter.images.map((image) => image.src),
  ]);
  return { ...Object.fromEntries(chapters), [HIDDEN_KEY]: [] };
}

/** Fotos que aparecem no site: as dos capítulos, sem as ocultas. */
export function publishedPhotos(album: Album): string[] {
  return STORY_CHAPTERS.flatMap(({ id }) => album[id] ?? []);
}

function uploadedSize(src: string): [number, number] | null {
  const name = UPLOAD_BASE.exec(src)?.[1];
  const size = name && PHOTO_NAME.exec(name);
  if (!size) return null;
  const width = Number(size[1]);
  const height = Number(size[2]);
  return width <= MAX_SIDE && height <= MAX_SIDE ? [width, height] : null;
}

export function isUploadedPhoto(src: string): boolean {
  return uploadedSize(src) !== null;
}

export function mediaFromSrc(
  src: string,
  chapterTitle: string,
): StoryMedia | null {
  const original = ORIGINALS.get(src);
  if (original) return original;
  const size = uploadedSize(src);
  if (!size) return null;
  return {
    src,
    alt: `Foto de Luiza e Pedro — ${chapterTitle}`,
    width: size[0],
    height: size[1],
  };
}

export function buildChapters(album: Album): StoryChapter[] {
  return STORY_CHAPTERS.map((chapter) => ({
    ...chapter,
    images: (album[chapter.id] ?? []).flatMap(
      (src) => mediaFromSrc(src, chapter.title) ?? [],
    ),
  }));
}

/** Devolve o álbum limpo, ou null se qualquer coisa estiver fora do esperado. */
export function validateAlbum(value: unknown): Album | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const entries = new Map<string, unknown>(
    Object.entries(value).filter(([key]) => !RETIRED_CHAPTERS.includes(key)),
  );
  const keys = [...STORY_CHAPTERS.map(({ id }) => id), HIDDEN_KEY];
  if ([...entries.keys()].some((key) => !keys.includes(key))) return null;

  const seen = new Set<string>();
  const album: Album = {};
  for (const id of keys) {
    // Álbum salvo antes de existir este capítulo, ou as ocultas: começa vazio
    const photos = entries.has(id) ? entries.get(id) : [];
    if (!Array.isArray(photos)) return null;
    for (const src of photos) {
      if (typeof src !== "string" || seen.has(src)) return null;
      const allowed =
        ORIGINALS.has(src) || (id !== HIDDEN_KEY && isUploadedPhoto(src));
      if (!allowed) return null;
      seen.add(src);
    }
    album[id] = [...photos];
  }
  return publishedPhotos(album).length <= MAX_PHOTOS ? album : null;
}
