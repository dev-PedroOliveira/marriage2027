import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import convert from "heic-convert";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const NOS_DIR = path.join(ROOT_DIR, "public", "media", "nos");
const GALERIA_DIR = path.join(ROOT_DIR, "public", "media", "galeria");
const GALLERY_TS_PATH = path.join(ROOT_DIR, "src", "data", "gallery.ts");

const MAX_VIDEO_BYTES = 12 * 1024 * 1024; // 12 MB
const IMAGE_EXTS = new Set([".heic", ".heif", ".jpg", ".jpeg", ".png"]);
const VIDEO_EXTS = new Set([".mp4"]);

async function walkFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await walkFiles(fullPath)));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results.sort((a, b) => a.localeCompare(b));
}

function pad3(n) {
  return String(n).padStart(3, "0");
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

async function main() {
  try {
    await fs.access(NOS_DIR);
  } catch {
    throw new Error(`Diretório de origem não encontrado: ${NOS_DIR}`);
  }

  await fs.rm(GALERIA_DIR, { recursive: true, force: true });
  await fs.mkdir(GALERIA_DIR, { recursive: true });
  const allFiles = await walkFiles(NOS_DIR);
  console.log(`Encontrados ${allFiles.length} arquivos em public/media/nos/`);

  const imageItems = [];
  const videoItems = [];
  const skippedVideos = [];
  const failedFiles = [];

  let photoCounter = 0;
  let videoCounter = 0;

  for (const filePath of allFiles) {
    const ext = path.extname(filePath).toLowerCase();
    const baseName = path.basename(filePath);

    if (IMAGE_EXTS.has(ext)) {
      try {
        let inputBuffer;
        if (ext === ".heic" || ext === ".heif") {
          const raw = await fs.readFile(filePath);
          const isJpeg = raw.length >= 2 && raw[0] === 0xff && raw[1] === 0xd8;
          const isPng =
            raw.length >= 4 &&
            raw[0] === 0x89 &&
            raw[1] === 0x50 &&
            raw[2] === 0x4e &&
            raw[3] === 0x47;
          if (isJpeg || isPng) {
            inputBuffer = raw;
          } else {
            try {
              const converted = await convert({
                buffer: raw,
                format: "JPEG",
                quality: 0.92,
              });
              inputBuffer = Buffer.from(converted);
            } catch {
              // Fallback direto para sharp caso o arquivo tenha extensão .heic mas seja outro formato suportado
              inputBuffer = raw;
            }
          }
        } else {
          inputBuffer = await fs.readFile(filePath);
        }

        photoCounter += 1;
        const outName = `foto-${pad3(photoCounter)}.webp`;
        const outPath = path.join(GALERIA_DIR, outName);

        const info = await sharp(inputBuffer)
          .rotate()
          .resize({
            width: 1600,
            height: 1600,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 80 })
          .toFile(outPath);

        imageItems.push({
          id: `foto-${pad3(photoCounter)}`,
          type: "image",
          src: `/media/galeria/${outName}`,
          width: info.width,
          height: info.height,
          alt: `Memória ${photoCounter} de Luiza e Pedro`,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.warn(`⚠ Falha ao converter imagem "${baseName}": ${message}`);
        failedFiles.push({ file: baseName, error: message });
      }
    } else if (VIDEO_EXTS.has(ext)) {
      const stat = await fs.stat(filePath);
      const sizeMb = (stat.size / (1024 * 1024)).toFixed(2);
      if (stat.size <= MAX_VIDEO_BYTES) {
        videoCounter += 1;
        const outName = `video-${pad2(videoCounter)}.mp4`;
        const outPath = path.join(GALERIA_DIR, outName);
        await fs.copyFile(filePath, outPath);
        videoItems.push({
          id: `video-${pad2(videoCounter)}`,
          type: "video",
          src: `/media/galeria/${outName}`,
          width: 720,
          height: 1280,
          alt: `Vídeo ${videoCounter} de Luiza e Pedro`,
        });
        console.log(`✓ Vídeo copiado: ${baseName} (${sizeMb} MB) → ${outName}`);
      } else {
        skippedVideos.push({ file: baseName, sizeMb });
        console.log(
          `⏭ Vídeo ignorado (> 12 MB): ${baseName} (${sizeMb} MB)`,
        );
      }
    }
  }

  // Intercalar vídeos leves nos primeiros ~20 itens para aparecerem em destaque
  const combined = [...imageItems];
  const insertSlots = [3, 9, 14, 19];
  videoItems.forEach((video, idx) => {
    const slot = insertSlots[idx] ?? combined.length;
    const clampedSlot = Math.min(slot, combined.length);
    combined.splice(clampedSlot, 0, video);
  });

  const tsContent = `export interface GalleryMediaItem {
  id: string;
  type: "image" | "video";
  src: string;
  width: number;
  height: number;
  alt: string;
}

// Manifesto gerado automaticamente por scripts/process-nos-media.mjs
export const GALLERY_ITEMS: GalleryMediaItem[] = ${JSON.stringify(combined, null, 2)};
`;

  await fs.writeFile(GALLERY_TS_PATH, tsContent, "utf8");

  console.log(
    `\nResumo: ${imageItems.length} fotos WebP + ${videoItems.length} vídeos leves = ${combined.length} itens em src/data/gallery.ts`,
  );
  if (skippedVideos.length > 0) {
    console.log("Vídeos ignorados (> 12 MB):", skippedVideos);
  }
  if (failedFiles.length > 0) {
    console.log("Arquivos com falha:", failedFiles);
  }

  if (imageItems.length >= 60) {
    await fs.rm(NOS_DIR, { recursive: true, force: true });
    console.log("✓ Pasta pesada public/media/nos/ removida com sucesso.");
  } else {
    console.warn(
      `⚠ Menos de 60 imagens convertidas (${imageItems.length}); public/media/nos/ preservada para inspeção.`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
