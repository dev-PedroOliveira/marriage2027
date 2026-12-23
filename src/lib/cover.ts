import { FOTOS, type FotoDaFlor } from "@/components/capa/fotos";
import {
  HIDDEN_KEY,
  initialAlbum,
  isUploadedPhoto,
  mediaFromSrc,
  validateAlbum,
  type Album,
} from "./album";
import { initialPlans, readPlans, validatePlans, type Plan } from "./plans";

/** Círculo da foto que aparece na flor. */
export type Focus = FotoDaFlor["foco"];

export interface CoverPhoto {
  src: string;
  foco: Focus;
}

/** Uma posição por flor. `null`: ainda sem escolha, a flor usa uma provisória. */
export type Cover = (CoverPhoto | null)[];

/** O que o painel edita. Capa e planos ficam separados dos capítulos; só o arquivo salvo junta tudo. */
export interface SiteContent {
  album: Album;
  cover: Cover;
  plans: Plan[];
}

export interface SiteSnapshot extends SiteContent {
  version: string | null;
}

/** Chaves reservadas no arquivo salvo. Os antigos não têm. */
const COVER_KEY = "capa";
const PLANS_KEY = "planos";
export const FLOWERS = FOTOS.length;
export const MAX_ZOOM = 4;
const TOLERANCE = 0.005;

export const emptyCover = (): Cover => FOTOS.map(() => null);

export const initialContent = (): SiteContent => ({
  album: initialAlbum(),
  cover: emptyCover(),
  plans: initialPlans(),
});

/* ---------- Enquadramento ---------- */

interface Size {
  width: number;
  height: number;
}

/** Raio do maior círculo que cabe na foto, em fração da largura. */
export const maxRadius = ({ width, height }: Size) =>
  Math.min(0.5, height / width / 2);

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const round = (value: number) => Math.round(value * 1e4) / 1e4;

/** Traz o círculo para dentro da foto: nunca sobra espaço vazio. */
export function clampFocus({ x, y, raio }: Focus, size: Size): Focus {
  const max = maxRadius(size);
  const r = clamp(raio, max / MAX_ZOOM, max);
  const ry = (r * size.width) / size.height;
  return {
    x: round(clamp(x, r, 1 - r)),
    y: round(clamp(y, ry, 1 - ry)),
    raio: round(r),
  };
}

/** O maior círculo possível, um pouco acima do meio, onde costumam estar os rostos. */
export const initialFocus = (size: Size) =>
  clampFocus({ x: 0.5, y: 0.42, raio: 0.5 }, size);

function validFocus(value: unknown, size: Size): Focus | null {
  if (typeof value !== "object" || value === null) return null;
  const { x, y, raio } = value as Record<string, unknown>;
  if (![x, y, raio].every((n) => typeof n === "number" && Number.isFinite(n))) {
    return null;
  }
  const focus = { x, y, raio } as Focus;
  const inside = clampFocus(focus, size);
  const near = (["x", "y", "raio"] as const).every(
    (key) => Math.abs(focus[key] - inside[key]) <= TOLERANCE,
  );
  return near ? focus : null;
}

/* ---------- Leitura e gravação ---------- */

function validPhoto(value: unknown): CoverPhoto | null {
  if (typeof value !== "object" || value === null) return null;
  const { src, foco } = value as Record<string, unknown>;
  const media = typeof src === "string" ? mediaFromSrc(src, "Capa") : null;
  const focus = media && validFocus(foco, media);
  return focus ? { src: media.src, foco: focus } : null;
}

function splitSaved(
  value: unknown,
): { album: Album; cover: unknown; plans: unknown } | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const {
    [COVER_KEY]: cover,
    [PLANS_KEY]: plans,
    ...chapters
  } = value as Record<string, unknown>;
  const album = validateAlbum(chapters);
  return album && { album, cover, plans };
}

/** Para salvar: devolve o conteúdo limpo, ou null se qualquer coisa estiver fora do esperado. */
export function validateContent(value: unknown): SiteContent | null {
  const saved = splitSaved(value);
  if (!saved || !Array.isArray(saved.cover)) return null;
  if (saved.cover.length !== FLOWERS) return null;

  const cover = Array.from(saved.cover, (photo) =>
    photo === null ? null : (validPhoto(photo) ?? "invalid"),
  );
  if (cover.includes("invalid")) return null;
  const srcs = coverPhotos(cover as Cover);
  if (new Set(srcs).size !== srcs.length) return null;
  if (srcs.some((src) => saved.album[HIDDEN_KEY].includes(src))) return null;
  const plans = validatePlans(saved.plans);
  return plans && { album: saved.album, cover: cover as Cover, plans };
}

/**
 * Para ler: os capítulos seguem a regra de sempre, mas um problema na capa
 * só devolve aquela flor à provisória, e um nos planos só tira aquele plano,
 * sem derrubar o site.
 */
export function readContent(value: unknown): SiteContent | null {
  const saved = splitSaved(value);
  if (!saved) return null;
  const list = Array.isArray(saved.cover) ? saved.cover : [];
  const seen = new Set<string>();
  const cover = emptyCover().map((_, slot) => {
    const photo = validPhoto(list[slot]);
    if (!photo || seen.has(photo.src)) return null;
    seen.add(photo.src);
    return photo;
  });
  return { album: saved.album, cover, plans: readPlans(saved.plans) };
}

/** O formato do arquivo salvo. */
export const toSaved = ({ album, cover, plans }: SiteContent) => ({
  ...album,
  [COVER_KEY]: cover,
  [PLANS_KEY]: plans,
});

/* ---------- Site ---------- */

export const coverPhotos = (cover: Cover): string[] =>
  cover.flatMap((photo) => photo?.src ?? []);

/** Esvazia as posições cuja foto enviada não está mais no armazenamento. */
export function dropMissing(cover: Cover, uploaded: string[]): Cover {
  return cover.map((photo) =>
    photo && isUploadedPhoto(photo.src) && !uploaded.includes(photo.src)
      ? null
      : photo,
  );
}

/** As oito fotos das flores: as escolhidas e, no resto, provisórias que não se repetem. */
export function buildCover(cover: Cover): FotoDaFlor[] {
  const chosen = FOTOS.map((_, slot): FotoDaFlor | null => {
    const photo = cover[slot];
    const media = photo && mediaFromSrc(photo.src, "Capa");
    return media ? { ...media, foco: photo.foco } : null;
  });
  const used = new Set(chosen.flatMap((photo) => photo?.src ?? []));
  const free = (photo: FotoDaFlor) => !used.has(photo.src);

  // Cada provisória fica na própria flor; só as que sobram trocam de lugar
  const kept = chosen.map(
    (photo, slot) => photo ?? (free(FOTOS[slot]) ? FOTOS[slot] : null),
  );
  const spare = FOTOS.filter((photo) => free(photo) && !kept.includes(photo));
  return kept.map((photo) => photo ?? spare.shift()!);
}

/* ---------- Edição: nenhuma altera a capa recebida ---------- */

export const setFlower = (
  cover: Cover,
  slot: number,
  photo: CoverPhoto | null,
): Cover => cover.map((current, index) => (index === slot ? photo : current));

/** `delta` -1 troca com a flor anterior; 1, com a seguinte. */
export function moveFlower(cover: Cover, slot: number, delta: -1 | 1): Cover {
  const next = [...cover];
  [next[slot], next[slot + delta]] = [next[slot + delta], next[slot]];
  return next;
}
