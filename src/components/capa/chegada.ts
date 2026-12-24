import { Retry } from "@/lib/retry";
import type { FotoPronta } from "./hortensia";

export interface Chegada {
  /** Pede de novo a foto que falhou. */
  tentar: () => void;
  parar: () => void;
}

interface Avisos {
  aoChegar: (foto: FotoPronta) => void;
  /** As tentativas seguidas acabaram. */
  aoDesistir: () => void;
}

async function decodificar(imagem: HTMLImageElement): Promise<HTMLImageElement | ImageBitmap> {
  await imagem.decode();
  if (typeof createImageBitmap === "undefined") return imagem;
  // Aberta na memória, a flor não engasga no toque; sem isso, vale a própria imagem
  return createImageBitmap(imagem).catch(() => imagem);
}

const soltar = (desenho: HTMLImageElement | ImageBitmap | null) => {
  if (desenho && "close" in desenho) desenho.close();
};

/** Acompanha a foto de uma flor até ela estar decodificada, pedindo de novo se falhar. */
export function esperarFoto(imagem: HTMLImageElement, avisos: Avisos): Chegada {
  const ouvintes = new AbortController();
  let atual: HTMLImageElement | ImageBitmap | null = null;
  let vez = 0;

  const tentativas = new Retry(() => {
    // Repetir o endereço faz o navegador baixar de novo
    imagem.setAttribute("src", imagem.getAttribute("src") ?? "");
  });
  const falhou = () => {
    if (!tentativas.failed()) avisos.aoDesistir();
  };

  async function receber() {
    const minha = ++vez;
    let desenho: HTMLImageElement | ImageBitmap;
    try {
      desenho = await decodificar(imagem);
    } catch {
      if (minha === vez) falhou();
      return;
    }
    // Enquanto isso, chegou outra versão da foto ou a capa saiu da tela
    if (minha !== vez) {
      soltar(desenho);
      return;
    }
    const antes = atual;
    atual = desenho;
    avisos.aoChegar({ desenho, proporcao: imagem.naturalHeight / imagem.naturalWidth });
    soltar(antes);
  }

  // A janela mudou de tamanho: o navegador pode trocar a foto por outra maior
  imagem.addEventListener("load", receber, { signal: ouvintes.signal });
  imagem.addEventListener("error", falhou, { signal: ouvintes.signal });
  if (imagem.complete) {
    if (imagem.naturalWidth) void receber();
    else falhou();
  }

  return {
    tentar: () => tentativas.now(),
    parar() {
      vez++;
      ouvintes.abort();
      tentativas.stop();
      soltar(atual);
    },
  };
}
