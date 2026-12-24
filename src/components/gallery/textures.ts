import type { StoryMedia } from "@/data/couple";
import { Retry } from "@/lib/retry";
import type { PhotoFiles } from "./files";

/** Quantas fotos nítidas ficam na placa de vídeo ao mesmo tempo. */
const KEEP = 26;
const AT_ONCE = 4;

export interface PhotoTexture {
  aspect: number;
  small: WebGLTexture;
  full: WebGLTexture | null;
  /** De 0 a 1: a foto nítida surge por cima da prévia. */
  sharp: number;
}

/** Põe na placa de vídeo só o que está perto de aparecer. */
export class Textures {
  private readonly ready = new Map<number, PhotoTexture>();
  private readonly used = new Map<number, number>();
  private readonly loading = new Set<string>();
  /** As que falharam, até chegarem. */
  private readonly retries = new Map<string, Retry>();
  private wanted: number[] = [];
  private clock = 0;
  private width = 384;
  private alive = true;
  private readonly smoothing: EXT_texture_filter_anisotropic | null;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly files: PhotoFiles,
    private readonly images: StoryMedia[],
    private readonly onChange: () => void,
  ) {
    this.smoothing = gl.getExtension("EXT_texture_filter_anisotropic");
  }

  /** As texturas vão embora com o contexto. */
  destroy() {
    this.alive = false;
    for (const retry of this.retries.values()) retry.stop();
  }

  get(photo: number): PhotoTexture | undefined {
    return this.ready.get(photo);
  }

  /** Ainda vai chegar; uma foto que falhou não segura as outras. */
  isPending(photo: number): boolean {
    return !this.ready.has(photo) && !this.retries.has(String(photo));
  }

  /** Chamado a cada desenho com o que está na tela, seguido do que vem depois. */
  want(photos: number[], width: number) {
    this.clock += 1;
    this.width = width;
    this.wanted = photos;
    for (const photo of photos) this.used.set(photo, this.clock);
    this.load();
  }

  sharpen(dt: number) {
    for (const texture of this.ready.values()) {
      if (texture.full) texture.sharp = Math.min(1, texture.sharp + dt * 3);
    }
  }

  private load() {
    // Primeiro todas as prévias do que aparece, depois as nítidas
    for (const full of [false, true]) {
      for (const photo of this.wanted) {
        if (this.loading.size >= AT_ONCE * (full ? 1 : 3)) return;
        const texture = this.ready.get(photo);
        if (full ? !texture || texture.full : texture) continue;
        void this.add(photo, full);
      }
    }
  }

  private async add(photo: number, full: boolean) {
    const key = `${photo}${full ? "+" : ""}`;
    if (this.loading.has(key) || this.retries.get(key)?.waiting) return;
    this.loading.add(key);
    try {
      const file = await (full ? this.files.sharp(photo, this.width) : this.files.preview(photo));
      const bitmap = await createImageBitmap(file);
      if (!this.alive) return;
      const handle = this.upload(bitmap);
      bitmap.close();
      const texture = this.ready.get(photo);
      if (full && texture) {
        texture.full = handle;
        texture.sharp = 0;
      } else if (!texture) {
        const { width, height } = this.images[photo];
        this.ready.set(photo, { aspect: width / height, small: handle, full: null, sharp: 0 });
      }
      this.retries.get(key)?.stop();
      this.retries.delete(key);
      this.forget();
    } catch {
      // Sem esta foto, a galeria segue com as outras; ela volta a ser pedida se ainda estiver por perto
      if (this.alive) this.retry(key);
    } finally {
      this.loading.delete(key);
      if (this.alive) {
        this.onChange();
        this.load();
      }
    }
  }

  private retry(key: string) {
    const retry = this.retries.get(key) ?? new Retry(() => this.load());
    this.retries.set(key, retry);
    retry.failed();
  }

  private upload(bitmap: ImageBitmap): WebGLTexture {
    const { gl } = this;
    const handle = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, handle);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (this.smoothing) {
      gl.texParameterf(gl.TEXTURE_2D, this.smoothing.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }
    return handle;
  }

  /** Solta as nítidas que saíram da tela há mais tempo; a prévia fica. */
  private forget() {
    const sharp = [...this.ready].filter(([, texture]) => texture.full);
    if (sharp.length <= KEEP) return;
    const oldest = sharp
      .filter(([photo]) => !this.wanted.includes(photo))
      .sort(([a], [b]) => (this.used.get(a) ?? 0) - (this.used.get(b) ?? 0));
    for (const [, texture] of oldest.slice(0, sharp.length - KEEP)) {
      this.gl.deleteTexture(texture.full);
      texture.full = null;
      texture.sharp = 0;
    }
  }
}
