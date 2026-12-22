import type { Album } from "./album";

// Funções puras: nenhuma altera o álbum recebido

/** Troca a foto de lugar com a que ocupa a posição `slot`. */
export function swapInto(
  album: Album,
  chapterId: string,
  src: string,
  slot: number,
): Album {
  const photos = [...album[chapterId]];
  const from = photos.indexOf(src);
  if (from < 0 || slot < 0 || slot >= photos.length) return album;
  [photos[from], photos[slot]] = [photos[slot], photos[from]];
  return { ...album, [chapterId]: photos };
}

/** `delta` -1 move para antes; 1, para depois. */
export function movePhoto(
  album: Album,
  chapterId: string,
  src: string,
  delta: -1 | 1,
): Album {
  const from = album[chapterId].indexOf(src);
  return from < 0 ? album : swapInto(album, chapterId, src, from + delta);
}

/** Tira a foto de onde estiver; as seguintes assumem o lugar. */
export function removePhoto(album: Album, src: string): Album {
  return Object.fromEntries(
    Object.entries(album).map(([id, photos]) => [
      id,
      photos.filter((photo) => photo !== src),
    ]),
  );
}

/** Coloca as fotos no fim do capítulo, tirando-as de onde estavam. */
export function addPhotos(
  album: Album,
  chapterId: string,
  srcs: string[],
): Album {
  if (!album[chapterId]) return album;
  const cleaned = srcs.reduce(removePhoto, album);
  return { ...cleaned, [chapterId]: [...cleaned[chapterId], ...srcs] };
}

/** Fotos que não estão em nenhum capítulo. */
export function storedPhotos(all: string[], album: Album): string[] {
  const used = new Set(Object.values(album).flat());
  return all.filter((src) => !used.has(src));
}
