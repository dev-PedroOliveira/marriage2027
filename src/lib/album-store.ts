import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, list, put } from "@vercel/blob";
import { isUploadedPhoto, PHOTO_NAME } from "./album";
import {
  coverPhotos,
  initialContent,
  readContent,
  toSaved,
  type SiteContent,
  type SiteSnapshot,
} from "./cover";

const KEEP_VERSIONS = 20;
const ONE_YEAR = 60 * 60 * 24 * 365;

interface Driver {
  /** Versões salvas, em qualquer ordem. */
  versions(): Promise<string[]>;
  readAlbum(version: string): Promise<unknown>;
  writeAlbum(version: string, saved: object): Promise<void>;
  deleteAlbums(versions: string[]): Promise<void>;
  photos(): Promise<string[]>;
  writePhoto(name: string, data: Buffer): Promise<string>;
  deletePhoto(src: string): Promise<void>;
}

async function listAll(prefix: string) {
  const blobs = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return blobs;
}

const VERSION_FILE = /^(\d+)\.json$/;

function versionsFrom(names: string[]): string[] {
  return names.flatMap((name) => VERSION_FILE.exec(name)?.[1] ?? []);
}

const blobDriver: Driver = {
  async versions() {
    const blobs = await listAll("album/");
    return versionsFrom(blobs.map((blob) => blob.pathname.slice(6)));
  },
  async readAlbum(version) {
    const { blobs } = await list({ prefix: `album/${version}.json` });
    if (!blobs[0]) throw new Error("Álbum salvo não encontrado.");
    const response = await fetch(blobs[0].url, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Falha ao ler o álbum salvo (${response.status}).`);
    }
    return response.json();
  },
  async writeAlbum(version, saved) {
    await put(`album/${version}.json`, JSON.stringify(saved), {
      access: "public",
      addRandomSuffix: false,
      contentType: "application/json",
    });
  },
  async deleteAlbums(versions) {
    await del(versions.map((version) => `album/${version}.json`));
  },
  async photos() {
    const blobs = await listAll("fotos/");
    return blobs.map((blob) => blob.url).filter(isUploadedPhoto);
  },
  async writePhoto(name, data) {
    const blob = await put(`fotos/${name}`, data, {
      access: "public",
      addRandomSuffix: false,
      contentType: "image/jpeg",
      cacheControlMaxAge: ONE_YEAR,
    });
    return blob.url;
  },
  async deletePhoto(src) {
    await del(src);
  },
};

// Só em desenvolvimento, sem token: tudo fica em pastas ignoradas pelo Git
const albumDir = () =>
  path.join(/* turbopackIgnore: true */ process.cwd(), ".album-local");
const photoDir = () =>
  path.join(/* turbopackIgnore: true */ process.cwd(), "public", "album-local");

async function filesIn(dir: string): Promise<string[]> {
  try {
    return await readdir(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

const localDriver: Driver = {
  async versions() {
    return versionsFrom(await filesIn(albumDir()));
  },
  async readAlbum(version) {
    const file = path.join(albumDir(), `${version}.json`);
    return JSON.parse(await readFile(file, "utf8"));
  },
  async writeAlbum(version, saved) {
    await mkdir(albumDir(), { recursive: true });
    await writeFile(
      path.join(albumDir(), `${version}.json`),
      JSON.stringify(saved),
    );
  },
  async deleteAlbums(versions) {
    await Promise.all(
      versions.map((version) =>
        unlink(path.join(albumDir(), `${version}.json`)),
      ),
    );
  },
  async photos() {
    const names = await filesIn(photoDir());
    return names
      .filter((name) => PHOTO_NAME.test(name))
      .map((name) => `/album-local/${name}`);
  },
  async writePhoto(name, data) {
    await mkdir(photoDir(), { recursive: true });
    await writeFile(path.join(photoDir(), name), data);
    return `/album-local/${name}`;
  },
  async deletePhoto(src) {
    await unlink(path.join(photoDir(), path.basename(src)));
  },
};

function getDriver(): Driver | null {
  if (process.env.BLOB_READ_WRITE_TOKEN) return blobDriver;
  if (process.env.NODE_ENV === "development") return localDriver;
  return null;
}

function requireDriver(): Driver {
  const driver = getDriver();
  if (!driver) throw new Error("Armazenamento de fotos não configurado.");
  return driver;
}

export function isStorageReady(): boolean {
  return getDriver() !== null;
}

const newestFirst = (a: string, b: string) => Number(b) - Number(a);

/** Toda foto citada: capítulos, ocultas e capa. */
const allPhotos = ({ album, cover }: SiteContent) => [
  ...Object.values(album).flat(),
  ...coverPhotos(cover),
];

/** Erros de leitura são lançados: assim a página em cache continua no ar. */
export async function readLatest(): Promise<SiteSnapshot> {
  const driver = getDriver();
  const version = driver && (await driver.versions()).sort(newestFirst)[0];
  if (!driver || !version) return { version: null, ...initialContent() };

  const content = readContent(await driver.readAlbum(version));
  if (!content) throw new Error(`Álbum salvo inválido (versão ${version}).`);
  return { version, ...content };
}

export type SaveResult =
  | { ok: true; version: string }
  | { ok: false; reason: "conflict" | "missing-photo" };

export async function save(
  content: SiteContent,
  baseVersion: string | null,
): Promise<SaveResult> {
  const driver = requireDriver();

  // Uma foto pode ter sido apagada em outra aba depois que esta foi aberta
  const existing = new Set(await driver.photos());
  const missing = allPhotos(content).some(
    (src) => isUploadedPhoto(src) && !existing.has(src),
  );
  if (missing) return { ok: false, reason: "missing-photo" };

  const versions = (await driver.versions()).sort(newestFirst);
  const latest = versions[0] ?? null;
  if (latest !== baseVersion) return { ok: false, reason: "conflict" };

  const version = String(Math.max(Date.now(), Number(latest ?? 0) + 1));
  await driver.writeAlbum(version, toSaved(content));

  const old = versions.slice(KEEP_VERSIONS - 1);
  if (old.length > 0) {
    // O álbum já foi salvo: uma falha na limpeza não pode virar erro
    await driver.deleteAlbums(old).catch(console.error);
  }
  return { ok: true, version };
}

export async function putPhoto(
  data: Buffer,
  width: number,
  height: number,
): Promise<string> {
  return requireDriver().writePhoto(
    `${randomUUID()}-${width}x${height}.jpg`,
    data,
  );
}

export async function listPhotos(): Promise<string[]> {
  return (await getDriver()?.photos()) ?? [];
}

/** Devolve false se a foto não puder ser apagada (original, desconhecida ou em uso). */
export async function deletePhoto(src: string): Promise<boolean> {
  const driver = requireDriver();
  if (!isUploadedPhoto(src)) return false;
  if (allPhotos(await readLatest()).includes(src)) return false;
  if (!(await driver.photos()).includes(src)) return false;
  await driver.deletePhoto(src);
  return true;
}
