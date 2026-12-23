import { getImageProps } from "next/image";
import type { StoryMedia } from "@/data/couple";

/** Prévia borrada, de 1 ou 2 KB: nenhuma foto aparece vazia. */
const PREVIEW = 64;

/** O arquivo que o Next já serve, na menor largura que atende. */
export function photoUrl({ src }: StoryMedia, width: number): string {
  const { props } = getImageProps({ src, alt: "", width, height: width });
  return props.srcSet?.split(" ")[0] ?? props.src;
}

/** As fotos já baixadas de um capítulo. Fica quando a parede solta o WebGL: ela volta sem ir à rede. */
export class PhotoFiles {
  private readonly small = new Map<number, Blob>();
  private readonly full = new Map<number, { file: Blob; width: number }>();
  private readonly urls = new Map<Blob, string>();
  private readonly lifetime = new AbortController();

  constructor(private readonly images: StoryMedia[]) {}

  destroy() {
    this.lifetime.abort();
    for (const url of this.urls.values()) URL.revokeObjectURL(url);
  }

  async preview(photo: number): Promise<Blob> {
    const known = this.small.get(photo);
    if (known) return known;
    const file = await this.download(photo, PREVIEW);
    this.small.set(photo, file);
    return file;
  }

  async sharp(photo: number, width: number): Promise<Blob> {
    const known = this.full.get(photo);
    // A janela mudou pouco: a que está aqui serve
    if (known && known.width >= width * 0.7) return known.file;
    const file = await this.download(photo, width);
    this.full.set(photo, { file, width });
    return file;
  }

  /** Endereço da foto como já está na tela, sem voltar à rede. */
  url(photo: number): string {
    const file = this.full.get(photo)?.file ?? this.small.get(photo);
    if (!file) return photoUrl(this.images[photo], 640);
    const url = this.urls.get(file) ?? URL.createObjectURL(file);
    this.urls.set(file, url);
    return url;
  }

  private async download(photo: number, width: number): Promise<Blob> {
    const response = await fetch(photoUrl(this.images[photo], width), {
      signal: this.lifetime.signal,
    });
    if (!response.ok) throw new Error(`foto ${response.status}`);
    return response.blob();
  }
}
