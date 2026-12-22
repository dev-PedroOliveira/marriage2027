import { HIDDEN_KEY, isOriginalPhoto, type Album } from "./album";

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

/** Leva a foto para a posição `index` do capítulo; as outras se ajeitam. */
export function movePhotoTo(
  album: Album,
  chapterId: string,
  src: string,
  index: number,
): Album {
  const photos = album[chapterId].filter((photo) => photo !== src);
  if (photos.length === album[chapterId].length) return album;
  photos.splice(index, 0, src);
  return { ...album, [chapterId]: photos };
}

/** Tira as fotos de onde estiverem; as seguintes assumem o lugar. */
export function removePhotos(album: Album, srcs: string[]): Album {
  const removed = new Set(srcs);
  return Object.fromEntries(
    Object.entries(album).map(([id, photos]) => [
      id,
      photos.filter((photo) => !removed.has(photo)),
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
  const cleaned = removePhotos(album, srcs);
  return { ...cleaned, [chapterId]: [...cleaned[chapterId], ...srcs] };
}

/** "Apaga" fotos originais, que não podem ser excluídas de verdade. Ignora as enviadas. */
export function hidePhotos(album: Album, srcs: string[]): Album {
  return addPhotos(album, HIDDEN_KEY, srcs.filter(isOriginalPhoto));
}

/** As ocultas voltam para as guardadas. */
export function restoreHidden(album: Album): Album {
  return { ...album, [HIDDEN_KEY]: [] };
}

/** Fotos que não estão em nenhum capítulo nem ocultas. */
export function storedPhotos(all: string[], album: Album): string[] {
  const used = new Set(Object.values(album).flat());
  return all.filter((src) => !used.has(src));
}
