import {
  STORY_CHAPTERS,
  type StoryChapter,
  type StoryMedia,
} from "@/data/couple";

/** id do capítulo -> endereços em ordem: 1º = grande, 2º e 3º = pequenas, resto = álbum */
export type Album = Record<string, string[]>;

export interface AlbumSnapshot {
  version: string | null;
  album: Album;
}

export const MAX_PHOTOS = 300;
export const MAX_SIDE = 1600;

/** Nome dado a toda foto enviada; as medidas fazem parte dele. */
export const PHOTO_NAME =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}-([1-9]\d{0,3})x([1-9]\d{0,3})\.jpg$/;
const UPLOAD_BASE =
  /^(?:\/album-local\/|https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/fotos\/)([^/]+)$/i;

const ORIGINALS = new Map(
  STORY_CHAPTERS.flatMap((chapter) => chapter.images).map((image) => [
    image.src,
    image,
  ]),
);

export const ORIGINAL_PHOTOS = [...ORIGINALS.keys()];

export function initialAlbum(): Album {
  return Object.fromEntries(
    STORY_CHAPTERS.map((chapter) => [
      chapter.id,
      chapter.images.map((image) => image.src),
    ]),
  );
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
    alt: `Foto de Luíza e Pedro — ${chapterTitle}`,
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
  const entries = new Map<string, unknown>(Object.entries(value));
  if (entries.size !== STORY_CHAPTERS.length) return null;

  const seen = new Set<string>();
  const album: Album = {};
  for (const { id } of STORY_CHAPTERS) {
    const photos = entries.get(id);
    if (!Array.isArray(photos)) return null;
    for (const src of photos) {
      if (typeof src !== "string" || seen.has(src)) return null;
      if (!ORIGINALS.has(src) && !isUploadedPhoto(src)) return null;
      seen.add(src);
    }
    album[id] = [...photos];
  }
  return seen.size <= MAX_PHOTOS ? album : null;
}
