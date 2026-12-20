import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AVATARS_DIR = path.resolve(__dirname, "..", "public", "avatars");

const SHEETS = [
  {
    source: "pedro-sheet-raw.jpg",
    // Slot order: 0 = TL, 1 = TR, 2 = BL, 3 = BR
    outputs: [
      "pedro-idle.png",
      "pedro-air.png",
      "pedro-dizzy.png",
      "pedro-propose.png",
    ],
  },
  {
    source: "luiza-sheet-raw.jpg",
    outputs: [
      "luiza-idle.png",
      "luiza-sassy.png",
      "luiza-run.png",
      "luiza-care.png",
    ],
  },
];

function isBackgroundWhite(data, offset) {
  const r = data[offset];
  const g = data[offset + 1];
  const b = data[offset + 2];
  return r >= 232 && g >= 232 && b >= 232;
}

function isSoftFringe(data, offset) {
  const r = data[offset];
  const g = data[offset + 1];
  const b = data[offset + 2];
  return r >= 215 && g >= 215 && b >= 215;
}

function floodFillBorderTransparency(data, width, height) {
  const total = width * height;
  const transparent = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueueIfWhite = (x, y) => {
    const idx = y * width + x;
    if (transparent[idx]) return;
    if (isBackgroundWhite(data, idx * 4)) {
      transparent[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    enqueueIfWhite(x, 0);
    enqueueIfWhite(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueueIfWhite(0, y);
    enqueueIfWhite(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) enqueueIfWhite(x - 1, y);
    if (x < width - 1) enqueueIfWhite(x + 1, y);
    if (y > 0) enqueueIfWhite(x, y - 1);
    if (y < height - 1) enqueueIfWhite(x, y + 1);
  }

  for (let i = 0; i < total; i++) {
    if (transparent[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // Soften 1px anti-aliased fringe adjacent to transparent background
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (transparent[idx]) continue;

      const touchesTransparent =
        (x > 0 && transparent[idx - 1]) ||
        (x < width - 1 && transparent[idx + 1]) ||
        (y > 0 && transparent[idx - width]) ||
        (y < height - 1 && transparent[idx + width]);

      if (touchesTransparent && isSoftFringe(data, idx * 4)) {
        const offset = idx * 4;
        const avg = (data[offset] + data[offset + 1] + data[offset + 2]) / 3;
        const factor = Math.max(0.15, Math.min(0.65, (255 - avg) / 45));
        data[offset + 3] = Math.round(data[offset + 3] * factor);
      }
    }
  }
}

function labelConnectedComponents(rgba, width, height) {
  const total = width * height;
  const labels = new Int32Array(total);
  const queue = new Int32Array(total);
  const components = [];
  let nextLabel = 1;

  for (let i = 0; i < total; i++) {
    if (labels[i] !== 0 || rgba[i * 4 + 3] <= 15) continue;

    const label = nextLabel++;
    let head = 0;
    let tail = 0;
    labels[i] = label;
    queue[tail++] = i;

    let count = 0;
    let sumX = 0;
    let sumY = 0;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % width;
      const y = (idx - x) / width;

      count++;
      sumX += x;
      sumY += y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          if (nx < 0 || nx >= width) continue;
          const nIdx = ny * width + nx;
          if (labels[nIdx] === 0 && rgba[nIdx * 4 + 3] > 15) {
            labels[nIdx] = label;
            queue[tail++] = nIdx;
          }
        }
      }
    }

    components.push({
      label,
      count,
      cx: sumX / count,
      cy: sumY / count,
      minX,
      minY,
      maxX,
      maxY,
    });
  }

  return { labels, components };
}

function bboxDistance(a, b) {
  const dx = Math.max(0, a.minX - b.maxX, b.minX - a.maxX);
  const dy = Math.max(0, a.minY - b.maxY, b.minY - a.maxY);
  return Math.hypot(dx, dy);
}

async function processSheet(sheet) {
  const inputPath = path.join(AVATARS_DIR, sheet.source);
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const rgba = Buffer.from(data);

  // 1. Border flood-fill on the entire sheet (preserves internal whites like lab coat & eyes)
  floodFillBorderTransparency(rgba, width, height);

  // 2. Find connected components of opaque pixels
  const { labels, components } = labelConnectedComponents(rgba, width, height);
  const sorted = [...components].sort((a, b) => b.count - a.count);
  if (sorted.length < 4) {
    throw new Error(`Esperado 4 poses em ${sheet.source}, encontrado ${sorted.length}`);
  }

  const mains = sorted.slice(0, 4);
  const halfW = width / 2;
  const halfH = height / 2;

  // Map each of the 4 main bodies to its quadrant slot (0=TL, 1=TR, 2=BL, 3=BR)
  const slotToLabels = [new Set(), new Set(), new Set(), new Set()];
  const slotMain = [null, null, null, null];

  for (const main of mains) {
    const col = main.cx < halfW ? 0 : 1;
    const row = main.cy < halfH ? 0 : 1;
    const slot = row * 2 + col;
    slotMain[slot] = main;
    slotToLabels[slot].add(main.label);
  }

  // Attach small nearby details (e.g. floating heart in luiza-care) to their nearest main body
  for (const comp of sorted.slice(4)) {
    if (comp.count < 12) continue;
    let bestSlot = -1;
    let bestDist = Infinity;
    for (let slot = 0; slot < 4; slot++) {
      const main = slotMain[slot];
      if (!main) continue;
      const dist = bboxDistance(comp, main);
      if (dist < bestDist) {
        bestDist = dist;
        bestSlot = slot;
      }
    }
    if (bestSlot !== -1 && bestDist <= 140) {
      slotToLabels[bestSlot].add(comp.label);
    }
  }

  // 3. Extract each pose cleanly with zero neighbor bleed
  for (let slot = 0; slot < 4; slot++) {
    const allowed = slotToLabels[slot];
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        if (allowed.has(labels[idx])) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    const pad = 6;
    const cropLeft = Math.max(0, minX - pad);
    const cropTop = Math.max(0, minY - pad);
    const cropRight = Math.min(width - 1, maxX + pad);
    const cropBottom = Math.min(height - 1, maxY + pad);
    const cropWidth = cropRight - cropLeft + 1;
    const cropHeight = cropBottom - cropTop + 1;

    const outBuf = Buffer.alloc(cropWidth * cropHeight * 4);
    for (let y = 0; y < cropHeight; y++) {
      for (let x = 0; x < cropWidth; x++) {
        const srcX = cropLeft + x;
        const srcY = cropTop + y;
        const srcIdx = srcY * width + srcX;
        if (allowed.has(labels[srcIdx])) {
          const srcOff = srcIdx * 4;
          const dstOff = (y * cropWidth + x) * 4;
          outBuf[dstOff] = rgba[srcOff];
          outBuf[dstOff + 1] = rgba[srcOff + 1];
          outBuf[dstOff + 2] = rgba[srcOff + 2];
          outBuf[dstOff + 3] = rgba[srcOff + 3];
        }
      }
    }

    const outputName = sheet.outputs[slot];
    const outputPath = path.join(AVATARS_DIR, outputName);

    await sharp(outBuf, {
      raw: {
        width: cropWidth,
        height: cropHeight,
        channels: 4,
      },
    })
      .resize({
        height: 280,
        fit: "inside",
        withoutEnlargement: true,
      })
      .png({ compressionLevel: 9 })
      .toFile(outputPath);

    const check = await sharp(outputPath)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const cornerAlpha = check.data[3];
    const centerIdx =
      (Math.floor(check.info.height / 2) * check.info.width +
        Math.floor(check.info.width / 2)) *
      4;
    const centerAlpha = check.data[centerIdx + 3];

    console.log(
      `✓ ${outputName} (${check.info.width}×${check.info.height}) | cornerAlpha=${cornerAlpha} | centerAlpha=${centerAlpha}`,
    );
  }
}

async function main() {
  for (const sheet of SHEETS) {
    await processSheet(sheet);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
